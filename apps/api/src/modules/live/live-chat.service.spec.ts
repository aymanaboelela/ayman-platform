import { ForbiddenException, HttpException } from '@nestjs/common';
import type { AuditService } from '../../audit/audit.service';
import type { PrismaService } from '../../prisma/prisma.service';
import { YoutubeApiClient, YoutubeApiError } from '../youtube-studio/youtube-api.client';
import type { YoutubeConnectionService } from '../youtube-studio/youtube-connection.service';
import type { LiveChatRealtime } from './live-chat-realtime';
import { CHAT_POLL_FLOOR_MS, LiveChatService, ROOM_PER_SECOND, frameForStudent, shortName, youtubeTextOf } from './live-chat.service';
import type { LiveService } from './live.service';
import { LIVE_DAILY_UNITS_DEFAULT, liveDailyUnits } from './live-quota';

const LIVE = '11111111-1111-4111-8111-111111111111';
const STUDENT = { id: 'student-1', role: 'student', name: 'سارة أحمد علي' };

type Handler = (call: { method: string; url: URL; body: Record<string, unknown> | null }) => { status?: number; json?: unknown } | undefined;

function scriptedFetch(routes: [RegExp, Handler][]) {
  const calls: { method: string; url: URL; body: Record<string, unknown> | null }[] = [];
  const fetchFn = async (input: string, init?: RequestInit): Promise<Response> => {
    const url = new URL(input);
    const call = { method: init?.method ?? 'GET', url, body: typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : null };
    calls.push(call);
    for (const [pattern, handler] of routes) {
      if (!pattern.test(`${call.method} ${url.pathname}`)) continue;
      const answer = handler(call);
      if (!answer) continue;
      const status = answer.status ?? 200;
      return new Response(status === 204 ? null : JSON.stringify(answer.json ?? {}), { status });
    }
    return new Response(JSON.stringify({ error: { message: 'unscripted' } }), { status: 599 });
  };
  return { fetchFn, calls };
}

