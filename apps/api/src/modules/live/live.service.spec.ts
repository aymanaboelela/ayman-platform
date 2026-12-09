const ENV = {
  APP_URL: 'https://teacher.example',
  BETTER_AUTH_SECRET: 's'.repeat(40),
} as Record<string, string | undefined>;
jest.mock('../../config/env', () => ({ loadEnv: () => ENV }));

import { ForbiddenException, HttpException } from '@nestjs/common';
import type { AuditService } from '../../audit/audit.service';
import type { PrismaService } from '../../prisma/prisma.service';
import type { EntitlementService } from '../entitlement/entitlement.service';
import type { NotificationsService } from '../notifications/notifications.service';
import type { VideoMirrorService } from '../video-mirror/video-mirror.service';
import { YoutubeApiClient } from '../youtube-studio/youtube-api.client';
import { type YoutubeConnectionService, YoutubeNotConnectedException } from '../youtube-studio/youtube-connection.service';
import { LiveSweeper } from './live-sweeper.service';
import { LiveService, statusFromLifecycle } from './live.service';

const COURSE_A = '11111111-1111-4111-8111-111111111111';
const COURSE_B = '22222222-2222-4222-8222-222222222222';
const STUDENT = 'student-1';

interface RecordedCall {
  method: string;
  url: URL;
  body: Record<string, unknown> | null;
}
type Handler = (call: RecordedCall) => { status?: number; json?: unknown } | undefined;

/** A `fetch` that answers from `routes` (first match wins) and records every call. */
function scriptedFetch(routes: [RegExp, Handler][]) {
  const calls: RecordedCall[] = [];
  const fetchFn = async (input: string, init?: RequestInit): Promise<Response> => {
    const url = new URL(input);
    const call: RecordedCall = {
      method: init?.method ?? 'GET',
      url,
      body: typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : null,
    };
    calls.push(call);
    const target = `${call.method} ${url.pathname}`;
    for (const [pattern, handler] of routes) {
      if (!pattern.test(target)) continue;
      const answer = handler(call);
      if (!answer) continue;
      const status = answer.status ?? 200;
      return new Response(status === 204 ? null : JSON.stringify(answer.json ?? {}), { status });
    }
    return new Response(JSON.stringify({ error: { message: `unscripted ${target}` } }), { status: 599 });
  };
  return { fetchFn, calls };
}

type Row = Record<string, unknown> & { id: string };

function matches(row: Row, where: Record<string, unknown>): boolean {
  return Object.entries(where).every(([key, expected]) => {
    if (key === 'OR') return (expected as Record<string, unknown>[]).some((branch) => matches(row, branch));
    const actual = row[key];
    if (expected && typeof expected === 'object' && !(expected instanceof Date)) {
      const filter = expected as { in?: unknown[]; lte?: Date; lt?: Date };
      if (filter.in) return filter.in.includes(actual);
      if (filter.lte) return actual instanceof Date && actual <= filter.lte;
      if (filter.lt) return actual instanceof Date && actual < filter.lt;
      return true;
    }
    return actual === expected;
  });
}

