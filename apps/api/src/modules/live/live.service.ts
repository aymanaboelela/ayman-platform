import type Redis from 'ioredis';
import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { MAX_YOUTUBE_THUMBNAIL_BYTES } from '@ayman/contracts/youtube/studio';
import { liveCopy } from '@ayman/contracts/copy/live';
import {
  LIVE_DEFAULT_CATEGORY,
  liveDeleteAt,
  type LiveAds,
  type LiveAdBreakInput,
  type LivePlaylists,
  type LiveSaveLessonInput,
  type LiveAdminState,
  type LiveAudience,
  type LivePrivacy,
  type LiveSettingsInput,
  type LiveCreateInput,
  type LiveMirrorState,
  type LiveNow,
  type LiveSessionAdmin,
  type LiveStatus,
  type LiveWatch,
} from '@ayman/contracts/live';
import { LessonCreateSchema } from '@ayman/contracts/content';
import { LessonVideoInputSchema, mirrorPlaylistUrl, mirrorPrefix } from '@ayman/contracts/video';
import { AuditService } from '../../audit/audit.service';
import { userHasPermission } from '../../auth/permissions';
import { isFeatureEnabled } from '../../common/entitlements';
import { loadEnv } from '../../config/env';
import type { LiveSession } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { REDIS } from '../../redis/redis.module';
import { LessonService } from '../content/lesson.service';
import { FileSignatureService } from '../media/file-signature.service';
import { NotificationsService } from '../notifications/notifications.service';
import { openToken, sealToken, tokenKey } from '../social-posts/token-cipher';
import { VideoMirrorService } from '../video-mirror/video-mirror.service';
import {
  YoutubeApiClient,
  YoutubeApiError,
  type RawBroadcast,
  type RawStream,
  type RawVideo,
  type BroadcastPatch,
} from '../youtube-studio/youtube-api.client';
import { YoutubeConnectionService, YoutubeNotConnectedException } from '../youtube-studio/youtube-connection.service';
import { LiveChatRealtime } from './live-chat-realtime';
import {
  audienceOf,
  audienceRule,
  ruleAdmits,
  ruleGrantWhere,
  type AudienceFacts,
  type AudienceRow,
} from './live-audience';
import { LiveQuota, UNITS } from './live-quota';

/** A thumbnail file as multer hands it over. */
export interface LiveUploadFile {
  buffer: Buffer;
  size: number;
}

const THUMBNAIL_MIME = new Set(['image/jpeg', 'image/png']);
/** YouTube refuses these once the broadcast is testing or live; `test` is ours, and decided at go-live. */
const LOCKED_ONCE_LIVE = ['latency', 'autoStart', 'enableDvr', 'test'] as const;

/** «الإعلانات» → `monetizationDetails`. `on` = monetized, ad breaks by the button only. */
export function monetizationFor(ads: LiveAds): NonNullable<BroadcastPatch['monetizationDetails']> {
  if (ads === 'off') return { adsMonetizationStatus: 'off' };
  if (ads === 'on') return { adsMonetizationStatus: 'on', cuepointSchedule: { enabled: false } };
  return { adsMonetizationStatus: 'on', cuepointSchedule: { enabled: true, ytOptimizedCuepointConfig: 'medium' } };
}

/** The channel's playlists change rarely; the picker opening is not worth a unit each time. */
const PLAYLISTS_KEY = 'live:playlists';
const PLAYLISTS_TTL_S = 600;

export const LIVE_RESOURCE = 'live_sessions';

/**
 * How stale a broadcast's YouTube state may be before someone asks again.
 *
 * Every look is 3 quota units (broadcasts + streams + videos, 1 each,
 * batched over every active broadcast), out of 10,000 a day shared with every
 * other YouTube feature on the stack — see `live-quota.ts`. The admin screen asks at most every 30 s
 * while it is open; the background sweep every 60 s, so students and the
 * audience notification do not depend on someone keeping the screen open.
 */
export const LIVE_POLL_ADMIN_MS = 30_000;
export const LIVE_POLL_SWEEP_MS = 60_000;

/** A scheduled broadcast is only polled once it is this close to its time. */
const SCHEDULED_POLL_WINDOW_MS = 15 * 60_000;
/** «لايف قرّب» — the banner mentions a scheduled one this far ahead. */
const BANNER_SOON_MS = 60 * 60_000;
/** A broadcast due within this margin is «waiting», not «scheduled». */
const STARTS_NOW_MARGIN_MS = 2 * 60_000;
/** Notification rows per INSERT, and announces in flight at once. */
const NOTIFY_CHUNK = 500;
const ANNOUNCE_CONCURRENCY = 20;

const ACTIVE: LiveStatus[] = ['scheduled', 'waiting', 'live'];

/**
 * «لايف دلوقتي» is asked by every open dashboard once a minute — exactly when
 * a broadcast is on air and the most students are online. Two short Redis
 * caches keep that off Postgres: the shared list of what is on or due
 * (busted the moment a status changes), and each student's filtered answer.
 * A banner that appears half a minute late is the whole cost.
 */
const NOW_ROWS_KEY = 'live:now:rows';
const NOW_ROWS_TTL_S = 30;
const NOW_USER_TTL_S = 30;
const nowUserKey = (userId: string) => `live:now:u:${userId}`;

interface NowRow {
  id: string;
  title: string;
  status: LiveStatus;
  courseIds: string[];
  audience: string;
  audienceMonthId: string | null;
  scheduledStartAt: string | null;
  startedAt: string | null;
}

/** YouTube's `lifeCycleStatus` → ours. `null` = nothing to change. */
export function statusFromLifecycle(lifecycle: string | undefined, scheduledStartAt: Date | null, now: Date): LiveStatus | null {
  switch (lifecycle) {
    case 'live':
    case 'liveStarting':
      return 'live';
    case 'complete':
    case 'revoked':
      return 'ended';
    case 'created':
    case 'ready':
    case 'testStarting':
    case 'testing':
      return scheduledStartAt && scheduledStartAt.getTime() > now.getTime() + STARTS_NOW_MARGIN_MS ? 'scheduled' : 'waiting';
    default:
      return null;
  }
}

/** What the admin's «نسخة التابلت» line says, from the mirror columns. */
export function mirrorState(row: Pick<LiveSession, 'status' | 'mirrorStatus'>): LiveMirrorState {
  if (row.status !== 'ended') return 'none';
  switch (row.mirrorStatus) {
    case 'pending':
      return 'waiting';
    case 'mirroring':
      return 'working';
    case 'ready':
      return 'ready';
    case 'failed':
      return 'failed';
    default:
      return 'none';
  }
}

interface Look {
  broadcast: RawBroadcast | undefined;
  stream: RawStream | undefined;
  video: RawVideo | undefined;
}

/**
 * «البث المباشر» — a YouTube Live broadcast on the stack's own connected
 * channel, controlled entirely from the platform.
 *
 * ## Nothing of the stream passes through here
 *
 * The teacher's encoder pushes RTMP straight to YouTube, which ingests,
 * transcodes and serves. This service creates the broadcast and its ingest
 * point, reads back how it is doing, decides who may watch, and removes the
 * recording when its time is up. The only heavy work anywhere in the feature
 * is the recording's copy to R2 — a remux, done by the existing mirror worker
 * one video at a time (see `VideoMirrorService`).
 *
 * ## Who may watch
 *
 * Chosen per broadcast (`audience`): every signed-in account, the course's
 * full/term subscribers, or one month's subscribers — `live-audience.ts`
 * holds the rule, and the watch page, the chat, the banner and the «on air»
 * notification all read it. Only LIVE grants count, so a lapsed subscriber
 * is turned away. Staff with `social:read` can always look.
 */