function kit(options: { session?: Record<string, unknown>; routes?: [RegExp, Handler][]; watched?: boolean; canWatch?: boolean; spent?: number; redisDown?: boolean; subscribed?: boolean } = {}) {
  const session: Record<string, unknown> = {
    id: LIVE,
    status: 'live',
    chatEnabled: true,
    mutedUserIds: [] as string[],
    youtubeBannedChannels: [] as string[],
    liveChatId: 'chat-1',
    youtubeChatIn: true,
    teacherToYoutube: false,
    studentsToYoutube: false,
    chatPageToken: null,
    chatNextPollAt: null,
    chatSlowSeconds: 0,
    chatSubscribersOnly: false,
    ...options.session,
  };
  const messages = new Map<string, Record<string, unknown>>();
  let seq = 0;
  const prisma = {
    // The mute statements, applied to the fake row the way Postgres would.
    $executeRaw: jest.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join('?');
      const list = (column: 'mutedUserIds' | 'youtubeBannedChannels') => session[column] as string[];
      if (sql.includes('muted_user_ids = array_append')) {
        if (!list('mutedUserIds').includes(values[0] as string)) session.mutedUserIds = [...list('mutedUserIds'), values[0]];
      } else if (sql.includes('muted_user_ids = array_remove')) {
        session.mutedUserIds = list('mutedUserIds').filter((id) => id !== values[0]);
      } else if (sql.includes("muted_user_ids = '{}'")) {
        session.mutedUserIds = [];
      } else if (sql.includes('youtube_banned_channels = array_append')) {
        if (!list('youtubeBannedChannels').includes(values[0] as string)) session.youtubeBannedChannels = [...list('youtubeBannedChannels'), values[0]];
      }
      return 1;
    }),
    accessGrant: {
      findFirst: jest.fn(async ({ where }: { where: { scope: { notIn: string[] } } }) =>
        options.subscribed && !where.scope.notIn.includes('course') ? { id: 'grant-1' } : null,
      ),
    },
    liveSession: {
      findMany: jest.fn(async () => [session]),
      update: jest.fn(async ({ data }: { data: Record<string, unknown> }) => Object.assign(session, data)),
    },
    liveChatMessage: {
      create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
        if (data.youtubeMessageId && [...messages.values()].some((m) => m.youtubeMessageId === data.youtubeMessageId)) throw new Error('unique');
        seq += 1;
        const row = { id: `0000000${seq}-0000-4000-8000-000000000000`, userId: null, pinned: false, deletedAt: null, youtubeMessageId: null, youtubeAuthorChannel: null, createdAt: new Date(), ...data };
        messages.set(row.id, row);
        return row;
      }),
      findMany: jest.fn(async ({ where }: { where: { youtubeMessageId?: { in: string[] } } }) =>
        [...messages.values()].filter((m) => !where.youtubeMessageId || where.youtubeMessageId.in.includes(m.youtubeMessageId as string)),
      ),
      findUnique: jest.fn(async ({ where }: { where: { id: string } }) => messages.get(where.id) ?? null),
      update: jest.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const row = { ...messages.get(where.id)!, ...data };
        messages.set(where.id, row);
        return row;
      }),
      updateMany: jest.fn(async () => ({ count: 0 })),
      deleteMany: jest.fn(async () => ({ count: messages.size })),
    },
  };
  const store = new Map<string, string>([['live:quota:x', '0']]);
  const redis = {
    set: jest.fn(async (key: string, _value: string, ...args: unknown[]) => {
      if (args.includes('NX') && store.has(key)) return null;
      store.set(key, '1');
      return 'OK';
    }),
    get: jest.fn(async (key: string) => {
      if (options.redisDown) throw new Error('ECONNREFUSED');
      return store.get(key) ?? (key.startsWith('live:quota:') ? String(options.spent ?? 0) : null);
    }),
    multi: jest.fn(() => {
      let key = '';
      const chain = {
        incr: (k: string) => ((key = k), chain),
        expire: () => chain,
        exec: async () => {
          const next = Number(store.get(key) ?? 0) + 1;
          store.set(key, String(next));
          return [[null, next]];
        },
      };
      return chain;
    }),
    incrby: jest.fn(async (key: string, units: number) => {
      if (options.redisDown) throw new Error('ECONNREFUSED');
      const next = Number(store.get(key) ?? (key.startsWith('live:quota:') ? options.spent ?? 0 : 0)) + units;
      store.set(key, String(next));
      return next;
    }),
    del: jest.fn(async (key: string) => (store.delete(key) ? 1 : 0)),
    decrby: jest.fn(async (key: string, units: number) => {
      const next = Number(store.get(key) ?? 0) - units;
      store.set(key, String(next));
      return next;
    }),
    expire: jest.fn(async () => 1),
  };
  const connection = { withAccess: jest.fn(async <T>(work: (token: string) => Promise<T>) => work('tok')) };
  const live = {
    // `LiveService.callYoutube`'s mapping, the part these tests lean on.
    callYoutube: jest.fn(async <T>(work: (token: string) => Promise<T>) => {
      try {
        return await connection.withAccess(work);
      } catch (error) {
        if (error instanceof YoutubeApiError && error.quotaExceeded) {
          throw new HttpException({ statusCode: 429, message: error.message, code: 'youtube_quota' }, 429);
        }
        throw error;
      }
    }),
    // A snapshot, like Prisma — a later statement must not change a row already read.
    findForChat: jest.fn(async () => ({ ...session })),
    assertCanWatch: jest.fn(async () => {
      if (options.canWatch === false) throw new ForbiddenException({ code: 'live_not_allowed' });
    }),
  };
  const realtime = {
    publish: jest.fn(async () => undefined),
    isWatched: jest.fn(async () => options.watched ?? true),
    markWatching: jest.fn(async () => undefined),
  };

  const audit = { record: jest.fn(async () => ({})) };
  const { fetchFn, calls } = scriptedFetch(options.routes ?? []);
  const service = new LiveChatService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
    live as unknown as LiveService,
    connection as unknown as YoutubeConnectionService,
    new YoutubeApiClient(fetchFn),
    realtime as unknown as LiveChatRealtime,
    redis as never,
  );
  const quotaSpent = () => Number([...store.entries()].find(([key]) => key.startsWith('live:quota:2'))?.[1] ?? options.spent ?? 0);
  return { service, session, messages, calls, realtime, redis, prisma, live, quotaSpent };
}

describe('shortName', () => {
  it('keeps a first name and an initial', () => {
    expect(shortName('سارة أحمد علي')).toBe('سارة أ.');
    expect(shortName('Omar')).toBe('Omar');
    expect(shortName('', 'مشاهد')).toBe('مشاهد');
  });
});