function kit(options: { channel?: boolean; access?: string[]; routes?: [RegExp, Handler][]; lessonUses?: number; mirrorEnabled?: boolean } = {}) {
  const sessions = new Map<string, Row>();
  let seq = 0;
  const notifications: { userId: string; kind: string; payload: unknown }[] = [];
  const prisma = {
    liveSession: {
      create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
        seq += 1;
        const row: Row = {
          id: `0000000${seq}-0000-4000-8000-000000000000`,
          signal: null,
          concurrentViewers: null,
          startedAt: null,
          endedAt: null,
          scheduledDeleteAt: null,
          deletedAt: null,
          notifiedAt: null,
          lastError: null,
          mirrorStatus: 'disabled',
          mirrorHeight: null,
          backupIngestUrl: null,
          createdAt: new Date(),
          description: '',
          privacy: 'unlisted',
          categoryId: '27',
          tags: [],
          enableDvr: true,
          latency: 'ultraLow',
          autoStart: true,
          autoStop: true,
          privacyAfterEnd: null,
          thumbnailSetAt: null,
          chatEnabled: true,
          youtubeChatIn: false,
          teacherToYoutube: false,
          studentsToYoutube: false,
          liveChatId: null,
          chatPageToken: null,
          chatNextPollAt: null,
          mutedUserIds: [],
          ...data,
        };
        sessions.set(row.id, row);
        return row;
      }),
      findUnique: jest.fn(async ({ where }: { where: { id: string } }) => sessions.get(where.id) ?? null),
      findMany: jest.fn(async ({ where }: { where?: Record<string, unknown> } = {}) =>
        [...sessions.values()].filter((row) => !where || matches(row, where)),
      ),
      update: jest.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const row = { ...sessions.get(where.id)!, ...data };
        sessions.set(where.id, row);
        return row;
      }),
    },
    course: {
      count: jest.fn(async ({ where }: { where: { id: { in: string[] } } }) =>
        where.id.in.filter((id) => id === COURSE_A || id === COURSE_B).length,
      ),
      findMany: jest.fn(async () => [
        { id: COURSE_A, title: 'تانية', year: 2, requiresGrant: true, subjectId: 'subject-1' },
        { id: COURSE_B, title: 'أولى', year: 1, requiresGrant: true, subjectId: 'subject-1' },
      ]),
    },
    liveChatMessage: { deleteMany: jest.fn(async () => ({ count: 7 })) },
    lessonVideo: { count: jest.fn(async () => options.lessonUses ?? 0) },
    lessonResource: { count: jest.fn(async () => 0) },
    youtubeConnection: { findUnique: jest.fn(async () => ({ channelTitle: 'قناة المنصة' })) },
    accessGrant: { findMany: jest.fn(async () => [{ userId: STUDENT }, { userId: 'student-2' }]) },
    enrollment: { findMany: jest.fn(async () => []) },
    notification: {
      createMany: jest.fn(async ({ data }: { data: typeof notifications }) => {
        notifications.push(...data);
        return { count: data.length };
      }),
    },
  };

  const { fetchFn, calls } = scriptedFetch(options.routes ?? []);
  const connection = {
    channel: jest.fn(async () => (options.channel === false ? null : { id: 'UCchannel', uploadsPlaylistId: null })),
    client: jest.fn(() => ({ clientId: 'c', clientSecret: 's', redirectUri: 'r' })),
    withAccess: jest.fn(async <T>(work: (token: string) => Promise<T>) => work('access-token')),
  };
  const access = new Set(options.access ?? []);
  const entitlement = {
    resolveCourseAccess: jest.fn(async (userId: string, courseId: string) =>
      access.has(`${userId}:${courseId}`) ? { allowed: true } : { allowed: false, reason: 'no_grant' },
    ),
  };
  const audit = { record: jest.fn(async () => ({ id: 1n, prevHash: null, hash: 'h' })) };
  const announce = { announceAll: jest.fn(async () => undefined) };
  const storage = { deletePrefix: jest.fn(async () => undefined) };
  const mirror = { publicUrl: 'https://vtest.example', enabled: options.mirrorEnabled ?? true, objectStorage: storage };
  const store = new Map<string, string>();
  const redis = {
    get: jest.fn(async (key: string) => store.get(key) ?? null),
    set: jest.fn(async (key: string, value: string) => void store.set(key, value)),
    del: jest.fn(async (key: string) => void store.delete(key)),
    incrby: jest.fn(async (key: string, by: number) => {
      const next = Number(store.get(key) ?? 0) + by;
      store.set(key, String(next));
      return next;
    }),
    expire: jest.fn(async () => 1),
  };
  const signature = { detect: jest.fn(async () => ({ mime: 'image/png', ext: 'png' })) };
  const realtime = { publish: jest.fn(async () => undefined) };

  const service = new LiveService(
    prisma as unknown as PrismaService,
    audit as unknown as AuditService,
    announce as unknown as NotificationsService,
    entitlement as unknown as EntitlementService,
    connection as unknown as YoutubeConnectionService,
    new YoutubeApiClient(fetchFn),
    mirror as unknown as VideoMirrorService,
    redis as unknown as never,
    signature as unknown as never,
    realtime as unknown as never,
  );
  return { service, prisma, sessions, calls, audit, announce, storage, notifications, entitlement, redis, realtime, store };
}

/** The three calls `create` makes, answered the way YouTube does. */
const CREATE_ROUTES: [RegExp, Handler][] = [
  [/^POST \/youtube\/v3\/liveBroadcasts$/, () => ({ json: { id: 'bcast111111', status: { lifeCycleStatus: 'created' } } })],
  [
    /^POST \/youtube\/v3\/liveStreams$/,
    () => ({
      json: {
        id: 'stream-1',
        cdn: { ingestionInfo: { ingestionAddress: 'rtmp://a.rtmp.youtube.com/live2', streamName: 'abcd-efgh-ijkl' } },
      },
    }),
  ],
  [/^POST \/youtube\/v3\/liveBroadcasts\/bind$/, () => ({ json: { id: 'bcast111111' } })],
  [/^GET \/youtube\/v3\/videos$/, (call) => (call.url.searchParams.get('part') === 'snippet' ? { json: { items: [{ id: 'bcast111111', snippet: { title: 't', categoryId: '22', defaultLanguage: 'ar' } }] } } : undefined)],
  [/^PUT \/youtube\/v3\/videos$/, () => ({ json: { id: 'bcast111111' } })],
];

const createInput = (over: Record<string, unknown> = {}) => ({
  title: 'مراجعة ليلة الامتحان',
  courseIds: [COURSE_A],
  scheduledStartAt: null,
  deleteAfterHours: 4,
  ...over,
});