@Injectable()
export class LiveService {
  private readonly logger = new Logger(LiveService.name);
  private readonly keyBox = tokenKey(loadEnv(process.env).BETTER_AUTH_SECRET, 'youtube-stream-key:v1');

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly connection: YoutubeConnectionService,
    private readonly google: YoutubeApiClient,
    private readonly mirror: VideoMirrorService,
    @Inject(REDIS) private readonly redis: Redis,
    private readonly signature: FileSignatureService,
    private readonly chat: LiveChatRealtime,
    private readonly lessons: LessonService,
  ) {
    this.quota = new LiveQuota(redis);
  }

  private readonly quota: LiveQuota;

  /* ── Admin ─────────────────────────────────────────────────────────── */

  /**
   * `revealKey` — the caller holds `social:publish`. The stream key lets
   * anyone broadcast on the channel, so a `social:read` viewer of this screen
   * gets the broadcasts without it.
   */
  async state(revealKey: boolean): Promise<LiveAdminState> {
    const [channel, courses, sessions] = await Promise.all([
      this.channel(),
      this.prisma.course.findMany({
        where: { status: 'published' },
        select: {
          id: true,
          title: true,
          year: true,
          months: { select: { id: true, title: true, monthIndex: true }, orderBy: { monthIndex: 'asc' } },
          sections: { select: { id: true, title: true }, orderBy: [{ position: 'asc' }, { id: 'asc' }] },
        },
        orderBy: [{ year: 'asc' }, { title: 'asc' }],
        take: 300,
      }),
      this.prisma.liveSession.findMany({ orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 40 }),
    ]);

    let rows = sessions;
    if (channel) {
      // Opening the screen is when a teacher wants to know — but never more
      // often than the pace above, however many tabs are open.
      const refreshed = await this.refreshDue(sessions, LIVE_POLL_ADMIN_MS).catch(() => null);
      if (refreshed) rows = sessions.map((row) => refreshed.get(row.id) ?? row);
    }

    const defaultDescription = liveCopy.admin.descriptionTemplate(loadEnv(process.env).APP_URL);
    const lastWritten = sessions.find((row) => row.description.trim() !== '')?.description ?? null;
    return {
      channel,
      connectConfigured: this.connection.client() !== null,
      studioEnabled: isFeatureEnabled('youtubeStudio'),
      courses: courses.map((course) => ({
        id: course.id,
        title: course.title,
        year: course.year ?? null,
        months: course.months,
        sections: course.sections,
      })),
      sessions: await this.toAdmin(rows, revealKey),
      descriptionTemplate: lastWritten ?? defaultDescription,
      defaultDescription,
      mirrorEnabled: this.mirror.enabled,
    };
  }

  async one(id: string, revealKey: boolean): Promise<LiveSessionAdmin> {
    const row = await this.find(id);
    const fresh = (await this.refreshDue([row], LIVE_POLL_ADMIN_MS).catch(() => null))?.get(row.id) ?? row;
    const [admin] = await this.toAdmin([fresh], revealKey);
    return admin!;
  }

  async create(input: LiveCreateInput, userId: string): Promise<LiveSessionAdmin> {
    if (!(await this.channel())) throw new YoutubeNotConnectedException();

    const target = await this.audienceTarget(input.audience ?? 'subscribers', input.courseIds ?? [], input.audienceMonthId ?? null);
    const { courseIds } = target;

    const now = new Date();
    const scheduledStartAt = input.scheduledStartAt === null ? null : new Date(input.scheduledStartAt);
    if (scheduledStartAt && scheduledStartAt.getTime() < now.getTime() - 60_000) {
      throw new BadRequestException('the scheduled time is in the past');
    }

    const title = input.title.trim();
    const test = input.test ?? false;
    // A rehearsal is never public: YouTube would tell the channel's subscribers.
    const privacy = test ? 'unlisted' : (input.privacy ?? 'unlisted');
    const description = input.description ?? '';
    const created = await this.call(async (token) => {
      const broadcast = await this.google.insertBroadcast(token, {
        title,
        scheduledStartTime: (scheduledStartAt ?? now).toISOString(),
        description,
        privacy,
        madeForKids: input.madeForKids ?? false,
      });
      try {
        const stream = await this.google.insertStream(token, title);
        await this.google.bindBroadcast(token, broadcast.id, stream.id);
        return { broadcast, stream };
      } catch (error) {
        // A broadcast with no ingest point is a dead row on the channel.
        await this.google.deleteBroadcast(token, broadcast.id).catch(() => undefined);
        throw error;
      }
    });

    const ingest = created.stream.cdn?.ingestionInfo;
    if (!ingest?.ingestionAddress || !ingest.streamName) {
      await this.call((token) => this.google.deleteBroadcast(token, created.broadcast.id)).catch(() => undefined);
      throw new BadGatewayException('youtube gave no ingest address');
    }

    const row = await this.prisma.liveSession.create({
      data: {
        title,
        ...target,
        broadcastId: created.broadcast.id,
        streamId: created.stream.id,
        ingestUrl: ingest.ingestionAddress,
        backupIngestUrl: ingest.backupIngestionAddress ?? null,
        streamKeyCiphertext: sealToken(ingest.streamName, this.keyBox),
        status: statusFromLifecycle('ready', scheduledStartAt, now) ?? 'waiting',
        youtubeLifecycle: created.broadcast.status?.lifeCycleStatus ?? null,
        liveChatId: created.broadcast.snippet?.liveChatId ?? null,
        scheduledStartAt,
        deleteAfterHours: input.deleteAfterHours,
        createdBy: userId,
        checkedAt: now,
        description,
        privacy,
        categoryId: input.categoryId ?? LIVE_DEFAULT_CATEGORY,
        tags: input.tags ?? [],
        language: input.language ?? 'ar',
        madeForKids: input.madeForKids ?? false,
        test,
      },
    });

    if (!test) await this.bustNow();
    // YouTube files a new broadcast under the channel's default category and
    // no language; ours carry the form's (51 units — once per broadcast, best effort).
    const problems: string[] = [];
    await this.writeVideoSnippet(row.broadcastId, {
      title,
      categoryId: row.categoryId,
      tags: row.tags,
      language: row.language,
    }).catch((error) => problems.push(`category/tags: ${errorText(error)}`));
    let saved = row;
    if (input.playlistId) {
      const itemId = await this.call((token) => this.google.insertPlaylistItem(token, input.playlistId!, row.broadcastId))
        .then(async (id) => {
          await this.quota.spend(UNITS.playlistItem);
          return id;
        })
        .catch((error) => {
          problems.push(`playlist: ${errorText(error)}`);
          return null;
        });
      if (itemId) {
        saved = await this.prisma.liveSession.update({
          where: { id: row.id },
          data: { playlistId: input.playlistId, playlistItemId: itemId },
        });
      }
    }
    if (problems.length) {
      this.logger.warn(`live ${row.id}: ${problems.join('; ')}`);
      saved = await this.prisma.liveSession.update({ where: { id: row.id }, data: { lastError: problems.join('; ').slice(0, 300) } });
    }
    await this.audit.record({
      action: 'live:create',
      resourceType: LIVE_RESOURCE,
      resourceId: row.id,
      outcome: 'success',
      metadata: { broadcastId: row.broadcastId, audience: target.audience, audienceMonthId: target.audienceMonthId, courseIds, scheduledStartAt: scheduledStartAt?.toISOString() ?? null, deleteAfterHours: input.deleteAfterHours, privacy, test, madeForKids: row.madeForKids, playlistId: saved.playlistId },
    });

    // `create` is `social:publish` — the caller is the one about to push.
    const [admin] = await this.toAdmin([saved], true);
    return admin!;
  }

  /**
   * «ابدأ» / «اقفل البث».
   *
   * The encoder normally drives both (auto start and stop are on); these are
   * the teacher's hands on the wheel. Ending a broadcast that never aired
   * cancels it — there is no recording to keep, so it goes straight to
   * `deleted` and leaves nothing on the channel.
   */
  async transition(id: string, to: 'live' | 'ended'): Promise<LiveSessionAdmin> {
    const row = await this.find(id);
    if (row.status === 'deleted') throw new BadRequestException('this broadcast was deleted');

    if (to === 'live') {
      if (row.status === 'ended') throw new BadRequestException('this broadcast already ended');
      if (row.status !== 'live') {
        await this.call((token) => this.google.transitionBroadcast(token, row.broadcastId, 'live')).catch((error) => {
          // Already on air (auto start beat the button): the outcome wanted.
          if (error instanceof HttpException && this.reasonOf(error) === 'redundantTransition') return null;
          throw this.notReady(error);
        });
      }
    } else if (row.status === 'live') {
      await this.call((token) => this.google.transitionBroadcast(token, row.broadcastId, 'complete')).catch((error) => {
        if (error instanceof HttpException && this.reasonOf(error) === 'redundantTransition') return null;
        throw error;
      });
    } else if (row.status === 'scheduled' || row.status === 'waiting') {
      await this.removeArtifacts(row, 'cancel');
      await this.auditTransition(row, to);
      return this.one(id, true);
    }

    await this.auditTransition(row, to);
    // Ask YouTube now rather than at the next tick, so the button's result
    // is on screen when it is answered.
    const fresh = (await this.refreshDue([row], 0).catch(() => null))?.get(row.id) ?? row;
    const [admin] = await this.toAdmin([fresh], true);
    return admin!;
  }

  async remove(id: string): Promise<void> {
    const row = await this.find(id);
    if (row.status === 'live') throw new BadRequestException('end the broadcast before deleting it');
    await this.removeArtifacts(row, 'admin');
  }

  /* ── Phase 2: every setting YouTube lets a broadcast change ───────────── */

  /**
   * One «حفظ» from the settings panel. The broadcast fields go to YouTube in
   * ONE `liveBroadcasts.update` (1 unit); category/tags (and title or
   * description, which the video carries too) in a read-modify-write of the
   * video's snippet (51 units) only when one of those changed. The platform
   * fields (chat switches, the recording's fate) are ours alone.
   *
   * `embeddable` is never sent as anything but `true`, and `videos.update` is
   * never asked to write `status` — omitting `status.embeddable` there resets
   * it to false, which would break playback inside the platform.
   */
  async updateSettings(id: string, input: LiveSettingsInput): Promise<LiveSessionAdmin> {
    const row = await this.find(id);
    if (row.status === 'deleted') throw new BadRequestException('this broadcast was deleted');
    const changed = <K extends keyof LiveSettingsInput>(key: K, current: unknown): boolean =>
      input[key] !== undefined && JSON.stringify(input[key]) !== JSON.stringify(current);

    const preLive = row.status === 'scheduled' || row.status === 'waiting';
    const current = { latency: row.latency, autoStart: row.autoStart, enableDvr: row.enableDvr, test: row.test };
    for (const key of LOCKED_ONCE_LIVE) {
      if (!preLive && changed(key, current[key])) {
        throw new HttpException({ statusCode: 409, message: `${key} cannot change once live`, code: 'live_locked_setting' }, 409);
      }
    }

    // A rehearsal is never public — YouTube tells the channel's subscribers.
    const testAfter = input.test ?? row.test;
    const privacyAfter = input.privacy ?? row.privacy;
    if (testAfter && privacyAfter === 'public' && (changed('test', row.test) || changed('privacy', row.privacy))) {
      throw new HttpException({ statusCode: 409, message: 'a test broadcast is never public', code: 'live_test_public' }, 409);
    }

    // «خاص» hides the video from the embed AND from the mirror's download, so
    // students could watch it only from our R2 copy: allowed once that copy
    // is ready, and as «بعد ما يخلص» only on a stack that makes one.
    if (input.privacy === 'private' && changed('privacy', row.privacy)) {
      if (!this.mirror.enabled) throw this.privateRefused('live_private_no_mirror');
      if (row.status !== 'ended' || row.mirrorStatus !== 'ready') throw this.privateRefused('live_private_wait_copy');
    }
    if (input.privacyAfterEnd === 'private' && changed('privacyAfterEnd', row.privacyAfterEnd) && !this.mirror.enabled) {
      throw this.privateRefused('live_private_no_mirror');
    }

    // «مين يتفرّج» is ours alone, but checked BEFORE YouTube is touched: a
    // refused month must not leave a half-saved form behind.
    const audienceTouched = input.audience !== undefined || input.courseIds !== undefined || input.audienceMonthId !== undefined;
    const target = audienceTouched
      ? await this.audienceTarget(
          input.audience ?? audienceOf(row),
          input.courseIds ?? row.courseIds,
          input.audienceMonthId !== undefined ? input.audienceMonthId : row.audienceMonthId,
        )
      : null;

    const title = input.title?.trim() ?? row.title;
    const description = input.description ?? row.description;
    const scheduled =
      input.scheduledStartAt !== undefined
        ? input.scheduledStartAt === null
          ? null
          : new Date(input.scheduledStartAt)
        : row.scheduledStartAt;

    const snippetChanged = changed('title', row.title) || changed('description', row.description) || (preLive && changed('scheduledStartAt', row.scheduledStartAt?.toISOString() ?? null));
    const statusChanged = changed('privacy', row.privacy);
    const contentChanged =
      changed('enableDvr', row.enableDvr) || changed('autoStop', row.autoStop) || changed('latency', row.latency) || changed('autoStart', row.autoStart);

    if (snippetChanged || statusChanged || contentChanged) {
      await this.writeBroadcast(row, {
        ...(snippetChanged
          ? {
              // Only what moved: the rest of the snippet stays as YouTube has it.
              snippet: {
                ...(changed('title', row.title) ? { title } : {}),
                ...(changed('description', row.description) ? { description } : {}),
                ...(preLive && changed('scheduledStartAt', row.scheduledStartAt?.toISOString() ?? null)
                  ? { scheduledStartTime: (scheduled ?? new Date()).toISOString() }
                  : {}),
              },
            }
          : {}),
        ...(statusChanged ? { privacy: input.privacy! } : {}),
        ...(contentChanged
          ? {
              content: {
                ...(input.enableDvr !== undefined ? { enableDvr: input.enableDvr } : {}),
                ...(input.autoStop !== undefined ? { enableAutoStop: input.autoStop } : {}),
                ...(preLive && input.autoStart !== undefined ? { enableAutoStart: input.autoStart } : {}),
                ...(preLive && input.latency !== undefined ? { latencyPreference: input.latency } : {}),
              },
            }
          : {}),
      });
    }

    // Everything that has reached YouTube (the broadcast) and everything that
    // is ours alone is written NOW — before the second YouTube call, so a
    // refusal there can never leave YouTube changed and the row not.
    const deleteAfterHours = input.deleteAfterHours !== undefined ? input.deleteAfterHours : row.deleteAfterHours;
    let updated = await this.prisma.liveSession.update({
      where: { id: row.id },
      data: {
        title,
        description,
        scheduledStartAt: preLive ? scheduled : row.scheduledStartAt,
        ...(input.privacy !== undefined ? { privacy: input.privacy } : {}),
        ...(input.enableDvr !== undefined ? { enableDvr: input.enableDvr } : {}),
        ...(input.latency !== undefined ? { latency: input.latency } : {}),
        ...(input.autoStart !== undefined ? { autoStart: input.autoStart } : {}),
        ...(input.autoStop !== undefined ? { autoStop: input.autoStop } : {}),
        ...(input.privacyAfterEnd !== undefined ? { privacyAfterEnd: input.privacyAfterEnd } : {}),
        ...(input.chatEnabled !== undefined ? { chatEnabled: input.chatEnabled } : {}),
        ...(input.youtubeChatIn !== undefined ? { youtubeChatIn: input.youtubeChatIn } : {}),
        ...(input.teacherToYoutube !== undefined ? { teacherToYoutube: input.teacherToYoutube } : {}),
        ...(input.studentsToYoutube !== undefined ? { studentsToYoutube: input.studentsToYoutube } : {}),
        ...(preLive && input.test !== undefined ? { test: input.test } : {}),
        ...(input.chatSlowSeconds !== undefined ? { chatSlowSeconds: input.chatSlowSeconds } : {}),
        ...(input.chatSubscribersOnly !== undefined ? { chatSubscribersOnly: input.chatSubscribersOnly } : {}),
        ...(target ?? {}),
        deleteAfterHours,
        // A recording already over gets its deletion re-dated from its end.
        ...(row.status === 'ended' && row.endedAt ? { scheduledDeleteAt: liveDeleteAt(row.endedAt, deleteAfterHours) } : {}),
      },
    });

    if (input.chatEnabled !== undefined && input.chatEnabled !== row.chatEnabled) {
      await this.chat.publish(row.id, { type: 'enabled', enabled: input.chatEnabled });
    }
    const audienceMoved =
      target !== null &&
      (target.audience !== row.audience ||
        target.audienceMonthId !== row.audienceMonthId ||
        JSON.stringify(target.courseIds) !== JSON.stringify(row.courseIds));
    if (updated.status !== row.status || title !== row.title || audienceMoved || updated.test !== row.test) await this.bustNow();
    await this.audit.record({
      action: 'live:update',
      resourceType: LIVE_RESOURCE,
      resourceId: row.id,
      outcome: 'success',
      metadata: { broadcastId: row.broadcastId, fields: Object.keys(input) },
    });

    /*
     * The rest each make their own YouTube call, and any of them may be
     * refused on its own (a channel outside the Partner Program refuses ads;
     * a deleted playlist refuses the item). Each is tried, what succeeded is
     * stored, and ONE answer names what did not — never a half-told save.
     */
    const failed: { part: 'snippet' | 'playlist' | 'ads'; reason: string }[] = [];

    // Category, tags and language live only on the VIDEO's snippet (title and
    // description already went with the broadcast).
    const categoryChanged = changed('categoryId', row.categoryId);
    const tagsChanged = changed('tags', row.tags);
    const languageChanged = changed('language', row.language);
    if (categoryChanged || tagsChanged || languageChanged) {
      try {
        await this.writeVideoSnippet(row.broadcastId, {
          ...(categoryChanged ? { categoryId: input.categoryId! } : {}),
          ...(tagsChanged ? { tags: input.tags! } : {}),
          ...(languageChanged ? { language: input.language! } : {}),
        });
        updated = await this.prisma.liveSession.update({
          where: { id: row.id },
          data: {
            ...(categoryChanged ? { categoryId: input.categoryId! } : {}),
            ...(tagsChanged ? { tags: input.tags! } : {}),
            ...(languageChanged ? { language: input.language! } : {}),
          },
        });
      } catch (error) {
        failed.push({ part: 'snippet', reason: errorText(error) });
      }
    }

    if (changed('playlistId', row.playlistId)) {
      try {
        updated = await this.movePlaylist(updated, input.playlistId ?? null);
      } catch (error) {
        failed.push({ part: 'playlist', reason: errorText(error) });
      }
    }

    if (input.ads !== undefined && input.ads !== row.ads) {
      try {
        await this.writeBroadcast(row, { monetization: monetizationFor(input.ads) });
        updated = await this.prisma.liveSession.update({ where: { id: row.id }, data: { ads: input.ads } });
      } catch (error) {
        failed.push({ part: 'ads', reason: errorText(error) });
      }
    }

    if (failed.length) {
      throw new HttpException(
        {
          statusCode: 502,
          message: `saved, except ${failed.map((item) => item.part).join(', ')}: ${failed[0]!.reason}`,
          code: 'live_partial_save',
          parts: failed.map((item) => item.part),
          reason: failed[0]!.reason,
        },
        502,
      );
    }

    const [admin] = await this.toAdmin([updated], true);
    return admin!;
  }

  /** Out of the old playlist (if this screen put it there), into the new one. 50 units each. */
  private async movePlaylist(row: LiveSession, playlistId: string | null): Promise<LiveSession> {
    if (row.playlistItemId) {
      await this.call((token) => this.google.deletePlaylistItem(token, row.playlistItemId!)).catch((error) => {
        if (!(error instanceof HttpException && error.getStatus() === 404)) throw error;
      });
      await this.quota.spend(UNITS.playlistItem);
    }
    let itemId: string | null = null;
    if (playlistId) {
      itemId = await this.call((token) => this.google.insertPlaylistItem(token, playlistId, row.broadcastId));
      await this.quota.spend(UNITS.playlistItem);
    }
    return this.prisma.liveSession.update({ where: { id: row.id }, data: { playlistId, playlistItemId: itemId } });
  }

  /** «قائمة التشغيل» — the channel's playlists, cached for ten minutes (1 unit a look). */
  async playlists(fresh = false): Promise<LivePlaylists> {
    if (!fresh) {
      const cached = await this.cacheGet<LivePlaylists>(PLAYLISTS_KEY);
      if (cached) return cached;
    }
    if (!(await this.channel())) throw new YoutubeNotConnectedException();
    const raw = await this.call((token) => this.google.myPlaylists(token));
    await this.quota.spend(UNITS.playlistList);
    const answer: LivePlaylists = {
      items: raw.map((item) => ({ id: item.id, title: item.snippet?.title ?? item.id, privacy: item.status?.privacyStatus ?? null })),
    };
    await this.cacheSet(PLAYLISTS_KEY, answer, PLAYLISTS_TTL_S);
    return answer;
  }

  /**
   * «فاصل إعلاني» — `liveBroadcasts.cuepoint`, inserted now. YouTube decides
   * whether the channel may run ads at all, and says so when it may not.
   */
  async adBreak(id: string, input: LiveAdBreakInput): Promise<void> {
    const row = await this.find(id);
    if (row.status !== 'live') {
      throw new HttpException({ statusCode: 409, message: 'ad breaks only while on air', code: 'live_not_live' }, 409);
    }
    await this.call((token) => this.google.insertCuepoint(token, row.broadcastId, input.durationSecs));
    await this.quota.spend(UNITS.cuepoint);
    await this.audit.record({
      action: 'live:ad-break',
      resourceType: LIVE_RESOURCE,
      resourceId: row.id,
      outcome: 'success',
      metadata: { broadcastId: row.broadcastId, durationSecs: input.durationSecs },
    });
  }

  /**
   * «حفظ التسجيل كدرس» — a video lecture at the end of the unit, on the SAME
   * YouTube id. The R2 copy is keyed by that id, so a copy already made is
   * the lecture's at once (written `ready` here, no second remux); one still
   * pending is picked up by the mirror worker for the lecture as usual.
   *
   * The recording then belongs to a lecture: its deletion timer is cleared,
   * and `removeArtifacts` would keep the video and the copy anyway
   * (`usedByLessons`).
   */
  async saveAsLesson(id: string, input: LiveSaveLessonInput): Promise<LiveSessionAdmin> {
    const row = await this.find(id);
    if (row.status !== 'ended') {
      throw new HttpException({ statusCode: 409, message: 'the broadcast has not ended', code: 'live_lesson_not_ended' }, 409);
    }
    if (row.lessonId && (await this.prisma.lesson.count({ where: { id: row.lessonId } })) > 0) {
      throw new HttpException({ statusCode: 409, message: 'already saved as a lecture', code: 'live_lesson_exists' }, 409);
    }
    const section = await this.prisma.courseSection.findUnique({ where: { id: input.sectionId }, select: { id: true } });
    if (!section) throw new NotFoundException({ message: 'section not found', code: 'live_section_missing' });

    const durationSeconds =
      row.startedAt && row.endedAt ? Math.max(1, Math.round((row.endedAt.getTime() - row.startedAt.getTime()) / 1000)) : null;
    // Through the lesson screens' own schemas, so the defaults are theirs.
    const lesson = await this.lessons.create(
      input.sectionId,
      LessonCreateSchema.parse({
        title: input.title,
        kind: 'video',
        isPublished: input.publish,
        ...(durationSeconds ? { estimatedSeconds: Math.min(durationSeconds, 24 * 60 * 60) } : {}),
      }),
    );
    await this.lessons.setVideo(
      lesson.id,
      LessonVideoInputSchema.parse({
        provider: 'youtube',
        url: `https://youtu.be/${row.broadcastId}`,
        ...(durationSeconds ? { durationSeconds: Math.min(durationSeconds, 12 * 60 * 60) } : {}),
      }),
    );
    if (row.mirrorStatus === 'ready' && row.mirrorHeight) {
      // The copy exists under this id already — the lecture plays it now.
      await this.prisma.lessonVideo.update({
        where: { lessonId: lesson.id },
        data: {
          mirrorStatus: 'ready',
          mirrorHeight: row.mirrorHeight,
          mirrorBytes: row.mirrorBytes,
          mirrorError: null,
          mirrorAttempts: 0,
          mirrorAt: row.mirrorAt,
          mirrorProgress: 100,
          // `encrypted` stays at its default: a YouTube remux's playlists carry
          // no `#EXT-X-KEY`, so the key is never asked for either way.
        },
      });
    } else if (!this.mirror.enabled) {
      await this.prisma.lessonVideo.update({ where: { lessonId: lesson.id }, data: { mirrorStatus: 'disabled' } });
    }

    const updated = await this.prisma.liveSession.update({
      where: { id: row.id },
      data: { lessonId: lesson.id, deleteAfterHours: null, scheduledDeleteAt: null },
    });
    await this.audit.record({
      action: 'live:save-lesson',
      resourceType: LIVE_RESOURCE,
      resourceId: row.id,
      outcome: 'success',
      metadata: { broadcastId: row.broadcastId, lessonId: lesson.id, sectionId: input.sectionId, publish: input.publish },
    });
    const [admin] = await this.toAdmin([updated], true);
    return admin!;
  }

  /** `thumbnails.set` (50 units). JPEG/PNG ≤ 2 MB, checked by the bytes, not the name. */
  async setThumbnail(id: string, file: LiveUploadFile): Promise<LiveSessionAdmin> {
    const row = await this.find(id);
    if (row.status === 'deleted') throw new BadRequestException('this broadcast was deleted');
    if (file.size > MAX_YOUTUBE_THUMBNAIL_BYTES) throw new PayloadTooLargeException('thumbnail too large');
    const detected = await this.signature.detect(file.buffer);
    if (!detected || !THUMBNAIL_MIME.has(detected.mime)) {
      throw new BadRequestException('file contents are not an allowed image type');
    }
    await this.call((token) => this.google.setThumbnail(token, row.broadcastId, file.buffer, detected.mime));
    await this.quota.spend(UNITS.thumbnail);
    const updated = await this.prisma.liveSession.update({ where: { id: row.id }, data: { thumbnailSetAt: new Date() } });
    await this.audit.record({
      action: 'live:thumbnail',
      resourceType: LIVE_RESOURCE,
      resourceId: row.id,
      outcome: 'success',
      metadata: { broadcastId: row.broadcastId, mime: detected.mime, bytes: file.size },
    });
    const [admin] = await this.toAdmin([updated], true);
    return admin!;
  }

  /**
   * The one door — the watch page and the chat (history, stream, posting)
   * all come through here: staff, or the broadcast's chosen audience.
   */
  async assertCanWatch(user: { id: string; role: string }, row: AudienceRow): Promise<void> {
    // Per account, not per role: an assistant (role `owner`) whose
    // `social:read` is locked is just another viewer here.
    if (userHasPermission(user.id, user.role, 'social:read')) return;
    const [admitted] = await this.admits(user.id, [row]);
    if (!admitted) {
      throw new ForbiddenException({ message: 'this broadcast is for subscribers', code: 'live_not_allowed' });
    }
  }

  async findForChat(id: string): Promise<LiveSession> {
    return this.find(id);
  }

  /**
   * The video's snippet, read-modify-write: `videos.update` REPLACES the part,
   * so tags/description/languages left out would be wiped. Never `status`.
   */
  private async writeVideoSnippet(
    videoId: string,
    change: { title?: string; categoryId?: string; tags?: string[]; language?: string },
  ): Promise<void> {
    await this.call(async (token) => {
      const [video] = await this.google.videos(token, [videoId], 'snippet');
      const current = video?.snippet ?? {};
      const tags = change.tags ?? current.tags;
      await this.google.updateSnippet(token, videoId, {
        title: change.title ?? current.title ?? '',
        description: current.description ?? '',
        categoryId: change.categoryId ?? current.categoryId ?? LIVE_DEFAULT_CATEGORY,
        ...(tags !== undefined ? { tags } : {}),
        // The teacher's language is both: the title/description's, and what is spoken.
        ...(change.language
          ? { defaultLanguage: change.language, defaultAudioLanguage: change.language }
          : {
              ...(current.defaultLanguage ? { defaultLanguage: current.defaultLanguage } : {}),
              ...(current.defaultAudioLanguage ? { defaultAudioLanguage: current.defaultAudioLanguage } : {}),
            }),
      });
    });
    await this.quota.spend(UNITS.videoUpdate);
  }

  /* ── Students ──────────────────────────────────────────────────────── */

  /** «لايف دلوقتي» — reads the table only; the background sweep keeps it fresh. */
  async nowFor(userId: string): Promise<LiveNow> {
    const rows = await this.nowRows();
    // The common case — nothing on — costs one Redis read and nothing else.
    if (rows.length === 0) return { items: [] };

    const cached = await this.cacheGet<LiveNow>(nowUserKey(userId));
    if (cached) return cached;

    const admitted = await this.admits(userId, rows);
    const answer: LiveNow = {
      items: rows
        .filter((_, index) => admitted[index])
        .map((row) => ({
          id: row.id,
          title: row.title,
          status: row.status as 'scheduled' | 'waiting' | 'live',
          scheduledStartAt: row.scheduledStartAt,
          startedAt: row.startedAt,
        })),
    };
    await this.cacheSet(nowUserKey(userId), answer, NOW_USER_TTL_S);
    return answer;
  }

  /** What is on air or due within the hour — shared by every student, cached. */
  private async nowRows(): Promise<NowRow[]> {
    const cached = await this.cacheGet<NowRow[]>(NOW_ROWS_KEY);
    if (cached) return cached;
    const now = new Date();
    const rows = await this.prisma.liveSession.findMany({
      where: {
        // A rehearsal is never on the banner.
        test: false,
        OR: [
          { status: { in: ['live', 'waiting'] } },
          { status: 'scheduled', scheduledStartAt: { lte: new Date(now.getTime() + BANNER_SOON_MS) } },
        ],
      },
      orderBy: [{ startedAt: { sort: 'desc', nulls: 'last' } }, { scheduledStartAt: 'asc' }],
      take: 10,
    });
    const shaped = rows.map((row) => ({
      id: row.id,
      title: row.title,
      status: row.status,
      courseIds: row.courseIds,
      audience: row.audience,
      audienceMonthId: row.audienceMonthId,
      scheduledStartAt: row.scheduledStartAt?.toISOString() ?? null,
      startedAt: row.startedAt?.toISOString() ?? null,
    }));
    await this.cacheSet(NOW_ROWS_KEY, shaped, NOW_ROWS_TTL_S);
    return shaped;
  }

  /** A status changed: the shared list is stale now, not in thirty seconds. */
  private async bustNow(): Promise<void> {
    await this.redis.del(NOW_ROWS_KEY).catch(() => undefined);
  }

  /** Redis down is a slower banner, never a broken one. */
  private async cacheGet<T>(key: string): Promise<T | null> {
    try {
      const raw = await this.redis.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  private async cacheSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    await this.redis.set(key, JSON.stringify(value), 'EX', ttlSeconds).catch(() => undefined);
  }

  async watch(user: { id: string; role: string }, id: string): Promise<LiveWatch> {
    const row = await this.prisma.liveSession.findUnique({ where: { id } });
    if (!row) throw new NotFoundException();

    await this.assertCanWatch(user, row);

    const playable = row.status === 'live' || row.status === 'ended';
    const base = this.mirror.publicUrl;
    return {
      id: row.id,
      title: row.title,
      status: row.status,
      scheduledStartAt: row.scheduledStartAt?.toISOString() ?? null,
      startedAt: row.startedAt?.toISOString() ?? null,
      endedAt: row.endedAt?.toISOString() ?? null,
      scheduledDeleteAt: row.scheduledDeleteAt?.toISOString() ?? null,
      video: playable
        ? {
            provider: 'youtube',
            youtubeId: row.broadcastId,
            durationSeconds: 0,
            posterUrl: null,
            // Our copy once it exists — the ministry tablet blocks YouTube.
            mirror:
              row.status === 'ended' && row.mirrorStatus === 'ready' && row.mirrorHeight && base
                ? { hlsUrl: mirrorPlaylistUrl(base, row.broadcastId), maxHeight: row.mirrorHeight, trim: null }
                : null,
          }
        : null,
    };
  }

  /* ── The sweep's entry points ──────────────────────────────────────── */

  /** Broadcasts worth a look now: on air, waiting, or scheduled soon. */
  async dueForPoll(now = new Date()): Promise<LiveSession[]> {
    return this.prisma.liveSession.findMany({
      where: {
        OR: [
          { status: { in: ['live', 'waiting'] } },
          { status: 'scheduled', scheduledStartAt: { lte: new Date(now.getTime() + SCHEDULED_POLL_WINDOW_MS) } },
        ],
      },
      take: 20,
    });
  }

  /** Recordings whose «امسح بعد» has come. */
  async dueForDelete(now = new Date()): Promise<LiveSession[]> {
    return this.prisma.liveSession.findMany({
      where: { status: 'ended', scheduledDeleteAt: { lte: now } },
      take: 20,
    });
  }

  /**
   * Ask YouTube about every row older than `maxAgeMs`, in ONE batched call per
   * resource, and write back what changed. Answers with the updated rows.
   */
  async refreshDue(rows: readonly LiveSession[], maxAgeMs: number): Promise<Map<string, LiveSession>> {
    const now = new Date();
    const due = rows.filter(
      (row) => ACTIVE.includes(row.status) && (!row.checkedAt || now.getTime() - row.checkedAt.getTime() >= maxAgeMs),
    );
    const out = new Map<string, LiveSession>();
    if (due.length === 0) return out;

    await this.quota.spend(UNITS.statusLook);
    const looks = await this.call(async (token) => {
      const [broadcasts, streams, videos] = await Promise.all([
        this.google.broadcasts(token, due.map((row) => row.broadcastId)),
        this.google.streams(token, due.map((row) => row.streamId)),
        // Viewers only exist while on air.
        this.google.videos(token, due.filter((row) => row.status === 'live').map((row) => row.broadcastId), 'liveStreamingDetails'),
      ]);
      return new Map<string, Look>(
        due.map((row) => [
          row.id,
          {
            broadcast: broadcasts.find((item) => item.id === row.broadcastId),
            stream: streams.find((item) => item.id === row.streamId),
            video: videos.find((item) => item.id === row.broadcastId),
          },
        ]),
      );
    });

    for (const row of due) {
      try {
        out.set(row.id, await this.apply(row, looks.get(row.id)!, now));
      } catch (error) {
        this.logger.warn(`live ${row.id} could not be updated: ${error instanceof Error ? error.message : 'unknown'}`);
      }
    }
    return out;
  }

  /**
   * Take the recording off the channel and out of the bucket, and say so.
   * Idempotent: a video already gone (404) is the outcome wanted.
   */
  async removeArtifacts(row: LiveSession, by: 'admin' | 'schedule' | 'cancel' | 'youtube'): Promise<void> {
    /*
     * The recording may have been attached to a lecture since (the same id in
     * `lesson_videos`, or a material). Then the video and its R2 copy belong
     * to the lecture too: the broadcast leaves the live screens, the files
     * stay where a lesson still plays them.
     */
    const kept = await this.usedByLessons(row.broadcastId);

    if (by !== 'youtube' && kept) {
      await this.call((token) => this.google.deleteStream(token, row.streamId)).catch(() => undefined);
    } else if (by !== 'youtube') {
      await this.call(async (token) => {
        await this.google.deleteVideo(token, row.broadcastId).catch(async (error) => {
          if (!(error instanceof YoutubeApiError) || error.status !== 404) throw error;
          // A broadcast that never aired is not yet a «video».
          await this.google.deleteBroadcast(token, row.broadcastId).catch((inner) => {
            if (!(inner instanceof YoutubeApiError) || inner.status !== 404) throw inner;
          });
        });
        await this.google.deleteStream(token, row.streamId).catch(() => undefined);
      });
    }

    const storage = this.mirror.objectStorage;
    if (storage && !kept) await storage.deletePrefix(mirrorPrefix(row.broadcastId));

    /*
     * The chat goes with the recording: it is students' words and names, kept
     * only as long as the broadcast is. Even when the VIDEO stays for a
     * lecture, the conversation under the live does not travel with it. The
     * mute list is account ids, so it goes too.
     */
    const chat = await this.prisma.liveChatMessage.deleteMany({ where: { liveId: row.id } });
    await this.prisma.liveSession.update({
      where: { id: row.id },
      data: {
        status: 'deleted',
        deletedAt: new Date(),
        mirrorStatus: 'disabled',
        concurrentViewers: null,
        signal: null,
        mutedUserIds: [],
        youtubeBannedChannels: [],
        chatPageToken: null,
        chatNextPollAt: null,
      },
    });
    await this.chat.publish(row.id, { type: 'clear' }).catch(() => undefined);

    await this.audit.record({
      action: 'live:delete',
      resourceType: LIVE_RESOURCE,
      resourceId: row.id,
      outcome: 'success',
      metadata: { broadcastId: row.broadcastId, by, keptForLessons: kept, chatMessagesDeleted: chat.count },
    });
    await this.bustNow();
  }

  /** Is this YouTube id also a lecture's video or a lesson material's? */
  async usedByLessons(youtubeId: string): Promise<boolean> {
    const [lectures, materials] = await Promise.all([
      this.prisma.lessonVideo.count({ where: { provider: 'youtube', externalId: youtubeId } }),
      this.prisma.lessonResource.count({ where: { videoExternalId: youtubeId } }),
    ]);
    return lectures + materials > 0;
  }

  /* ── Internals ─────────────────────────────────────────────────────── */

  private async apply(row: LiveSession, look: Look, now: Date): Promise<LiveSession> {
    // Gone from YouTube (deleted in the studio): nothing left to play there.
    if (!look.broadcast) {
      await this.removeArtifacts(row, 'youtube');
      return { ...row, status: 'deleted', deletedAt: now };
    }

    const lifecycle = look.broadcast.status?.lifeCycleStatus;
    const next = statusFromLifecycle(lifecycle, row.scheduledStartAt, now) ?? row.status;
    const data: Partial<LiveSession> = {
      youtubeLifecycle: lifecycle ?? row.youtubeLifecycle,
      liveChatId: look.broadcast.snippet?.liveChatId ?? row.liveChatId,
      signal: look.stream?.status?.healthStatus?.status ?? null,
      checkedAt: now,
      status: next,
      concurrentViewers: next === 'live' ? toInt(look.video?.liveStreamingDetails?.concurrentViewers) : null,
    };

    let wentLive = false;
    if (next === 'live' && row.status !== 'live') {
      data.startedAt = row.startedAt ?? parseTime(look.broadcast.snippet?.actualStartTime) ?? now;
      // A rehearsal tells nobody — and leaves `notifiedAt` empty, honestly.
      wentLive = row.notifiedAt === null && !row.test;
      if (wentLive) data.notifiedAt = now;
    }

    if (next === 'ended' && row.status !== 'ended') {
      const endedAt = parseTime(look.broadcast.snippet?.actualEndTime) ?? now;
      data.endedAt = endedAt;
      data.startedAt = row.startedAt ?? parseTime(look.broadcast.snippet?.actualStartTime);
      data.scheduledDeleteAt = liveDeleteAt(endedAt, row.deleteAfterHours);
      data.concurrentViewers = null;
      data.signal = null;
      // The recording goes to the R2 copy — see `VideoMirrorService.step`.
      data.mirrorStatus = this.mirror.enabled ? 'pending' : 'disabled';
      // «بعد ما يخلص خليه…» — best effort. «خاص» waits for the R2 copy
      // (`applyDeferredPrivacy`): made private now, the mirror could not
      // download it and the embed would stop for every student.
      if (row.privacyAfterEnd && row.privacyAfterEnd !== row.privacy && row.privacyAfterEnd !== 'private') {
        const to = row.privacyAfterEnd;
        try {
          await this.writeBroadcast(row, { privacy: to });
          data.privacy = to;
        } catch (error) {
          data.lastError = `privacy after end: ${error instanceof Error ? error.message.slice(0, 160) : 'unknown'}`;
        }
      }
      data.mirrorAttempts = 0;
      data.mirrorError = null;
      // The ingest point has done its job; the key must not outlive it.
      void this.call((token) => this.google.deleteStream(token, row.streamId)).catch(() => undefined);
    }

    const updated = await this.prisma.liveSession.update({ where: { id: row.id }, data });
    if (updated.status !== row.status) await this.bustNow();
    if (wentLive) void this.notifyAudience(updated).catch((error) => this.logger.warn(`live notification failed: ${String(error)}`));
    return updated;
  }

  /**
   * «لايف دلوقتي» to the broadcast's audience, once — the same rule the
   * watch page applies (`live-audience.ts`), so nobody is invited to a
   * padlock: live grants only. `everyone` is every student account. No
   * WhatsApp — the feed and a push where the phone subscribed.
   */
  private async notifyAudience(row: LiveSession): Promise<void> {
    const now = new Date();
    const [rule] = (await this.rulesFor([row])) ?? [];
    if (!rule || rule.kind === 'nobody') return;

    const recipients =
      rule.kind === 'everyone'
        ? (await this.prisma.user.findMany({ where: { role: 'student' }, select: { id: true } })).map((user) => user.id)
        : (
            await this.prisma.accessGrant.findMany({
              where: ruleGrantWhere(rule, now),
              select: { userId: true },
              distinct: ['userId'],
            })
          ).map((grant) => grant.userId);
    if (recipients.length === 0) return;

    for (let at = 0; at < recipients.length; at += NOTIFY_CHUNK) {
      await this.prisma.notification.createMany({
        data: recipients.slice(at, at + NOTIFY_CHUNK).map((userId) => ({
          userId,
          kind: 'live_started' as const,
          payload: { liveId: row.id, title: row.title },
        })),
      });
    }

    // Bounded: thousands of feeds re-read at once would be a self-inflicted spike.
    for (let at = 0; at < recipients.length; at += ANNOUNCE_CONCURRENCY) {
      await this.notifications.announceAll(recipients.slice(at, at + ANNOUNCE_CONCURRENCY));
    }
  }

  /** The courses and months these broadcasts' audiences name — one read each. */
  private async rulesFor(rows: readonly AudienceRow[]) {
    const monthIds = [
      ...new Set(rows.filter((row) => audienceOf(row) === 'month' && row.audienceMonthId).map((row) => row.audienceMonthId!)),
    ];
    const months = monthIds.length
      ? await this.prisma.courseMonth.findMany({ where: { id: { in: monthIds } }, select: { id: true, courseId: true, termId: true } })
      : [];
    const courseIds = [
      ...new Set([
        ...rows.filter((row) => audienceOf(row) === 'subscribers').flatMap((row) => row.courseIds),
        ...months.map((month) => month.courseId),
      ]),
    ];
    const courses = courseIds.length
      ? await this.prisma.course.findMany({
          where: { id: { in: courseIds } },
          select: { id: true, subjectId: true, requiresGrant: true, status: true },
        })
      : [];
    const facts: AudienceFacts = {
      courses: new Map(courses.map((course) => [course.id, course])),
      months: new Map(months.map((month) => [month.id, month])),
    };
    return rows.map((row) => audienceRule(row, facts));
  }

  /** For each row, whether this account is in its audience. One grant read at most. */
  private async admits(userId: string, rows: readonly AudienceRow[]): Promise<boolean[]> {
    if (rows.every((row) => audienceOf(row) === 'everyone' && !row.test)) return rows.map(() => true);
    const rules = await this.rulesFor(rows);
    const now = new Date();
    const grants = rules.some((rule) => rule.kind === 'grants')
      ? await this.prisma.accessGrant.findMany({
          where: { userId, revokedAt: null, validFrom: { lte: now }, OR: [{ validUntil: null }, { validUntil: { gt: now } }] },
          select: { scope: true, courseId: true, subjectId: true, termId: true, monthId: true, validFrom: true, validUntil: true, revokedAt: true },
        })
      : [];
    return rules.map((rule) => ruleAdmits(rule, grants, now));
  }

  /**
   * The audience the teacher picked, made whole and checked: published
   * courses for `subscribers` (at least one), the month's own course for
   * `month`. Whatever is not the picked mode's is cleared, so a row never
   * carries a stale month that a later switch back would resurrect.
   */
  private async audienceTarget(
    audience: LiveAudience,
    courseIds: readonly string[],
    audienceMonthId: string | null,
  ): Promise<{ audience: LiveAudience; courseIds: string[]; audienceMonthId: string | null }> {
    if (audience === 'month') {
      const month = audienceMonthId
        ? await this.prisma.courseMonth.findUnique({ where: { id: audienceMonthId }, select: { id: true, courseId: true, course: { select: { status: true } } } })
        : null;
      if (!month || month.course.status !== 'published') {
        throw new BadRequestException({ message: 'the month is missing or not in a published course', code: 'live_month_missing' });
      }
      return { audience, courseIds: [month.courseId], audienceMonthId: month.id };
    }

    const unique = [...new Set(courseIds)];
    if (audience === 'subscribers' && unique.length === 0) {
      throw new BadRequestException({ message: 'pick at least one course', code: 'live_need_course' });
    }
    if (unique.length) {
      const found = await this.prisma.course.count({ where: { id: { in: unique }, status: 'published' } });
      if (found !== unique.length) throw new BadRequestException('one of the courses is not a published course');
    }
    return { audience, courseIds: unique, audienceMonthId: null };
  }

  private async toAdmin(rows: readonly LiveSession[], revealKey: boolean): Promise<LiveSessionAdmin[]> {
    const ids = [...new Set(rows.flatMap((row) => row.courseIds))];
    const courses = ids.length
      ? await this.prisma.course.findMany({ where: { id: { in: ids } }, select: { id: true, title: true } })
      : [];
    const titles = new Map(courses.map((course) => [course.id, course.title]));
    const monthIds = [...new Set(rows.map((row) => row.audienceMonthId).filter((id): id is string => Boolean(id)))];
    const months = monthIds.length
      ? await this.prisma.courseMonth.findMany({ where: { id: { in: monthIds } }, select: { id: true, title: true } })
      : [];
    const monthTitles = new Map(months.map((month) => [month.id, month.title]));
    const lessonIds = rows.map((row) => row.lessonId).filter((id): id is string => Boolean(id));
    const lessons = lessonIds.length
      ? await this.prisma.lesson.findMany({ where: { id: { in: lessonIds } }, select: { id: true, courseId: true } })
      : [];
    const lessonCourse = new Map(lessons.map((lesson) => [lesson.id, lesson.courseId]));

    return rows.map((row) => {
      const usable = row.status === 'scheduled' || row.status === 'waiting' || row.status === 'live';
      const key = usable && revealKey ? openToken(row.streamKeyCiphertext, this.keyBox) : null;
      return {
        id: row.id,
        title: row.title,
        courses: row.courseIds.map((id) => ({ id, title: titles.get(id) ?? '' })),
        audienceMonth:
          row.audienceMonthId && monthTitles.has(row.audienceMonthId)
            ? { id: row.audienceMonthId, title: monthTitles.get(row.audienceMonthId)! }
            : null,
        status: row.status,
        signal: row.signal,
        concurrentViewers: row.concurrentViewers,
        scheduledStartAt: row.scheduledStartAt?.toISOString() ?? null,
        startedAt: row.startedAt?.toISOString() ?? null,
        endedAt: row.endedAt?.toISOString() ?? null,
        deleteAfterHours: row.deleteAfterHours,
        scheduledDeleteAt: row.scheduledDeleteAt?.toISOString() ?? null,
        mirror: mirrorState(row),
        ingest: key ? { rtmpUrl: row.ingestUrl, backupRtmpUrl: row.backupIngestUrl, streamKey: key } : null,
        lastError: row.lastError,
        createdAt: row.createdAt.toISOString(),
        settings: {
          description: row.description,
          categoryId: row.categoryId,
          tags: row.tags,
          privacy: row.privacy as LivePrivacy,
          enableDvr: row.enableDvr,
          latency: row.latency as 'normal' | 'low' | 'ultraLow',
          autoStart: row.autoStart,
          autoStop: row.autoStop,
          privacyAfterEnd: (row.privacyAfterEnd as LivePrivacy | null) ?? null,
          chatEnabled: row.chatEnabled,
          youtubeChatIn: row.youtubeChatIn,
          teacherToYoutube: row.teacherToYoutube,
          studentsToYoutube: row.studentsToYoutube,
          thumbnailSetAt: row.thumbnailSetAt?.toISOString() ?? null,
          audience: audienceOf(row),
          audienceMonthId: row.audienceMonthId,
          madeForKids: row.madeForKids,
          language: row.language === 'en' ? 'en' : 'ar',
          playlistId: row.playlistId,
          test: row.test,
          ads: (row.ads as LiveAds | null) ?? null,
          chatSlowSeconds: row.chatSlowSeconds,
          chatSubscribersOnly: row.chatSubscribersOnly,
          // A lecture deleted since reads as never saved — the button comes back.
          lessonId: row.lessonId && lessonCourse.has(row.lessonId) ? row.lessonId : null,
          lessonCourseId: row.lessonId ? (lessonCourse.get(row.lessonId) ?? null) : null,
        },
        // The one place a YouTube address is shown — to staff, and only once
        // the teacher made the broadcast public on purpose.
        shareUrl: row.privacy === 'public' && row.status !== 'deleted' ? `https://youtu.be/${row.broadcastId}` : null,
      };
    });
  }

  private async channel(): Promise<{ id: string; title: string } | null> {
    const channel = await this.connection.channel();
    if (!channel) return null;
    const row = await this.prisma.youtubeConnection.findUnique({ where: { id: 1 }, select: { channelTitle: true } });
    return { id: channel.id, title: row?.channelTitle ?? '' };
  }

  private async find(id: string): Promise<LiveSession> {
    const row = await this.prisma.liveSession.findUnique({ where: { id } });
    if (!row) throw new NotFoundException();
    return row;
  }

  private async auditTransition(row: LiveSession, to: 'live' | 'ended'): Promise<void> {
    await this.audit.record({
      action: 'live:transition',
      resourceType: LIVE_RESOURCE,
      resourceId: row.id,
      outcome: 'success',
      metadata: { broadcastId: row.broadcastId, from: row.status, to },
    });
  }

  /** One Google call through the channel's grant, with YouTube's refusal made readable. */
  /**
   * «بعد ما يخلص خليه خاص», applied once the recording's R2 copy is ready —
   * from then on the platform plays the copy, so hiding the YouTube video
   * costs the students nothing. Run by `LiveSweeper` every minute.
   */
  async applyDeferredPrivacy(): Promise<number> {
    const due = await this.prisma.liveSession.findMany({
      where: { status: 'ended', privacyAfterEnd: 'private', privacy: { not: 'private' }, mirrorStatus: 'ready' },
      take: 10,
    });
    let applied = 0;
    for (const row of due) {
      try {
        await this.writeBroadcast(row, { privacy: 'private' });
        await this.prisma.liveSession.update({ where: { id: row.id }, data: { privacy: 'private' } });
        applied += 1;
      } catch (error) {
        this.logger.warn(`live ${row.id}: private after end failed: ${error instanceof Error ? error.message : 'unknown'}`);
      }
    }
    return applied;
  }

  /**
   * `liveBroadcasts.update` without wiping anything: read the broadcast
   * (1 unit), merge the change over what YouTube has — including edits made
   * in Studio — and send each touched part WHOLE (1 unit). Output-only fields
   * are dropped; `enableEmbed` is always true.
   */
  private async writeBroadcast(
    row: LiveSession,
    change: {
      snippet?: { title?: string; description?: string; scheduledStartTime?: string };
      privacy?: string;
      content?: Partial<Omit<NonNullable<BroadcastPatch['contentDetails']>, 'enableEmbed' | 'monitorStream'>>;
      monetization?: BroadcastPatch['monetizationDetails'];
    },
  ): Promise<void> {
    await this.call(async (token) => {
      const [current] = await this.google.broadcasts(token, [row.broadcastId]);
      if (!current) throw new HttpException({ statusCode: 404, message: 'the broadcast is gone from YouTube', code: 'youtube' }, 404);
      const patch: BroadcastPatch = { id: row.broadcastId };
      if (change.snippet) {
        const snippet = current.snippet ?? {};
        patch.snippet = {
          title: change.snippet.title ?? snippet.title ?? row.title,
          description: change.snippet.description ?? snippet.description ?? row.description,
          scheduledStartTime:
            change.snippet.scheduledStartTime ??
            snippet.scheduledStartTime ??
            (row.scheduledStartAt ?? row.startedAt ?? row.createdAt).toISOString(),
          ...(snippet.scheduledEndTime ? { scheduledEndTime: snippet.scheduledEndTime } : {}),
        };
      }
      if (change.privacy) patch.status = { privacyStatus: change.privacy };
      if (change.monetization) patch.monetizationDetails = change.monetization;
      if (change.content) {
        const { boundStreamId: _bound, boundStreamLastUpdateTimeMs: _at, monitorStream, enableEmbed: _embed, ...kept } = current.contentDetails ?? {};
        // The old boolean and the preference must agree; the new choice wins.
        if (change.content.latencyPreference !== undefined) delete kept.enableLowLatency;
        patch.contentDetails = {
          ...kept,
          ...change.content,
          monitorStream: {
            enableMonitorStream: monitorStream?.enableMonitorStream ?? false,
            ...(monitorStream?.broadcastStreamDelayMs !== undefined ? { broadcastStreamDelayMs: monitorStream.broadcastStreamDelayMs } : {}),
          },
          enableEmbed: true,
        };
      }
      await this.google.updateBroadcast(token, patch);
    });
    await this.quota.spend(UNITS.broadcastUpdate);
  }

  private privateRefused(code: 'live_private_no_mirror' | 'live_private_wait_copy'): HttpException {
    return new HttpException({ statusCode: 409, message: 'private would hide the recording from students', code }, 409);
  }

  /** A YouTube call with the same readable refusals as the screens get (`youtube_quota`, `live_not_enabled`, Google's sentence). */
  async callYoutube<T>(work: (token: string) => Promise<T>): Promise<T> {
    return this.call(work);
  }

  private async call<T>(work: (token: string) => Promise<T>): Promise<T> {
    try {
      return await this.connection.withAccess(work);
    } catch (error) {
      throw this.readable(error);
    }
  }

  private readable(error: unknown): Error {
    if (error instanceof HttpException) return error;
    if (error instanceof YoutubeApiError) {
      if (error.quotaExceeded) {
        return new HttpException({ statusCode: 429, message: error.message, code: 'youtube_quota' }, 429);
      }
      // Live not switched on for the channel — the first-time 24-hour step.
      if (error.reason === 'liveStreamingNotEnabled' || error.reason === 'insufficientLivePermissions') {
        return new HttpException({ statusCode: 403, message: error.message, code: 'live_not_enabled', reason: error.reason }, 403);
      }
      const status = error.status === 403 || error.status === 400 || error.status === 404 ? error.status : 502;
      return new HttpException({ statusCode: status, message: error.message, code: 'youtube', reason: error.reason }, status);
    }
    this.logger.warn(`youtube call failed: ${error instanceof Error ? error.message : 'unknown'}`);
    return new BadGatewayException('could not reach YouTube');
  }

  /** «ابدأ» before the encoder is pushing — YouTube refuses the transition. */
  private notReady(error: unknown): Error {
    if (error instanceof HttpException) {
      const reason = this.reasonOf(error);
      if (reason === 'invalidTransition' || reason === 'errorStreamInactive' || reason === 'streamInactive') {
        return new HttpException({ statusCode: 409, message: error.message, code: 'live_not_ready' }, 409);
      }
    }
    return error instanceof Error ? error : new BadGatewayException('could not reach YouTube');
  }

  private reasonOf(error: HttpException): string | null {
    const body = error.getResponse();
    return body && typeof body === 'object' && 'reason' in body ? String((body as { reason: unknown }).reason) : null;
  }
}

/** Google's own sentence from a refused call, for a partial-save answer. */
function errorText(error: unknown): string {
  if (error instanceof HttpException) {
    const body = error.getResponse();
    if (body && typeof body === 'object' && 'message' in body) return String((body as { message: unknown }).message).slice(0, 200);
    return error.message.slice(0, 200);
  }
  return error instanceof Error ? error.message.slice(0, 200) : 'unknown';
}

function toInt(value: string | undefined): number | null {
  if (value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? Math.trunc(number) : null;
}

function parseTime(value: string | undefined): Date | null {
  if (!value) return null;
  const time = new Date(value);
  return Number.isNaN(time.getTime()) ? null : time;
}