describe('LiveChatService — students', () => {
  it('posts with a short name, fans it out, and never shows an account id to students', async () => {
    const k = kit();
    const message = await k.service.postAsStudent(STUDENT, LIVE, ' سؤال؟ ');
    expect(message).toMatchObject({ authorName: 'سارة أ.', body: 'سؤال؟', mine: true, source: 'student' });
    expect(message).not.toHaveProperty('userId');
    const published = (k.realtime.publish.mock.calls[0] as unknown as [string, { type: string; message: { userId: string } }])[1];
    expect(frameForStudent(published as never, 'someone-else')).toMatchObject({ message: { mine: false } });
    expect((frameForStudent(published as never, 'someone-else') as { message: object }).message).not.toHaveProperty('userId');
  });

  it('holds a student to one message every few seconds', async () => {
    const k = kit();
    await k.service.postAsStudent(STUDENT, LIVE, 'أول');
    const error = await k.service.postAsStudent(STUDENT, LIVE, 'تاني').catch((caught: unknown) => caught);
    expect((error as HttpException).getStatus()).toBe(429);
  });

  it('holds the whole room to a few messages a second, whoever sends them', async () => {
    const k = kit();
    const outcomes = await Promise.all(
      Array.from({ length: 8 }, (_, index) =>
        k.service.postAsStudent({ ...STUDENT, id: `student-${index}` }, LIVE, 'x').then(
          () => 'ok',
          (error: HttpException) => (error.getResponse() as { code: string }).code,
        ),
      ),
    );
    expect(outcomes.filter((outcome) => outcome === 'ok').length).toBeLessThanOrEqual(ROOM_PER_SECOND);
    expect(outcomes).toContain('live_chat_busy');
  });

  it('checks access once and loads the messages once for a new stream', async () => {
    const k = kit();
    const row = await k.service.rowFor(STUDENT, LIVE);
    const hello = await k.service.hello(STUDENT, row as never);
    expect(hello).toMatchObject({ type: 'hello', enabled: true, muted: false });
    expect(k.live.findForChat).toHaveBeenCalledTimes(1);
    expect(k.live.assertCanWatch).toHaveBeenCalledTimes(1);
    expect(k.prisma.liveChatMessage.findMany).toHaveBeenCalledTimes(1);
    expect(k.realtime.markWatching).toHaveBeenCalledWith(LIVE);
  });

  it('a busy room hands the student’s own 4 s wait back', async () => {
    const k = kit();
    for (let index = 0; index < ROOM_PER_SECOND; index += 1) await k.service.postAsStudent({ ...STUDENT, id: `other-${index}` }, LIVE, 'x');
    const busy = await k.service.postAsStudent(STUDENT, LIVE, 'x').catch((caught: unknown) => caught);
    expect((busy as HttpException).getResponse()).toMatchObject({ code: 'live_chat_busy' });
    expect(k.redis.del).toHaveBeenCalledWith(`live:chat:cd:${LIVE}:${STUDENT.id}`);
  });

  it('tells a student the moment they are unmuted — and nobody else learns who was', async () => {
    const k = kit();
    const posted = await k.service.postAsStudent(STUDENT, LIVE, 'x');
    await k.service.muteAuthor(LIVE, posted.id);
    await k.service.unmute(LIVE, STUDENT.id);
    const frames = k.realtime.publish.mock.calls.map((call) => (call as unknown as [string, { type: string }])[1]).filter((frame) => frame.type === 'muted');
    expect(frames).toEqual([
      { type: 'muted', userId: STUDENT.id, muted: true },
      { type: 'muted', userId: STUDENT.id, muted: false },
    ]);
    expect(frameForStudent(frames[1] as never, STUDENT.id)).toEqual({ type: 'muted', muted: false });
    expect(frameForStudent(frames[1] as never, 'someone-else')).toBeNull();

    await k.service.muteAuthor(LIVE, posted.id);
    k.realtime.publish.mockClear();
    await k.service.unmuteAll(LIVE);
    expect(k.realtime.publish).toHaveBeenCalledWith(LIVE, { type: 'muted', userId: STUDENT.id, muted: false });
  });

  it('refuses a muted student, a closed chat, and anyone who may not watch', async () => {
    await expect(kit({ session: { mutedUserIds: [STUDENT.id] } }).service.postAsStudent(STUDENT, LIVE, 'x')).rejects.toBeInstanceOf(ForbiddenException);
    await expect(kit({ session: { chatEnabled: false } }).service.postAsStudent(STUDENT, LIVE, 'x')).rejects.toBeInstanceOf(ForbiddenException);
    await expect(kit({ session: { status: 'ended' } }).service.postAsStudent(STUDENT, LIVE, 'x')).rejects.toBeInstanceOf(ForbiddenException);
    await expect(kit({ canWatch: false }).service.postAsStudent(STUDENT, LIVE, 'x')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('does not copy student comments to YouTube unless the teacher switched it on', async () => {
    const k = kit({ routes: [[/^POST \/youtube\/v3\/liveChat\/messages$/, () => ({ json: { id: 'yt-1' } })]] });
    await k.service.postAsStudent(STUDENT, LIVE, 'x');
    await new Promise((resolve) => setImmediate(resolve));
    expect(k.calls).toHaveLength(0);
  });
});

describe('LiveChatService — teacher', () => {
  it('sends a reply to YouTube when asked, and records YouTube’s id', async () => {
    const k = kit({ routes: [[/^POST \/youtube\/v3\/liveChat\/messages$/, () => ({ json: { id: 'yt-1' } })]] });
    const message = await k.service.postAsTeacher(LIVE, 'teacher-1', 'أهلًا', true);
    expect(message).toMatchObject({ source: 'teacher', sentToYoutube: true });
    expect(k.calls[0]!.body).toMatchObject({ snippet: { liveChatId: 'chat-1', textMessageDetails: { messageText: 'أهلًا' } } });
  });

  it('keeps a reply on the platform when today’s cap is reached', async () => {
    const k = kit({ spent: 6_000, routes: [[/^POST \/youtube\/v3\/liveChat\/messages$/, () => ({ json: { id: 'yt-1' } })]] });
    const message = await k.service.postAsTeacher(LIVE, 'teacher-1', 'أهلًا', true);
    expect(message.sentToYoutube).toBe(false);
    expect(k.calls).toHaveLength(0);
  });

  it('mutes a YouTube viewer with a temporary ban, and refuses past the cap', async () => {
    const k = kit({ routes: [[/^POST \/youtube\/v3\/liveChat\/bans$/, () => ({ json: {} })]] });
    const row = await k.prisma.liveChatMessage.create({ data: { liveId: LIVE, source: 'youtube', authorName: 'x', body: 'y', youtubeAuthorChannel: 'UCviewer' } });
    await k.service.muteAuthor(LIVE, row.id as string);
    expect(k.calls[0]!.body).toMatchObject({ snippet: { type: 'temporary', bannedUserDetails: { channelId: 'UCviewer' } } });

    const capped = kit({ spent: 5_900 });
    const other = await capped.prisma.liveChatMessage.create({ data: { liveId: LIVE, source: 'youtube', authorName: 'x', body: 'y', youtubeAuthorChannel: 'UCviewer' } });
    const error = await capped.service.muteAuthor(LIVE, other.id as string).catch((caught: unknown) => caught);
    expect((error as HttpException).getStatus()).toBe(429);
  });

  it('mutes a student on the platform for free', async () => {
    const k = kit();
    const posted = await k.service.postAsStudent(STUDENT, LIVE, 'x');
    await k.service.muteAuthor(LIVE, posted.id);
    expect(k.session.mutedUserIds).toEqual([STUDENT.id]);
    expect(k.calls).toHaveLength(0);
  });

  it('an unticked «كمان على يوتيوب» wins over the broadcast setting; left out, the setting decides', async () => {
    const routes: [RegExp, Handler][] = [[/^POST \/youtube\/v3\/liveChat\/messages$/, () => ({ json: { id: 'yt-9' } })]];
    const unticked = kit({ session: { teacherToYoutube: true }, routes });
    expect((await unticked.service.postAsTeacher(LIVE, 'teacher-1', 'أهلًا', false)).sentToYoutube).toBe(false);
    expect(unticked.calls).toHaveLength(0);

    const fallback = kit({ session: { teacherToYoutube: true }, routes });
    expect((await fallback.service.postAsTeacher(LIVE, 'teacher-1', 'أهلًا')).sentToYoutube).toBe(true);
  });

  it('mutes in one statement each, so mutes at once never overwrite each other; «إلغاء كتم الكل» is one call', async () => {
    const k = kit();
    const one = await k.service.postAsStudent({ ...STUDENT, id: 'student-a' }, LIVE, 'x');
    const two = await k.service.postAsStudent({ ...STUDENT, id: 'student-b' }, LIVE, 'y');
    await Promise.all([k.service.muteAuthor(LIVE, one.id), k.service.muteAuthor(LIVE, two.id)]);
    expect(k.session.mutedUserIds).toEqual(['student-a', 'student-b']);
    // Never a read-modify-write of the whole list.
    expect(k.prisma.liveSession.update).not.toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ mutedUserIds: expect.anything() }) }));

    expect(await k.service.unmuteAll(LIVE)).toEqual({ unmuted: 2 });
    expect(k.session.mutedUserIds).toEqual([]);
  });

  it('remembers a YouTube mute: shown as «مكتوم», and a second press is refused, not paid again', async () => {
    const k = kit({ routes: [[/^POST \/youtube\/v3\/liveChat\/bans$/, () => ({ json: {} })]] });
    const row = await k.prisma.liveChatMessage.create({ data: { liveId: LIVE, source: 'youtube', authorName: 'x', body: 'y', youtubeAuthorChannel: 'UCviewer' } });
    await k.service.muteAuthor(LIVE, row.id as string);
    expect(k.session.youtubeBannedChannels).toEqual(['UCviewer']);
    k.prisma.liveChatMessage.findMany.mockResolvedValueOnce([...k.messages.values()] as never);
    expect((await k.service.adminHistory(LIVE)).messages[0]).toMatchObject({ muted: true });

    const again = await k.service.muteAuthor(LIVE, row.id as string).catch((caught: unknown) => caught);
    expect((again as HttpException).getResponse()).toMatchObject({ code: 'live_chat_already_muted' });
    expect(k.calls.filter((call) => call.url.pathname.endsWith('/bans'))).toHaveLength(1);
    expect(k.quotaSpent()).toBe(200);
  });

  it('turns YouTube’s own refusal of a mute into a readable answer', async () => {
    const k = kit({ routes: [[/^POST \/youtube\/v3\/liveChat\/bans$/, () => ({ status: 403, json: { error: { message: 'quota', errors: [{ reason: 'quotaExceeded' }] } } })]] });
    const row = await k.prisma.liveChatMessage.create({ data: { liveId: LIVE, source: 'youtube', authorName: 'x', body: 'y', youtubeAuthorChannel: 'UCviewer' } });
    const error = await k.service.muteAuthor(LIVE, row.id as string).catch((caught: unknown) => caught);
    expect((error as HttpException).getResponse()).toMatchObject({ code: 'youtube_quota' });
    expect(k.session.youtubeBannedChannels).toEqual([]);
  });

  it('reserves units BEFORE the call: a failed call still counts, a reservation past the cap is handed back', async () => {
    const failing = kit({ routes: [[/^POST \/youtube\/v3\/liveChat\/messages$/, () => ({ status: 500, json: { error: { message: 'boom' } } })]] });
    await failing.service.postAsTeacher(LIVE, 'teacher-1', 'أهلًا', true);
    expect(failing.quotaSpent()).toBe(20); // Google charges a failed call too

    const edge = kit({ spent: 5_990, routes: [[/^POST \/youtube\/v3\/liveChat\/messages$/, () => ({ json: { id: 'yt-1' } })]] });
    expect((await edge.service.postAsTeacher(LIVE, 'teacher-1', 'أهلًا', true)).sentToYoutube).toBe(false);
    expect(edge.calls).toHaveLength(0);
    expect(edge.quotaSpent()).toBe(5_990);
  });

  it('exports CSV with a BOM so Excel reads the Arabic', async () => {
    const k = kit();
    await k.service.postAsStudent(STUDENT, LIVE, 'سؤال "مهم"');
    k.prisma.liveChatMessage.findMany.mockResolvedValueOnce([...k.messages.values()] as never);
    const csv = await k.service.exportCsv(LIVE);
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toContain('"سؤال ""مهم"""');
  });

  it('quotes out a cell that would run as a spreadsheet formula', async () => {
    const k = kit();
    await k.service.postAsStudent(STUDENT, LIVE, '=HYPERLINK("http://x")');
    k.prisma.liveChatMessage.findMany.mockResolvedValueOnce([...k.messages.values()] as never);
    expect(await k.service.exportCsv(LIVE)).toContain(`"'=HYPERLINK(""http://x"")"`);
  });
});