describe('statusFromLifecycle', () => {
  const now = new Date('2026-12-09T18:00:00Z');
  it('reads YouTube’s words as ours', () => {
    expect(statusFromLifecycle('live', null, now)).toBe('live');
    expect(statusFromLifecycle('liveStarting', null, now)).toBe('live');
    expect(statusFromLifecycle('complete', null, now)).toBe('ended');
    expect(statusFromLifecycle('ready', null, now)).toBe('waiting');
    expect(statusFromLifecycle('ready', new Date('2026-12-09T20:00:00Z'), now)).toBe('scheduled');
    expect(statusFromLifecycle(undefined, null, now)).toBeNull();
  });
});

describe('LiveService.create', () => {
  it('makes an unlisted, embeddable, self-starting broadcast bound to a fresh RTMP stream', async () => {
    const { service, calls, sessions } = kit({ routes: CREATE_ROUTES });
    const created = await service.create(createInput(), 'admin-1');

    const insert = calls.find((call) => call.url.pathname === '/youtube/v3/liveBroadcasts')!;
    expect(insert.body).toMatchObject({
      snippet: { title: 'مراجعة ليلة الامتحان' },
      status: { privacyStatus: 'unlisted', selfDeclaredMadeForKids: false },
      contentDetails: {
        enableAutoStart: true,
        enableAutoStop: true,
        enableEmbed: true,
        latencyPreference: 'ultraLow',
        monitorStream: { enableMonitorStream: false },
      },
    });
    const stream = calls.find((call) => call.url.pathname === '/youtube/v3/liveStreams')!;
    expect(stream.body).toMatchObject({ cdn: { ingestionType: 'rtmp' } });
    const bind = calls.find((call) => call.url.pathname === '/youtube/v3/liveBroadcasts/bind')!;
    expect(bind.url.searchParams.get('id')).toBe('bcast111111');
    expect(bind.url.searchParams.get('streamId')).toBe('stream-1');

    // The teacher sees the key; the table holds only its ciphertext.
    expect(created.ingest).toEqual({ rtmpUrl: 'rtmp://a.rtmp.youtube.com/live2', backupRtmpUrl: null, streamKey: 'abcd-efgh-ijkl' });
    const row = [...sessions.values()][0]!;
    expect(row.streamKeyCiphertext).not.toContain('abcd-efgh-ijkl');
    expect(row.status).toBe('waiting');
    expect(created.courses).toEqual([{ id: COURSE_A, title: 'تانية' }]);
  });

  it('is «scheduled» when the time is later', async () => {
    const { service } = kit({ routes: CREATE_ROUTES });
    const later = new Date(Date.now() + 3 * 3_600_000).toISOString();
    expect((await service.create(createInput({ scheduledStartAt: later }), 'admin-1')).status).toBe('scheduled');
  });

  it('refuses without a linked channel, before asking Google anything', async () => {
    const { service, calls } = kit({ channel: false, routes: CREATE_ROUTES });
    await expect(service.create(createInput(), 'admin-1')).rejects.toBeInstanceOf(YoutubeNotConnectedException);
    expect(calls).toHaveLength(0);
  });

  it('says «live not enabled» in its own code — the 24-hour first-time step', async () => {
    const { service } = kit({
      routes: [
        [
          /^POST \/youtube\/v3\/liveBroadcasts$/,
          () => ({ status: 403, json: { error: { message: 'live streaming is not enabled', errors: [{ reason: 'liveStreamingNotEnabled' }] } } }),
        ],
      ],
    });
    const error = await service.create(createInput(), 'admin-1').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(403);
    expect((error as HttpException).getResponse()).toMatchObject({ code: 'live_not_enabled' });
  });

  it('cleans the broadcast off the channel when the stream cannot be made', async () => {
    const { service, calls } = kit({
      routes: [
        CREATE_ROUTES[0]!,
        [/^POST \/youtube\/v3\/liveStreams$/, () => ({ status: 500, json: { error: { message: 'boom' } } })],
        [/^DELETE \/youtube\/v3\/liveBroadcasts$/, () => ({ status: 204 })],
      ],
    });
    await expect(service.create(createInput(), 'admin-1')).rejects.toBeInstanceOf(HttpException);
    expect(calls.some((call) => call.method === 'DELETE' && call.url.pathname === '/youtube/v3/liveBroadcasts')).toBe(true);
  });
});

