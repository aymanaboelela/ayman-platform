import { BadRequestException, ForbiddenException, HttpException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type Redis from 'ioredis';
import { liveCopy } from '@ayman/contracts/copy/live';
import type {
  LiveChatAdminHistory,
  LiveChatAdminMessage,
  LiveChatFrame,
  LiveChatHistory,
  LiveChatMessage,
} from '@ayman/contracts/live';
import { AuditService } from '../../audit/audit.service';
import type { LiveChatMessage as ChatRow, LiveSession } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { REDIS } from '../../redis/redis.module';
import { YoutubeApiClient, YoutubeApiError } from '../youtube-studio/youtube-api.client';
import { YoutubeConnectionService } from '../youtube-studio/youtube-connection.service';
import { LiveChatRealtime } from './live-chat-realtime';
import { LiveQuota, UNITS } from './live-quota';
import { LIVE_RESOURCE, LiveService } from './live.service';

/** The last N messages a stream opens with. */
const HISTORY = 100;
/** One message per student per this many seconds, per broadcast. */
export const STUDENT_COOLDOWN_S = 4;
/** Student messages a second across one broadcast — the room's slow mode. */
export const ROOM_PER_SECOND = 5;

/** YouTube's answers that mean the chat is over for good — no more polling for it. */
const CHAT_OVER = new Set(['liveChatEnded', 'liveChatNotFound', 'liveChatDisabled', 'forbidden']);
/** «Never again» for a chat: longer than any broadcast, after which the row is `ended` anyway. */
const CHAT_OVER_MS = 24 * 3_600_000;

/**
 * The floor under YouTube's `pollingIntervalMillis` (it often says 1–5 s).
 * At 5 units a poll, 20 s is 15 units a minute — 900 an hour of a broadcast
 * someone is watching with «شات يوتيوب» on. See the PR for the full budget.
 */
export const CHAT_POLL_FLOOR_MS = 20_000;
/** How far back the poller looks for our own message that came back from YouTube. */
const ECHO_WINDOW_MS = 10 * 60_000;
/** A YouTube viewer the teacher mutes is banned from that chat for this long (≤ 24 h). */
const YOUTUBE_MUTE_SECONDS = 4 * 3_600;
/** Chat is open while the broadcast can still be watched live. */
const OPEN: LiveSession['status'][] = ['scheduled', 'waiting', 'live'];

type Viewer = { id: string; role: string; name: string };

/** «أحمد محمد علي» → «أحمد م.» — enough to talk to, not a full name on a screen. */
export function shortName(full: string, fallback: string = liveCopy.chat.anonymous): string {
  const parts = full.trim().split(/\s+/u).filter(Boolean);
  if (parts.length === 0) return fallback;
  return parts.length === 1 ? parts[0]! : `${parts[0]} ${parts[1]!.charAt(0)}.`;
}

/**
 * «شات البث» — the platform's own chat under a broadcast, and its bridge to
 * the YouTube live chat.
 *
 * Every message is OUR row first (`live_chat_messages`), fanned out over
 * Redis to every open stream, and only then — when the teacher's switches
 * say so and today's quota allows — copied to YouTube. YouTube's chat comes
 * in the other way, polled ONLY while the broadcast is live AND someone has
 * its chat open, never faster than `CHAT_POLL_FLOOR_MS`.
 *
 * Things YouTube's API cannot do, so the platform does them on its own side:
 * pinning a message, and switching the YouTube chat off (there is no field
 * for either). Muting a YouTube viewer is a temporary `liveChatBans` ban —
 * 200 units, so only on the teacher's explicit press.
 */
@Injectable()
export class LiveChatService {
  private readonly logger = new Logger(LiveChatService.name);
  private readonly quota: LiveQuota;

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly live: LiveService,
    private readonly connection: YoutubeConnectionService,
    private readonly google: YoutubeApiClient,
    private readonly realtime: LiveChatRealtime,
    @Inject(REDIS) private readonly redis: Redis,
  ) {
    this.quota = new LiveQuota(redis);
  }

  /* ── Reading ─────────────────────────────────────────────────────── */

  /**
   * The broadcast, with the watch check done — ONCE per request. A stream
   * calls this before it opens (so a refusal is a 403 the page can read) and
   * hands the row to `hello`, which then loads the messages once.
   */
  async rowFor(viewer: Viewer | null, liveId: string): Promise<LiveSession> {
    const row = await this.live.findForChat(liveId);
    if (viewer) await this.live.assertCanWatch(viewer, row);
    return row;
  }

  async historyFor(viewer: Viewer, liveId: string): Promise<LiveChatHistory> {
    return this.historyOf(viewer, await this.rowFor(viewer, liveId));
  }

  private async historyOf(viewer: Viewer, row: LiveSession): Promise<LiveChatHistory> {
    const messages = await this.recent(row.id);
    return {
      enabled: row.chatEnabled,
      muted: row.mutedUserIds.includes(viewer.id),
      messages: messages.map((message) => toStudent(this.toAdmin(message, row), viewer.id)),
    };
  }

  async adminHistory(liveId: string): Promise<LiveChatAdminHistory> {
    const row = await this.live.findForChat(liveId);
    const messages = await this.recent(liveId);
    return {
      enabled: row.chatEnabled,
      messages: messages.map((message) => this.toAdmin(message, row)),
      mutedUserIds: row.mutedUserIds,
      quota: { spentToday: await this.quota.spent(), dailyCap: this.quota.dailyCap },
    };
  }

  /**
   * The stream's first frame, from a row `rowFor` already checked: the last
   * messages read once, AFTER the stream subscribed (nothing posted in
   * between is lost), plus the mark that someone is watching.
   */
  async hello(viewer: Viewer | null, row: LiveSession): Promise<LiveChatFrame<LiveChatMessage | LiveChatAdminMessage>> {
    await this.realtime.markWatching(row.id);
    if (viewer === null) {
      const messages = await this.recent(row.id);
      return { type: 'hello', enabled: row.chatEnabled, muted: false, messages: messages.map((message) => this.toAdmin(message, row)) };
    }
    const history = await this.historyOf(viewer, row);
    return { type: 'hello', enabled: history.enabled, muted: history.muted, messages: history.messages };
  }

  /* ── Writing ─────────────────────────────────────────────────────── */

  async postAsStudent(viewer: Viewer, liveId: string, body: string): Promise<LiveChatMessage> {
    const row = await this.live.findForChat(liveId);
    await this.live.assertCanWatch(viewer, row);
    if (!OPEN.includes(row.status)) throw new ForbiddenException({ message: 'the chat is closed', code: 'live_chat_closed' });
    if (!row.chatEnabled) throw new ForbiddenException({ message: 'the chat is off', code: 'live_chat_off' });
    if (row.mutedUserIds.includes(viewer.id)) throw new ForbiddenException({ message: 'muted', code: 'live_chat_muted' });

    if (row.chatSubscribersOnly && !(await this.hasLiveSubscription(viewer.id))) {
      throw new ForbiddenException({ message: 'subscribers only', code: 'live_chat_subscribers_only' });
    }

    // One message per student per few seconds — a held-down Enter is not a
    // conversation. «وضع البطء» stretches the same window.
    const cooldown = Math.max(STUDENT_COOLDOWN_S, row.chatSlowSeconds);
    const fresh = await this.redis
      .set(`live:chat:cd:${liveId}:${viewer.id}`, '1', 'EX', cooldown, 'NX')
      .catch(() => 'OK');
    if (fresh !== 'OK') {
      throw new HttpException(
        { statusCode: 429, message: 'slow down', code: 'live_chat_slow', seconds: row.chatSlowSeconds > STUDENT_COOLDOWN_S ? row.chatSlowSeconds : null },
        429,
      );
    }
    // A busy room is not this student's fault: their own 4 s wait is handed back.
    await this.assertRoomFits(liveId).catch(async (error: unknown) => {
      await this.redis.del(`live:chat:cd:${liveId}:${viewer.id}`).catch(() => undefined);
      throw error;
    });

    const message = await this.prisma.liveChatMessage.create({
      data: { liveId, source: 'student', userId: viewer.id, authorName: shortName(viewer.name), body: body.trim() },
    });
    const admin = this.toAdmin(message, row);
    await this.realtime.publish(liveId, { type: 'message', message: admin });

    if (row.studentsToYoutube) void this.toYoutube(row, message, youtubeTextOf(message));
    return toStudent(admin, viewer.id);
  }

  /**
   * «الكتابة للمشتركين بس» — any live PAID grant on the platform (a course,
   * term, month or subject subscription). The free platform-wide grant does
   * not count: that is exactly the account the switch is for.
   */
  private async hasLiveSubscription(userId: string): Promise<boolean> {
    const now = new Date();
    const grant = await this.prisma.accessGrant.findFirst({
      where: {
        userId,
        revokedAt: null,
        scope: { notIn: ['platform', 'unassigned'] },
        validFrom: { lte: now },
        OR: [{ validUntil: null }, { validUntil: { gt: now } }],
      },
      select: { id: true },
    });
    return grant !== null;
  }

  /**
   * `toYoutube` from the request wins — ticked or unticked; the broadcast's
   * «ردودي تتبعت ليوتيوب» setting is only the default when it is left out.
   */
  async postAsTeacher(liveId: string, userId: string, body: string, toYoutube?: boolean): Promise<LiveChatAdminMessage> {
    const row = await this.live.findForChat(liveId);
    if (row.status === 'deleted') throw new BadRequestException('this broadcast was deleted');
    const message = await this.prisma.liveChatMessage.create({
      data: { liveId, source: 'teacher', userId, authorName: liveCopy.chat.teacher, body: body.trim() },
    });
    let admin = this.toAdmin(message, row);
    await this.realtime.publish(liveId, { type: 'message', message: admin });

    if (toYoutube ?? row.teacherToYoutube) {
      const sent = await this.toYoutube(row, message, youtubeTextOf(message));
      if (sent) admin = { ...admin, sentToYoutube: true };
    }
    return admin;
  }

  /** Pin one message; pinning another unpins the first. Platform only — YouTube has no pin API. */
  async pin(liveId: string, messageId: string, pinned: boolean): Promise<void> {
    const message = await this.message(liveId, messageId);
    if (pinned) {
      const previous = await this.prisma.liveChatMessage.findMany({ where: { liveId, pinned: true, id: { not: message.id } }, select: { id: true } });
      await this.prisma.liveChatMessage.updateMany({ where: { liveId, pinned: true }, data: { pinned: false } });
      for (const old of previous) await this.realtime.publish(liveId, { type: 'pin', id: old.id, pinned: false });
    }
    await this.prisma.liveChatMessage.update({ where: { id: message.id }, data: { pinned } });
    await this.realtime.publish(liveId, { type: 'pin', id: message.id, pinned });
    await this.moderationAudit(liveId, { action: pinned ? 'pin' : 'unpin', messageId });
  }

  /** Off the platform chat — and off YouTube's too when it came from there or was copied there (20 units). */
  async remove(liveId: string, messageId: string): Promise<void> {
    const message = await this.message(liveId, messageId);
    await this.prisma.liveChatMessage.update({ where: { id: message.id }, data: { deletedAt: new Date(), pinned: false } });
    await this.realtime.publish(liveId, { type: 'delete', id: message.id });

    if (message.youtubeMessageId && (await this.quota.reserve(UNITS.chatDelete))) {
      try {
        await this.connection.withAccess((token) => this.google.deleteChatMessage(token, message.youtubeMessageId!));
      } catch (error) {
        if (!(error instanceof YoutubeApiError && error.status === 404)) {
          this.logger.warn(`youtube chat delete failed: ${error instanceof Error ? error.message : 'unknown'}`);
        }
      }
    }
    await this.moderationAudit(liveId, { action: 'delete', messageId });
  }

  /**
   * Mute whoever wrote this message, for this broadcast.
   *
   * A student: on the platform, free — appended in ONE statement
   * (`array_append`), so two mutes at once cannot overwrite each other.
   *
   * A YouTube viewer: a temporary YouTube chat ban (`YOUTUBE_MUTE_SECONDS`),
   * 200 units, reserved first and refused past today's cap. The channel is
   * recorded on the broadcast, so the button shows «مكتوم» and a second press
   * is refused instead of paid again. The ban lifts by itself on YouTube.
   */
  async muteAuthor(liveId: string, messageId: string): Promise<void> {
    const row = await this.live.findForChat(liveId);
    const message = await this.message(liveId, messageId);
    if (message.source === 'student' && message.userId) {
      await this.prisma.$executeRaw`
        UPDATE app.live_sessions SET muted_user_ids = array_append(coalesce(muted_user_ids, '{}'), ${message.userId})
        WHERE id = ${liveId}::uuid AND NOT (${message.userId} = ANY(coalesce(muted_user_ids, '{}')))`;
      await this.realtime.publish(liveId, { type: 'muted', userId: message.userId, muted: true });
    } else if (message.source === 'youtube' && message.youtubeAuthorChannel && row.liveChatId) {
      const channel = message.youtubeAuthorChannel;
      if (row.youtubeBannedChannels.includes(channel)) {
        throw new HttpException({ statusCode: 409, message: 'already muted on YouTube', code: 'live_chat_already_muted' }, 409);
      }
      if (!(await this.quota.reserve(UNITS.chatBan))) {
        throw new HttpException({ statusCode: 429, message: 'daily live quota reached', code: 'live_quota' }, 429);
      }
      await this.live.callYoutube((token) => this.google.banFromChat(token, row.liveChatId!, channel, YOUTUBE_MUTE_SECONDS));
      await this.prisma.$executeRaw`
        UPDATE app.live_sessions SET youtube_banned_channels = array_append(coalesce(youtube_banned_channels, '{}'), ${channel})
        WHERE id = ${liveId}::uuid AND NOT (${channel} = ANY(coalesce(youtube_banned_channels, '{}')))`;
    } else {
      throw new BadRequestException('this message has no author to mute');
    }
    await this.moderationAudit(liveId, { action: 'mute', messageId, source: message.source });
  }

  /** One student back — `array_remove` in one statement, safe beside other mutes. */
  async unmute(liveId: string, userId: string): Promise<void> {
    await this.live.findForChat(liveId);
    await this.prisma.$executeRaw`
      UPDATE app.live_sessions SET muted_user_ids = array_remove(coalesce(muted_user_ids, '{}'), ${userId}) WHERE id = ${liveId}::uuid`;
    // The student's own stream re-opens the box at once — no reconnect needed.
    await this.realtime.publish(liveId, { type: 'muted', userId, muted: false });
    await this.moderationAudit(liveId, { action: 'unmute', userId });
  }

  /**
   * «إلغاء كتم الكل» — every student muted on this broadcast, in one call.
   * YouTube bans are not lifted here (that is 200 units each); they end by
   * themselves after `YOUTUBE_MUTE_SECONDS`.
   */
  async unmuteAll(liveId: string): Promise<{ unmuted: number }> {
    const row = await this.live.findForChat(liveId);
    await this.prisma.$executeRaw`UPDATE app.live_sessions SET muted_user_ids = '{}' WHERE id = ${liveId}::uuid`;
    for (const userId of row.mutedUserIds) await this.realtime.publish(liveId, { type: 'muted', userId, muted: false });
    await this.moderationAudit(liveId, { action: 'unmute-all', count: row.mutedUserIds.length });
    return { unmuted: row.mutedUserIds.length };
  }

  /** «مسح الشات» — every message of this broadcast, for good. */
  async clear(liveId: string): Promise<{ deleted: number }> {
    await this.live.findForChat(liveId);
    const { count } = await this.prisma.liveChatMessage.deleteMany({ where: { liveId } });
    await this.realtime.publish(liveId, { type: 'clear' });
    await this.audit.record({ action: 'live:chat-clear', resourceType: LIVE_RESOURCE, resourceId: liveId, outcome: 'success', metadata: { deleted: count } });
    return { deleted: count };
  }

  /** «تصدير» — every message, deleted ones marked, as CSV (UTF-8 with BOM, so Excel reads Arabic). */
  async exportCsv(liveId: string): Promise<string> {
    await this.live.findForChat(liveId);
    const rows = await this.prisma.liveChatMessage.findMany({ where: { liveId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
    // Students write these cells and the teacher opens the file in Excel: a
    // leading = + - @ (or tab/CR) would run as a formula, so it is quoted out.
    const cell = (value: string) => {
      const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const lines = [
      ['time', 'source', 'name', 'message', 'deleted'].join(','),
      ...rows.map((row) =>
        [row.createdAt.toISOString(), row.source, cell(row.authorName), cell(row.body), row.deletedAt ? 'yes' : ''].join(','),
      ),
    ];
    return `\uFEFF${lines.join('\n')}\n`;
  }

  /* ── The YouTube bridge ──────────────────────────────────────────── */

  /**
   * One pass of the poller (`LiveChatBridge`, every few seconds). A broadcast
   * is polled only when ALL hold: on air, «شات يوتيوب» on, the chat on, its
   * chat id known, someone has the chat open now, its next-poll time has
   * come, and 5 units still fit today. Answers how many polls it made.
   */
  async pollDue(now = new Date()): Promise<number> {
    const rows = await this.prisma.liveSession.findMany({
      where: {
        status: 'live',
        youtubeChatIn: true,
        chatEnabled: true,
        liveChatId: { not: null },
        OR: [{ chatNextPollAt: null }, { chatNextPollAt: { lte: now } }],
      },
      // The longest-waiting first, so ten at a time can never starve one.
      orderBy: [{ chatNextPollAt: { sort: 'asc', nulls: 'first' } }, { id: 'asc' }],
      take: 10,
    });
    let polled = 0;
    for (const row of rows) {
      if (!(await this.realtime.isWatched(row.id))) {
        // Nobody has it open: look again after the floor, behind the others.
        await this.prisma.liveSession.update({ where: { id: row.id }, data: { chatNextPollAt: new Date(now.getTime() + CHAT_POLL_FLOOR_MS) } });
        continue;
      }
      if (!(await this.quota.reserve(UNITS.chatList))) break;
      try {
        await this.pollOne(row, now);
        polled += 1;
      } catch (error) {
        this.logger.warn(`youtube chat poll for ${row.id}: ${error instanceof Error ? error.message : 'unknown'}`);
        // A chat YouTube has closed is never asked again; the project's own
        // quota gone = an hour; anything else = a minute, never a hammer.
        const reason = error instanceof YoutubeApiError ? error.reason : null;
        const backOff = reason && CHAT_OVER.has(reason) ? CHAT_OVER_MS : error instanceof YoutubeApiError && error.quotaExceeded ? 3_600_000 : 60_000;
        await this.prisma.liveSession.update({ where: { id: row.id }, data: { chatNextPollAt: new Date(now.getTime() + backOff) } });
      }
    }
    return polled;
  }

  private async pollOne(row: LiveSession, now: Date): Promise<void> {
    // The 5 units were reserved by `pollDue` before this call.
    const page = await this.connection.withAccess((token) => this.google.chatMessages(token, row.liveChatId!, row.chatPageToken));

    const incoming = (page.items ?? []).filter(
      (item) => item.snippet?.type === 'textMessageEvent' && (item.snippet.textMessageDetails?.messageText ?? item.snippet.displayMessage),
    );
    if (incoming.length > 0) {
      // Ours copied there come back here too: the unique YouTube id drops them.
      const known = new Set(
        (
          await this.prisma.liveChatMessage.findMany({
            where: { youtubeMessageId: { in: incoming.map((item) => item.id) } },
            select: { youtubeMessageId: true },
          })
        ).map((item) => item.youtubeMessageId),
      );
      // Ours that YouTube echoes back before `toYoutube` stored its id: the
      // channel owner's line with the same text, still unlinked, a few
      // minutes old at most. Linked here instead of shown as «من برّه».
      const unlinked = incoming.some((item) => item.authorDetails?.isChatOwner && !known.has(item.id))
        ? await this.prisma.liveChatMessage.findMany({
            where: { liveId: row.id, youtubeMessageId: null, source: { in: ['teacher', 'student'] }, createdAt: { gte: new Date(now.getTime() - ECHO_WINDOW_MS) } },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          })
        : [];
      for (const item of incoming) {
        if (known.has(item.id)) continue;
        if (item.authorDetails?.isChatOwner) {
          const said = item.snippet?.textMessageDetails?.messageText ?? item.snippet?.displayMessage ?? '';
          const index = unlinked.findIndex((ours) => youtubeTextOf(ours) === said);
          if (index >= 0) {
            const [ours] = unlinked.splice(index, 1);
            await this.linkYoutubeId(ours!.id, item.id);
            continue;
          }
        }
        const text = (item.snippet?.textMessageDetails?.messageText ?? item.snippet?.displayMessage ?? '').slice(0, 300);
        const created = await this.prisma.liveChatMessage
          .create({
            data: {
              liveId: row.id,
              source: 'youtube',
              userId: null,
              authorName: shortName(item.authorDetails?.displayName ?? '', liveCopy.chat.youtubeViewer),
              body: text,
              youtubeMessageId: item.id,
              youtubeAuthorChannel: item.authorDetails?.channelId ?? null,
              createdAt: item.snippet?.publishedAt ? new Date(item.snippet.publishedAt) : now,
            },
          })
          .catch(() => null); // a race with another process on the unique id
        if (created) await this.realtime.publish(row.id, { type: 'message', message: this.toAdmin(created, row) });
      }
    }

    // `offlineAt` = YouTube closed this chat (the broadcast ended): stop asking.
    const wait = page.offlineAt ? CHAT_OVER_MS : Math.max(page.pollingIntervalMillis ?? 0, CHAT_POLL_FLOOR_MS);
    await this.prisma.liveSession.update({
      where: { id: row.id },
      data: { chatPageToken: page.nextPageToken ?? row.chatPageToken, chatNextPollAt: new Date(now.getTime() + wait) },
    });
  }

  /**
   * Slow mode for the WHOLE broadcast: at most `ROOM_PER_SECOND` student
   * messages a second, whoever sends them. 2,000 students each inside their
   * own cooldown are still 500 messages a second, and every one is a row plus
   * a fan-out to every open stream on the VPS the stacks share. The
   * teacher is never held by it. A Redis that cannot count lets the message
   * through — the same Redis carries the fan-out, so nothing spreads anyway.
   */
  private async assertRoomFits(liveId: string): Promise<void> {
    const key = `live:chat:room:${liveId}:${Math.floor(Date.now() / 1000)}`;
    const count = await this.redis
      .multi()
      .incr(key)
      .expire(key, 3)
      .exec()
      .then((replies) => Number(replies?.[0]?.[1] ?? 0))
      .catch(() => 0);
    if (count > ROOM_PER_SECOND) {
      throw new HttpException({ statusCode: 429, message: 'the chat is busy', code: 'live_chat_busy' }, 429);
    }
  }

  /** Copy one of our messages to the YouTube chat, if it is live and 20 units fit. */
  private async toYoutube(row: LiveSession, message: ChatRow, text: string): Promise<boolean> {
    if (row.status !== 'live' || !row.liveChatId) return false;
    if (!(await this.quota.reserve(UNITS.chatInsert))) return false;
    try {
      const posted = await this.connection.withAccess((token) => this.google.insertChatMessage(token, row.liveChatId!, text.slice(0, YOUTUBE_CHAT_MAX)));
      if (posted?.id) await this.linkYoutubeId(message.id, posted.id);
      return true;
    } catch (error) {
      this.logger.warn(`youtube chat insert failed: ${error instanceof Error ? error.message : 'unknown'}`);
      return false;
    }
  }

  /* ── Internals ───────────────────────────────────────────────────── */

  private async recent(liveId: string): Promise<ChatRow[]> {
    const rows = await this.prisma.liveChatMessage.findMany({
      where: { liveId, deletedAt: null },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: HISTORY,
    });
    return rows.reverse();
  }

  private async message(liveId: string, messageId: string): Promise<ChatRow> {
    const message = await this.prisma.liveChatMessage.findUnique({ where: { id: messageId } });
    if (!message || message.liveId !== liveId || message.deletedAt) throw new NotFoundException();
    return message;
  }

  private toAdmin(message: ChatRow, row: Pick<LiveSession, 'mutedUserIds' | 'youtubeBannedChannels'>): LiveChatAdminMessage {
    return {
      id: message.id,
      source: message.source as LiveChatAdminMessage['source'],
      authorName: message.authorName,
      body: message.body,
      pinned: message.pinned,
      createdAt: message.createdAt.toISOString(),
      mine: false,
      userId: message.userId,
      muted:
        message.userId !== null
          ? row.mutedUserIds.includes(message.userId)
          : message.source === 'youtube' && message.youtubeAuthorChannel !== null && row.youtubeBannedChannels.includes(message.youtubeAuthorChannel),
      sentToYoutube: message.source !== 'youtube' && message.youtubeMessageId !== null,
    };
  }

  /**
   * Store YouTube's id on our message. A unique clash means the poller linked
   * the echo first — the same outcome, so it is a success, not a failure.
   */
  private async linkYoutubeId(messageId: string, youtubeMessageId: string): Promise<void> {
    await this.prisma.liveChatMessage.update({ where: { id: messageId }, data: { youtubeMessageId } }).catch((error: unknown) => {
      if ((error as { code?: string } | null)?.code !== 'P2002') throw error;
    });
  }

  private async moderationAudit(liveId: string, metadata: Record<string, unknown>): Promise<void> {
    await this.audit.record({ action: 'live:chat-moderate', resourceType: LIVE_RESOURCE, resourceId: liveId, outcome: 'success', metadata });
  }
}

/** The admin shape → what a student may see: no account ids, `mine` for their own. */
export function toStudent(message: LiveChatAdminMessage, viewerId: string): LiveChatMessage {
  return {
    id: message.id,
    source: message.source,
    authorName: message.authorName,
    body: message.body,
    pinned: message.pinned,
    createdAt: message.createdAt,
    mine: message.userId !== null && message.userId === viewerId,
  };
}

/** YouTube's chat takes 200 characters. */
const YOUTUBE_CHAT_MAX = 200;

/** The exact text a message of ours is posted to YouTube as — and recognised by when it comes back. */
export function youtubeTextOf(message: Pick<ChatRow, 'source' | 'authorName' | 'body'>): string {
  const text = message.source === 'student' ? `${message.authorName}: ${message.body}` : message.body;
  return text.slice(0, YOUTUBE_CHAT_MAX);
}

/** One published frame (admin shape) → the frame a student's stream sends. */
export function frameForStudent(frame: LiveChatFrame<LiveChatAdminMessage>, viewerId: string): LiveChatFrame<LiveChatMessage> | null {
  if (frame.type === 'message') return { type: 'message', message: toStudent(frame.message, viewerId) };
  // Only the viewer's own mute, and never with an account id in it.
  if (frame.type === 'muted') return frame.userId === viewerId ? { type: 'muted', muted: frame.muted } : null;
  if (frame.type === 'hello') return { ...frame, messages: frame.messages.map((message) => toStudent(message, viewerId)) };
  return frame;
}