describe('LiveChatService — the YouTube bridge', () => {
  const page = (items: unknown[], extra: Record<string, unknown> = {}) => ({ json: { items, nextPageToken: 'next', pollingIntervalMillis: 2_000, ...extra } });
  const ytMessage = (id: string, text: string) => ({
    id,
    snippet: { type: 'textMessageEvent', publishedAt: '2026-12-10T18:00:00Z', textMessageDetails: { messageText: text } },
    authorDetails: { channelId: 'UCviewer', displayName: 'Mona Ali' },
  });

  it('brings messages in once, marks them as YouTube, and waits at least the floor', async () => {
    const k = kit({ routes: [[/^GET \/youtube\/v3\/liveChat\/messages$/, () => page([ytMessage('m1', 'hi'), ytMessage('m1', 'hi')])]] });
    const before = Date.now();
    expect(await k.service.pollDue(new Date(before))).toBe(1);
    const stored = [...k.messages.values()];
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ source: 'youtube', authorName: 'Mona A.', youtubeMessageId: 'm1' });
    expect((k.session.chatNextPollAt as Date).getTime()).toBe(before + CHAT_POLL_FLOOR_MS);
    expect(k.session.chatPageToken).toBe('next');
  });

  it('stops asking once YouTube says the chat is over', async () => {
    const ended = kit({ routes: [[/^GET \/youtube\/v3\/liveChat\/messages$/, () => page([], { offlineAt: '2026-12-10T19:00:00Z' })]] });
    const now = Date.now();
    await ended.service.pollDue(new Date(now));
    expect((ended.session.chatNextPollAt as Date).getTime()).toBeGreaterThanOrEqual(now + 24 * 3_600_000);

    const refused = kit({ routes: [[/^GET \/youtube\/v3\/liveChat\/messages$/, () => ({ status: 403, json: { error: { message: 'ended', errors: [{ reason: 'liveChatEnded' }] } } })]] });
    await refused.service.pollDue(new Date(now));
    expect((refused.session.chatNextPollAt as Date).getTime()).toBeGreaterThanOrEqual(now + 24 * 3_600_000);
  });

  it('stops talking to YouTube when the ledger cannot be read (Redis down)', async () => {
    const k = kit({ redisDown: true, routes: [[/^GET \/youtube\/v3\/liveChat\/messages$/, () => page([])], [/^POST \/youtube\/v3\/liveChat\/messages$/, () => ({ json: { id: 'yt-1' } })]] });
    expect(await k.service.pollDue()).toBe(0);
    const reply = await k.service.postAsTeacher(LIVE, 'teacher-1', 'أهلًا', true);
    expect(reply.sentToYoutube).toBe(false);
    expect(k.calls).toHaveLength(0);
  });

  it('polls the longest-waiting first, and moves an unwatched broadcast behind the others', async () => {
    const k = kit({ watched: false, routes: [[/^GET \/youtube\/v3\/liveChat\/messages$/, () => page([])]] });
    const now = Date.now();
    await k.service.pollDue(new Date(now));
    const query = (k.prisma.liveSession.findMany.mock.calls[0] as unknown as [{ orderBy: unknown }])[0];
    expect(query.orderBy).toEqual([{ chatNextPollAt: { sort: 'asc', nulls: 'first' } }, { id: 'asc' }]);
    expect((k.session.chatNextPollAt as Date).getTime()).toBe(now + CHAT_POLL_FLOOR_MS);
  });

  it('links our own line when YouTube echoes it back, instead of showing it as «من برّه»', async () => {
    const owner = (id: string, text: string) => ({
      id,
      snippet: { type: 'textMessageEvent', publishedAt: '2026-12-10T18:00:00Z', textMessageDetails: { messageText: text } },
      authorDetails: { channelId: 'UCteacher', displayName: 'Channel', isChatOwner: true },
    });
    const k = kit({ routes: [[/^GET \/youtube\/v3\/liveChat\/messages$/, () => page([owner('yt-echo', 'أهلًا بيكم')])]] });
    const ours = await k.prisma.liveChatMessage.create({ data: { liveId: LIVE, source: 'teacher', userId: 'teacher-1', authorName: 'المدرّس', body: 'أهلًا بيكم' } });
    k.prisma.liveChatMessage.findMany.mockImplementation(async ({ where }: { where: Record<string, unknown> }) =>
      [...k.messages.values()].filter((m) => (where.youtubeMessageId === null ? m.youtubeMessageId === null : false)) as never,
    );
    await k.service.pollDue();
    expect([...k.messages.values()].filter((m) => m.source === 'youtube')).toHaveLength(0);
    expect(k.messages.get(ours.id as string)!.youtubeMessageId).toBe('yt-echo');
  });

  it('a unique clash on the id the poller already linked still counts as sent', async () => {
    const k = kit({ routes: [[/^POST \/youtube\/v3\/liveChat\/messages$/, () => ({ json: { id: 'yt-1' } })]] });
    k.prisma.liveChatMessage.update.mockRejectedValueOnce(Object.assign(new Error('unique'), { code: 'P2002' }));
    expect((await k.service.postAsTeacher(LIVE, 'teacher-1', 'أهلًا', true)).sentToYoutube).toBe(true);
  });

  it('posts a student line to YouTube as «name: text», capped at 200 — the same text the echo is matched by', () => {
    expect(youtubeTextOf({ source: 'student', authorName: 'سارة أ.', body: 'سؤال' })).toBe('سارة أ.: سؤال');
    expect(youtubeTextOf({ source: 'teacher', authorName: 'المدرّس', body: 'x'.repeat(300) })).toHaveLength(200);
  });

  it('does not poll when nobody has the chat open', async () => {
    const k = kit({ watched: false, routes: [[/^GET \/youtube\/v3\/liveChat\/messages$/, () => page([])]] });
    expect(await k.service.pollDue()).toBe(0);
    expect(k.calls).toHaveLength(0);
  });

  it('stops polling once today’s cap is spent', async () => {
    const k = kit({ spent: 5_998, routes: [[/^GET \/youtube\/v3\/liveChat\/messages$/, () => page([])]] });
    expect(await k.service.pollDue()).toBe(0);
    expect(k.calls).toHaveLength(0);
  });
});