describe('LiveService.refreshDue', () => {
  const lookRoutes = (lifecycle: string, extra: Record<string, unknown> = {}): [RegExp, Handler][] => [
    ...CREATE_ROUTES,
    [/^GET \/youtube\/v3\/liveBroadcasts$/, () => ({ json: { items: [{ id: 'bcast111111', status: { lifeCycleStatus: lifecycle }, snippet: extra } ] } })],
    [/^GET \/youtube\/v3\/liveStreams$/, () => ({ json: { items: [{ id: 'stream-1', status: { healthStatus: { status: 'good' } } }] } })],
    [/^GET \/youtube\/v3\/videos$/, () => ({ json: { items: [{ id: 'bcast111111', liveStreamingDetails: { concurrentViewers: '87' } }] } })],
    [/^DELETE \/youtube\/v3\/liveStreams$/, () => ({ status: 204 })],
  ];

  it('goes live, tells every grant holder ONCE, and never again on the next look', async () => {
    const { service, sessions, notifications } = kit({ routes: lookRoutes('live') });
    const created = await service.create(createInput(), 'admin-1');

    await service.refreshDue([...sessions.values()] as never, 0);
    await new Promise((resolve) => setImmediate(resolve));
    const row = sessions.get(created.id)!;
    expect(row.status).toBe('live');
    expect(row.startedAt).toBeInstanceOf(Date);
    expect(row.signal).toBe('good');
    expect(notifications.map((item) => item.userId).sort()).toEqual([STUDENT, 'student-2']);
    expect(notifications[0]).toMatchObject({ kind: 'live_started', payload: { liveId: created.id, title: 'مراجعة ليلة الامتحان' } });

    await service.refreshDue([...sessions.values()] as never, 0);
    await new Promise((resolve) => setImmediate(resolve));
    expect(notifications).toHaveLength(2);
    expect(sessions.get(created.id)!.concurrentViewers).toBe(87);
  });

  it('ends: dates the deletion from the real end time and queues the R2 copy', async () => {
    const endedAt = '2026-12-09T20:00:00.000Z';
    const { service, sessions } = kit({ routes: lookRoutes('complete', { actualEndTime: endedAt }) });
    const created = await service.create(createInput({ deleteAfterHours: 4 }), 'admin-1');

    await service.refreshDue([...sessions.values()] as never, 0);
    const row = sessions.get(created.id)!;
    expect(row.status).toBe('ended');
    expect((row.endedAt as Date).toISOString()).toBe(endedAt);
    expect((row.scheduledDeleteAt as Date).toISOString()).toBe('2026-12-10T00:00:00.000Z');
    expect(row.mirrorStatus).toBe('pending');
  });

  it('keeps a recording set to «من غير مسح»', async () => {
    const { service, sessions } = kit({ routes: lookRoutes('complete') });
    const created = await service.create(createInput({ deleteAfterHours: null }), 'admin-1');
    await service.refreshDue([...sessions.values()] as never, 0);
    expect(sessions.get(created.id)!.scheduledDeleteAt).toBeNull();
  });

  it('does not ask Google about a row looked at a moment ago', async () => {
    const { service, sessions, calls } = kit({ routes: lookRoutes('ready') });
    await service.create(createInput(), 'admin-1');
    const before = calls.length;
    await service.refreshDue([...sessions.values()] as never, 30_000);
    expect(calls.length).toBe(before);
  });
});

describe('LiveService.watch / nowFor', () => {
  const live = async (k: ReturnType<typeof kit>, patch: Record<string, unknown>) => {
    const created = await k.service.create(createInput(), 'admin-1');
    k.sessions.set(created.id, { ...k.sessions.get(created.id)!, ...patch });
    return created.id;
  };

  it('turns away a student with no live grant on any of its courses', async () => {
    const k = kit({ routes: CREATE_ROUTES });
    const id = await live(k, { status: 'live' });
    await expect(k.service.watch({ id: STUDENT, role: 'student' }, id)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('plays it for a subscriber — YouTube while live, our copy once the recording is mirrored', async () => {
    const k = kit({ routes: CREATE_ROUTES, access: [`${STUDENT}:${COURSE_A}`] });
    const id = await live(k, { status: 'live' });
    const onAir = await k.service.watch({ id: STUDENT, role: 'student' }, id);
    expect(onAir.video).toMatchObject({ provider: 'youtube', youtubeId: 'bcast111111', mirror: null });

    k.sessions.set(id, { ...k.sessions.get(id)!, status: 'ended', mirrorStatus: 'ready', mirrorHeight: 720 });
    const recording = await k.service.watch({ id: STUDENT, role: 'student' }, id);
    expect(recording.video?.mirror).toMatchObject({ maxHeight: 720 });
    expect(recording.video?.mirror?.hlsUrl.startsWith('https://vtest.example/')).toBe(true);
  });

  it('shows nothing to play once the recording is deleted', async () => {
    const k = kit({ routes: CREATE_ROUTES, access: [`${STUDENT}:${COURSE_A}`] });
    const id = await live(k, { status: 'deleted' });
    expect((await k.service.watch({ id: STUDENT, role: 'student' }, id)).video).toBeNull();
  });

  it('lets staff look at any broadcast', async () => {
    const k = kit({ routes: CREATE_ROUTES });
    const id = await live(k, { status: 'live' });
    await expect(k.service.watch({ id: 'staff-1', role: 'admin' }, id)).resolves.toMatchObject({ id });
  });

  it('lists only the broadcasts this student may watch', async () => {
    const k = kit({ routes: CREATE_ROUTES, access: [`${STUDENT}:${COURSE_A}`] });
    const mine = await live(k, { status: 'live' });
    const created = await k.service.create(createInput({ courseIds: [COURSE_B] }), 'admin-1');
    k.sessions.set(created.id, { ...k.sessions.get(created.id)!, status: 'live' });

    const now = await k.service.nowFor(STUDENT);
    expect(now.items.map((item) => item.id)).toEqual([mine]);
  });
});

describe('LiveSweeper', () => {
  it('removes a recording whose time has come — off the channel AND out of the bucket', async () => {
    const k = kit({
      routes: [
        ...CREATE_ROUTES,
        [/^DELETE \/youtube\/v3\/videos$/, () => ({ status: 204 })],
        [/^DELETE \/youtube\/v3\/liveStreams$/, () => ({ status: 204 })],
      ],
    });
    const created = await k.service.create(createInput(), 'admin-1');
    k.sessions.set(created.id, { ...k.sessions.get(created.id)!, status: 'ended', scheduledDeleteAt: new Date(Date.now() - 1000) });

    const result = await new LiveSweeper(k.service).sweep();
    expect(result.deleted).toBe(1);
    expect(k.sessions.get(created.id)!.status).toBe('deleted');
    expect(k.storage.deletePrefix).toHaveBeenCalledTimes(1);
    expect(k.calls.some((call) => call.method === 'DELETE' && call.url.pathname === '/youtube/v3/videos')).toBe(true);
    expect(k.audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'live:delete', metadata: expect.objectContaining({ by: 'schedule' }) }));
  });

  it('treats a video already gone from YouTube as deleted, not as a failure', async () => {
    const k = kit({
      routes: [
        ...CREATE_ROUTES,
        [/^DELETE \/youtube\/v3\/videos$/, () => ({ status: 404, json: { error: { message: 'not found', errors: [{ reason: 'videoNotFound' }] } } })],
        [/^DELETE \/youtube\/v3\/liveBroadcasts$/, () => ({ status: 404, json: { error: { message: 'not found' } } })],
        [/^DELETE \/youtube\/v3\/liveStreams$/, () => ({ status: 204 })],
      ],
    });
    const created = await k.service.create(createInput(), 'admin-1');
    k.sessions.set(created.id, { ...k.sessions.get(created.id)!, status: 'ended', scheduledDeleteAt: new Date(Date.now() - 1000) });

    await new LiveSweeper(k.service).sweep();
    expect(k.sessions.get(created.id)!.status).toBe('deleted');
  });

  it('leaves a recording before its time alone', async () => {
    const k = kit({ routes: CREATE_ROUTES });
    const created = await k.service.create(createInput(), 'admin-1');
    k.sessions.set(created.id, { ...k.sessions.get(created.id)!, status: 'ended', scheduledDeleteAt: new Date(Date.now() + 3_600_000) });
    expect((await new LiveSweeper(k.service).sweep()).deleted).toBe(0);
    expect(k.sessions.get(created.id)!.status).toBe('ended');
  });
});

describe('LiveService — the stream key', () => {
  it('is shown only to a caller who may publish', async () => {
    const k = kit({ routes: CREATE_ROUTES });
    const created = await k.service.create(createInput(), 'admin-1');
    expect((await k.service.one(created.id, true)).ingest?.streamKey).toBe('abcd-efgh-ijkl');
    expect((await k.service.one(created.id, false)).ingest).toBeNull();
  });
});

describe('LiveService — review fixes', () => {
  const deletable = (k: ReturnType<typeof kit>, id: string) =>
    k.sessions.set(id, { ...k.sessions.get(id)!, status: 'ended', scheduledDeleteAt: new Date(Date.now() - 1000) });

  it('never deletes a recording a lecture now uses — not on YouTube, not in R2', async () => {
    const k = kit({ lessonUses: 1, routes: [...CREATE_ROUTES, [/^DELETE \/youtube\/v3\/liveStreams$/, () => ({ status: 204 })]] });
    const created = await k.service.create(createInput(), 'admin-1');
    deletable(k, created.id);

    await new LiveSweeper(k.service).sweep();
    expect(k.sessions.get(created.id)!.status).toBe('deleted');
    expect(k.calls.some((call) => call.method === 'DELETE' && call.url.pathname === '/youtube/v3/videos')).toBe(false);
    expect(k.storage.deletePrefix).not.toHaveBeenCalled();
    expect(k.audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'live:delete', metadata: expect.objectContaining({ keptForLessons: true }) }));
  });

  it('takes the chat with the recording — students’ words and the mute list', async () => {
    const k = kit({ lessonUses: 1, routes: [...CREATE_ROUTES, [/^DELETE \/youtube\/v3\/liveStreams$/, () => ({ status: 204 })]] });
    const created = await k.service.create(createInput(), 'admin-1');
    k.sessions.set(created.id, { ...k.sessions.get(created.id)!, mutedUserIds: [STUDENT] });
    deletable(k, created.id);

    await new LiveSweeper(k.service).sweep();
    expect(k.prisma.liveChatMessage.deleteMany).toHaveBeenCalledWith({ where: { liveId: created.id } });
    expect(k.sessions.get(created.id)!.mutedUserIds).toEqual([]);
    expect(k.realtime.publish).toHaveBeenCalledWith(created.id, { type: 'clear' });
    expect(k.audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'live:delete', metadata: expect.objectContaining({ chatMessagesDeleted: 7 }) }));
  });

  it('tells «مدرّس المادة» grant holders too', async () => {
    const k = kit({
      routes: [
        ...CREATE_ROUTES,
        [/^GET \/youtube\/v3\/liveBroadcasts$/, () => ({ json: { items: [{ id: 'bcast111111', status: { lifeCycleStatus: 'live' } }] } })],
        [/^GET \/youtube\/v3\/liveStreams$/, () => ({ json: { items: [] } })],
      ],
    });
    await k.service.create(createInput(), 'admin-1');
    await k.service.refreshDue([...k.sessions.values()] as never, 0);
    await new Promise((resolve) => setImmediate(resolve));

    const where = (k.prisma.accessGrant.findMany.mock.calls[0] as unknown as [{ where: unknown }])[0].where;
    expect(JSON.stringify(where)).toContain('"scope":"subject_teacher"');
    expect(JSON.stringify(where)).toContain('subject-1');
  });

  it('answers the banner from Redis, and forgets the shared list when a status changes', async () => {
    const k = kit({ routes: CREATE_ROUTES, access: [`${STUDENT}:${COURSE_A}`] });
    const created = await k.service.create(createInput(), 'admin-1');
    k.sessions.set(created.id, { ...k.sessions.get(created.id)!, status: 'live' });

    await k.service.nowFor(STUDENT);
    const reads = k.prisma.liveSession.findMany.mock.calls.length;
    const checks = k.entitlement.resolveCourseAccess.mock.calls.length;
    await k.service.nowFor(STUDENT);
    expect(k.prisma.liveSession.findMany.mock.calls.length).toBe(reads);
    expect(k.entitlement.resolveCourseAccess.mock.calls.length).toBe(checks);

    await k.service.create(createInput(), 'admin-1');
    expect(k.redis.del).toHaveBeenCalledWith('live:now:rows');
  });

  it('costs no entitlement check at all when nothing is on', async () => {
    const k = kit();
    expect((await k.service.nowFor(STUDENT)).items).toEqual([]);
    expect(k.entitlement.resolveCourseAccess).not.toHaveBeenCalled();
  });
});