describe('the live quota cap', () => {
  it('is 6,000 by default on every stack, and LIVE_YOUTUBE_DAILY_UNITS moves it', () => {
    expect(liveDailyUnits(undefined)).toBe(LIVE_DAILY_UNITS_DEFAULT);
    expect(LIVE_DAILY_UNITS_DEFAULT).toBe(6_000);
    expect(liveDailyUnits('')).toBe(6_000);
    expect(liveDailyUnits('2500')).toBe(2_500);
    expect(liveDailyUnits('99999')).toBe(10_000);
    expect(liveDailyUnits('nope')).toBe(6_000);
  });
});

describe('LiveChatService — «وضع البطء» and «المشتركين بس»', () => {
  it('stretches one student’s wait to the slow-mode window and says how long', async () => {
    const k = kit({ session: { chatSlowSeconds: 30 } });
    await k.service.postAsStudent(STUDENT, LIVE, 'أول');
    const error = await k.service.postAsStudent(STUDENT, LIVE, 'تاني').catch((caught: unknown) => caught);
    expect((error as HttpException).getResponse()).toMatchObject({ code: 'live_chat_slow', seconds: 30 });
    const cooldown = k.redis.set.mock.calls.find((call) => String(call[0]).startsWith('live:chat:cd:'))!;
    expect(cooldown).toEqual([expect.any(String), '1', 'EX', 30, 'NX']);
  });

  it('lets only an account with a live paid grant write when «المشتركين بس» is on', async () => {
    const off = kit({ session: { chatSubscribersOnly: true } });
    const refused = await off.service.postAsStudent(STUDENT, LIVE, 'x').catch((caught: unknown) => caught);
    expect((refused as HttpException).getResponse()).toMatchObject({ code: 'live_chat_subscribers_only' });

    const on = kit({ session: { chatSubscribersOnly: true }, subscribed: true });
    await expect(on.service.postAsStudent(STUDENT, LIVE, 'x')).resolves.toMatchObject({ body: 'x' });
  });
});