describe('LiveService — settings (phase 2)', () => {
  /** What YouTube holds — including choices made in Studio that a blind update would wipe. */
  const ON_YOUTUBE = {
    id: 'bcast111111',
    snippet: { title: 'من استوديو', description: 'وصف من الاستوديو', scheduledStartTime: '2026-12-10T18:00:00Z', scheduledEndTime: '2026-12-10T20:00:00Z', liveChatId: 'chat-1' },
    status: { lifeCycleStatus: 'ready', privacyStatus: 'unlisted' },
    contentDetails: {
      boundStreamId: 'stream-1',
      boundStreamLastUpdateTimeMs: '2026-12-10T17:00:00Z',
      monitorStream: { enableMonitorStream: false, broadcastStreamDelayMs: 0, embedHtml: '<iframe>' },
      enableEmbed: true,
      enableDvr: true,
      recordFromStart: true,
      enableClosedCaptions: true,
      closedCaptionsType: 'closedCaptionsHttpPost',
      latencyPreference: 'low',
      enableLowLatency: true,
      enableAutoStart: false,
      enableAutoStop: true,
      projection: 'rectangular',
    },
  };
  const UPDATE_ROUTES: [RegExp, Handler][] = [
    ...CREATE_ROUTES,
    [/^GET \/youtube\/v3\/liveBroadcasts$/, () => ({ json: { items: [ON_YOUTUBE] } })],
    [/^PUT \/youtube\/v3\/liveBroadcasts$/, () => ({ json: { id: 'bcast111111' } })],
    [/^POST \/upload\/youtube\/v3\/thumbnails\/set$/, () => ({ json: {} })],
  ];
  /** The status look sees the broadcast complete; the merge-read gets the full broadcast. */
  const ENDING_ROUTES = (): [RegExp, Handler][] => [
    [
      /^GET \/youtube\/v3\/liveBroadcasts$/,
      (call) =>
        call.url.searchParams.get('id') === 'bcast111111'
          ? { json: { items: [{ ...ON_YOUTUBE, status: { lifeCycleStatus: 'complete', privacyStatus: 'unlisted' } }] } }
          : undefined,
    ],
    [/^GET \/youtube\/v3\/liveStreams$/, () => ({ json: { items: [] } })],
    [/^DELETE \/youtube\/v3\/liveStreams$/, () => ({ status: 204 })],
    ...UPDATE_ROUTES,
  ];

  it('files a new broadcast under «Education», keeping the video’s other snippet fields', async () => {
    const k = kit({ routes: CREATE_ROUTES });
    await k.service.create(createInput(), 'admin-1');
    const put = k.calls.find((call) => call.method === 'PUT' && call.url.pathname === '/youtube/v3/videos')!;
    expect(put.url.searchParams.get('part')).toBe('snippet');
    expect(put.body).toMatchObject({ snippet: { categoryId: '27', defaultLanguage: 'ar' } });
    expect(put.body).not.toHaveProperty('status');
  });

  it('sends privacy and DVR in ONE broadcast update, always with embed on, and never touches the video status', async () => {
    const k = kit({ routes: UPDATE_ROUTES });
    const created = await k.service.create(createInput(), 'admin-1');
    const before = k.calls.length;
    const updated = await k.service.updateSettings(created.id, { privacy: 'public', enableDvr: false });

    const sent = k.calls.slice(before).filter((call) => call.method === 'PUT');
    expect(sent).toHaveLength(1);
    expect(sent[0]!.url.searchParams.get('part')).toBe('status,contentDetails');
    expect(sent[0]!.url.pathname).toBe('/youtube/v3/liveBroadcasts');
    expect(sent[0]!.body).toMatchObject({
      status: { privacyStatus: 'public' },
      contentDetails: { enableDvr: false, enableEmbed: true, monitorStream: { enableMonitorStream: false } },
    });
    expect(updated.settings.privacy).toBe('public');
    expect(updated.shareUrl).toBe('https://youtu.be/bcast111111');
  });

  it('refuses latency once the broadcast is on air, before calling YouTube', async () => {
    const k = kit({ routes: UPDATE_ROUTES });
    const created = await k.service.create(createInput(), 'admin-1');
    k.sessions.set(created.id, { ...k.sessions.get(created.id)!, status: 'live' });
    const before = k.calls.length;
    const error = await k.service.updateSettings(created.id, { latency: 'normal' }).catch((caught: unknown) => caught);
    expect((error as HttpException).getResponse()).toMatchObject({ code: 'live_locked_setting' });
    expect(k.calls.length).toBe(before);
  });

  it('writes tags through the video snippet, read-modify-write', async () => {
    const k = kit({ routes: UPDATE_ROUTES });
    const created = await k.service.create(createInput(), 'admin-1');
    const before = k.calls.length;
    await k.service.updateSettings(created.id, { tags: ['بايثون', 'مراجعة'], categoryId: '28' });
    const put = k.calls.slice(before).find((call) => call.method === 'PUT' && call.url.pathname === '/youtube/v3/videos')!;
    expect(put.body).toMatchObject({ snippet: { tags: ['بايثون', 'مراجعة'], categoryId: '28', defaultLanguage: 'ar' } });
  });

  it('platform-only switches cost no YouTube call, and the chat switch reaches open streams', async () => {
    const k = kit({ routes: UPDATE_ROUTES });
    const created = await k.service.create(createInput(), 'admin-1');
    const before = k.calls.length;
    await k.service.updateSettings(created.id, { chatEnabled: false, youtubeChatIn: true, deleteAfterHours: 8 });
    expect(k.calls.length).toBe(before);
    expect(k.realtime.publish).toHaveBeenCalledWith(created.id, { type: 'enabled', enabled: false });
  });

  it('switches the recording’s privacy at the end when asked', async () => {
    const k = kit({ routes: ENDING_ROUTES() });
    const created = await k.service.create(createInput(), 'admin-1');
    k.sessions.set(created.id, { ...k.sessions.get(created.id)!, privacyAfterEnd: 'public' });
    await k.service.refreshDue([...k.sessions.values()] as never, 0);
    expect(k.sessions.get(created.id)!.privacy).toBe('public');
  });

  it('merges a change over what YouTube holds and sends each touched part WHOLE — Studio edits survive', async () => {
    const k = kit({ routes: UPDATE_ROUTES });
    const created = await k.service.create(createInput(), 'admin-1');
    const before = k.calls.length;
    await k.service.updateSettings(created.id, { enableDvr: false, title: 'عنوان جديد' });

    const read = k.calls.slice(before).find((call) => call.method === 'GET' && call.url.pathname === '/youtube/v3/liveBroadcasts');
    expect(read?.url.searchParams.get('part')).toBe('snippet,status,contentDetails');
    const put = k.calls.slice(before).find((call) => call.method === 'PUT' && call.url.pathname === '/youtube/v3/liveBroadcasts')!;
    expect(put.url.searchParams.get('part')).toBe('snippet,contentDetails');
    expect(put.body).toEqual({
      id: 'bcast111111',
      snippet: {
        title: 'عنوان جديد',
        description: 'وصف من الاستوديو',
        scheduledStartTime: '2026-12-10T18:00:00Z',
        scheduledEndTime: '2026-12-10T20:00:00Z',
      },
      contentDetails: {
        monitorStream: { enableMonitorStream: false, broadcastStreamDelayMs: 0 },
        enableEmbed: true,
        enableDvr: false,
        recordFromStart: true,
        enableClosedCaptions: true,
        closedCaptionsType: 'closedCaptionsHttpPost',
        latencyPreference: 'low',
        enableLowLatency: true,
        enableAutoStart: false,
        enableAutoStop: true,
        projection: 'rectangular',
      },
    });
  });

  it('a category-only save keeps the description and tags YouTube already has', async () => {
    const k = kit({
      routes: [
        [/^GET \/youtube\/v3\/videos$/, () => ({ json: { items: [{ id: 'bcast111111', snippet: { title: 'من استوديو', description: 'وصف من الاستوديو', tags: ['قديم'], categoryId: '27' } }] } })],
        ...UPDATE_ROUTES,
      ],
    });
    const created = await k.service.create(createInput(), 'admin-1');
    const before = k.calls.length;
    await k.service.updateSettings(created.id, { categoryId: '28' });
    const sent = k.calls.slice(before).filter((call) => call.method === 'PUT');
    expect(sent).toHaveLength(1); // the video only — the broadcast did not change
    expect(sent[0]!.body).toMatchObject({ snippet: { title: 'من استوديو', description: 'وصف من الاستوديو', tags: ['قديم'], categoryId: '28' } });
  });

  it('keeps what reached YouTube when the second call fails, and says what did not save', async () => {
    const k = kit({ routes: [[/^PUT \/youtube\/v3\/videos$/, () => ({ status: 400, json: { error: { message: 'bad tags', errors: [{ reason: 'invalidTags' }] } } })], ...UPDATE_ROUTES] });
    const created = await k.service.create(createInput(), 'admin-1');
    const error = await k.service.updateSettings(created.id, { privacy: 'public', tags: ['x'] }).catch((caught: unknown) => caught);
    expect((error as HttpException).getResponse()).toMatchObject({ code: 'live_partial_save' });
    expect(k.sessions.get(created.id)).toMatchObject({ privacy: 'public', tags: [] });
  });

  it('locks DVR once the broadcast is on air', async () => {
    const k = kit({ routes: UPDATE_ROUTES });
    const created = await k.service.create(createInput(), 'admin-1');
    k.sessions.set(created.id, { ...k.sessions.get(created.id)!, status: 'live' });
    const error = await k.service.updateSettings(created.id, { enableDvr: false }).catch((caught: unknown) => caught);
    expect((error as HttpException).getResponse()).toMatchObject({ code: 'live_locked_setting' });
  });

  it('refuses «خاص» while students still watch through YouTube, and on a stack without the R2 copy', async () => {
    const k = kit({ routes: UPDATE_ROUTES });
    const created = await k.service.create(createInput(), 'admin-1');
    const before = k.calls.length;
    const live = await k.service.updateSettings(created.id, { privacy: 'private' }).catch((caught: unknown) => caught);
    expect((live as HttpException).getResponse()).toMatchObject({ code: 'live_private_wait_copy' });

    k.sessions.set(created.id, { ...k.sessions.get(created.id)!, status: 'ended', mirrorStatus: 'ready' });
    expect((await k.service.updateSettings(created.id, { privacy: 'private' })).settings.privacy).toBe('private');

    const bare = kit({ routes: UPDATE_ROUTES, mirrorEnabled: false });
    const other = await bare.service.create(createInput(), 'admin-1');
    const refused = await bare.service.updateSettings(other.id, { privacyAfterEnd: 'private' }).catch((caught: unknown) => caught);
    expect((refused as HttpException).getResponse()).toMatchObject({ code: 'live_private_no_mirror' });
    expect(k.calls.slice(before).filter((call) => call.method === 'PUT' && call.url.pathname === '/youtube/v3/liveBroadcasts')).toHaveLength(1);
  });

  it('«بعد ما يخلص ← خاص» waits for the R2 copy, then applies by itself', async () => {
    const k = kit({ routes: ENDING_ROUTES() });
    const created = await k.service.create(createInput(), 'admin-1');
    k.sessions.set(created.id, { ...k.sessions.get(created.id)!, privacyAfterEnd: 'private' });
    await k.service.refreshDue([...k.sessions.values()] as never, 0);
    // Ended, the copy pending: still unlisted, so the mirror can fetch it and the embed plays.
    expect(k.sessions.get(created.id)).toMatchObject({ status: 'ended', privacy: 'unlisted', mirrorStatus: 'pending' });
    expect(await k.service.applyDeferredPrivacy()).toBe(0);

    k.sessions.set(created.id, { ...k.sessions.get(created.id)!, mirrorStatus: 'ready' });
    expect(await k.service.applyDeferredPrivacy()).toBe(1);
    expect(k.sessions.get(created.id)!.privacy).toBe('private');
  });

  it('sets a thumbnail from the bytes, not the name', async () => {
    const k = kit({ routes: UPDATE_ROUTES });
    const created = await k.service.create(createInput(), 'admin-1');
    const updated = await k.service.setThumbnail(created.id, { buffer: Buffer.from('x'), size: 1 });
    expect(updated.settings.thumbnailSetAt).not.toBeNull();
  });
});
