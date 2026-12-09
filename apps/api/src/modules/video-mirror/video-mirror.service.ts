import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Inject, Injectable, Logger, Optional, type OnModuleDestroy } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import type { Prisma } from '../../generated/prisma/client';
import type Redis from 'ioredis';
import { MIRROR_MAX_ATTEMPTS, mirrorPrefix, uploadSourceKey } from '@ayman/contracts/video';
import { PrismaService } from '../../prisma/prisma.service';
import { REDIS } from '../../redis/redis.module';
import { loadEnv } from '../../config/env';
import { mirrorConfigFrom, type MirrorConfig } from './mirror-config';
import { MirrorStorage } from './mirror-storage';
import { DEFAULT_TOOLS, mirrorVideo, type MirrorTools } from './mirror-pipeline';
import {
  DEFAULT_TRANSCODE_TOOLS,
  transcodeUpload,
  type TranscodeTools,
} from './upload-pipeline';
import { videoKey, videoKeyUri } from './video-key';
import { UPGRADE_THREADS, machineThrottle, upgradeLadder, variantSizes } from './ladder-upgrade';
import { IS_AYMAN } from '../../common/tenant';

/** One mirror at a time across the platform, however many API replicas exist. */
const LOCK_KEY = 'ayman:video-mirror:worker';

/**
 * Injection token for the two binaries.
 *
 * Optional, so nothing has to provide it in production — but a spec can, and
 * that is what lets the worker's state machine (claim → mirroring → ready,
 * the backoff, the reaper) be tested against a stub pair in milliseconds
 * instead of only against YouTube.
 */
export const MIRROR_TOOLS = Symbol('MIRROR_TOOLS');

/** The encoder's own knobs. Optional for the same reason as MIRROR_TOOLS. */
export const TRANSCODE_TOOLS = Symbol('TRANSCODE_TOOLS');

/**
 * Short TTL, renewed while the work runs.
 *
 * The obvious alternative — a TTL long enough for the longest download — means
 * a crashed worker holds the queue for half an hour. Renewing every fifteen
 * seconds instead makes the recovery time the TTL rather than the timeout,
 * and a process that dies mid-download frees the queue in ninety seconds.
 */
const LOCK_TTL_MS = 90_000;
const LOCK_RENEW_MS = 15_000;

/**
 * How long a `mirroring` row may go without a heartbeat before it is taken
 * back — the worker that claimed it is gone.
 *
 * It was 45 minutes, measured from the CLAIM, and every deploy paid it in
 * full: the API container restarts, ffmpeg dies with it, and the lecture sat
 * «بيتجهّز على السيرفر… 22%» for three quarters of an hour with nothing
 * running — «١٣٩ ميجا وبقالها ربع ساعة ثابتة». On an evening with several
 * deploys that is every upload.
 *
 * The claim is now kept alive by `HEARTBEAT_MS` below for as long as the work
 * runs, so staleness means «nobody has touched this for three minutes», which
 * a live worker never lets happen — twelve missed heartbeats, not one slow
 * encode. The Redis lock already stops two workers; this only decides when a
 * row nobody holds is given back.
 */
const STALE_CLAIM_MS = 3 * 60_000;

/** How often a running job stamps `mirrorAt` on the row it claimed. */
const HEARTBEAT_MS = 15_000;

/** Wait after a failure before trying again. Attempt-linear, not exponential —
 *  three attempts never spans more than an hour, so a transient YouTube error
 *  on a Friday does not leave a lecture unmirrored until Sunday. */
const RETRY_BACKOFF_MS = 20 * 60_000;

/**
 * «البث المباشر» — how long after a broadcast ends before its recording is
 * worth a download. YouTube re-processes a live into an ordinary video first,
 * and a two-hour class can take a good while; claiming earlier only spends an
 * attempt on «this video is still being processed».
 */
const LIVE_RECORDING_SETTLE_MS = 30 * 60_000;

/** The pipeline columns every claimable table shares, by the same names. */
interface ClaimWrite {
  mirrorStatus?: 'mirroring' | 'failed';
  mirrorAt?: Date;
  mirrorProgress?: number | null;
  mirrorAttempts?: number;
  mirrorError?: string;
}

/**
 * One claimed row, whichever table it lives in — a lecture's `lesson_videos`
 * row or a material's `lesson_resources` row. The worker's state machine is
 * the same for both; only the `where` differs, and this is where it lives.
 */
interface Claim {
  externalId: string;
  provider: string;
  mirrorAttempts: number;
  mark: (data: ClaimWrite) => Promise<void>;
  beat: (data: { mirrorAt: Date }) => Promise<void>;
  /** Runs after a successful run — see the live claim in `step`. */
  after?: () => Promise<void>;
}

@Injectable()
export class VideoMirrorService implements OnModuleDestroy {
  private readonly logger = new Logger(VideoMirrorService.name);
  private readonly config: MirrorConfig | null;
  /** The Netscape cookie jar's CONTENTS, or `null`. Never logged. */
  private readonly cookies: string | null;
  private readonly storage: MirrorStorage | null;
  private running = false;
  private renewTimer: NodeJS.Timeout | null = null;
  /**
   * السحب من يوتيوب — منفصل عن التخزين نفسه.
   *
   * الرفع المباشر والسحب من يوتيوب بيشاركوا نفس الباكت (`VIDEO_MIRROR_*`)،
   * فتفضية المتغيرات كانت هتقفل الاتنين. ده بيقفل السحب بس.
   */
  private readonly pullsFromYouTube: boolean;
  /** Root of every uploaded lecture's key, and where players fetch it. See `video-key.ts`. */
  private readonly keySecret: string;
  private readonly appUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(REDIS) private readonly redis: Redis,
    @Optional() @Inject(MIRROR_TOOLS) private readonly tools: MirrorTools = DEFAULT_TOOLS,
    @Optional()
    @Inject(TRANSCODE_TOOLS)
    private readonly encoder: TranscodeTools = DEFAULT_TRANSCODE_TOOLS,
  ) {
    const env = loadEnv(process.env);
    this.config = mirrorConfigFrom(env);
    this.storage = this.config === null ? null : new MirrorStorage(this.config);
    this.pullsFromYouTube = env.VIDEO_MIRROR_FROM_YOUTUBE;
    this.keySecret = env.BETTER_AUTH_SECRET;
    this.appUrl = env.APP_URL;
    const cookies = env.VIDEO_MIRROR_COOKIES;
    this.cookies = typeof cookies === 'string' && cookies.length > 0 ? cookies : null;

    if (this.config === null) {
      this.logger.log('video mirror disabled — no bucket configured, players fall back to YouTube');
    } else if (!this.pullsFromYouTube) {
      this.logger.log(
        'السحب من يوتيوب مقفول — الرفع المباشر شغّال، والمحاضرات اللي على يوتيوب بتتفرّج من يوتيوب',
      );
    }
  }

  /**
   * The AES-128 key an uploaded lecture's segments are encrypted with. Only
   * ever handed out by `GET /api/videos/:id/key`, after the access check.
   */
  videoKey(videoId: string): Buffer {
    return videoKey(this.keySecret, videoId);
  }

  /** True when a bucket is configured. Read by the player and admin services. */
  get enabled(): boolean {
    return this.config !== null;
  }

  /** The public origin, or null. The player needs it to build playlist URLs. */
  get publicUrl(): string | null {
    return this.config?.publicUrl ?? null;
  }

  /**
   * The bucket, for `VideoUploadService` — which signs the browser's part
   * URLs and therefore needs the same client, the same credentials and the
   * same all-or-nothing config this service already resolved.
   *
   * Read-only and same-module: nothing outside `video-mirror` imports it, and
   * a caller that wanted to would be reaching past the two services that own
   * every key in the bucket.
   */
  get objectStorage(): MirrorStorage | null {
    return this.storage;
  }

  onModuleDestroy(): void {
    if (this.renewTimer !== null) clearInterval(this.renewTimer);
  }

  /**
   * Every minute, not every ten seconds like the marketing runner: a tick that
   * finds nothing costs a query, and a tick that finds something is going to
   * be busy for minutes anyway. There is nothing here a student is waiting on
   * in real time.
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async tick(): Promise<void> {
    if (this.config === null || this.storage === null) return;
    /*
     * ⚠️ `pullsFromYouTube` مقفول مش معناه إن التكة تخرج.
     *
     * كانت بتخرج هنا — عشان لما يوتيوب بقى بيرد «Sign in to confirm you're
     * not a bot»، كل تكة كانت بتبدأ سحب يفشل ويسيب قطع ناقصة (٧٬٤٩٢ ملف يتيم).
     * بس المحاضرات المرفوعة بتتعمل **في نفس الطابور ده**، فالخروج كان بيوقف
     * الرفع المباشر كمان. وعشان كده الـcompose فضل `true` افتراضيًا بعد ما
     * الكود بقى `false` (#431) — لإن `false` كان هيسيب كل فيديو مرفوع
     * `pending` للأبد. والنتيجة: السحب الفاشل وكشف الباكت كل دقيقة فضلوا
     * شغّالين على كل ستاك، وده اللي طلع في «فيديوهات المدرّسين» كـ١٣٤ ألف
     * طلب Class A في الشهر على باكت فيه ٣٨ ملف.
     *
     * دلوقتي المفتاح بيقفل يوتيوب بس، جوّه `step()`.
     */
    // A tick that overlaps its predecessor inside ONE process would take the
    // lock straight back off itself — the Redis lock guards replicas, this
    // guards the event loop.
    if (this.running) return;

    let held = false;
    try {
      held = (await this.redis.set(LOCK_KEY, '1', 'PX', LOCK_TTL_MS, 'NX')) === 'OK';
    } catch (error) {
      // Fail closed, exactly as the marketing runner does. A skipped tick
      // costs a minute; two workers pulling the same gigabyte costs the
      // uplink the API answers requests on.
      this.logger.warn({ err: error }, 'video mirror could not take its lock');
      return;
    }
    if (!held) return;

    this.running = true;
    this.renewTimer = setInterval(() => {
      this.redis.pexpire(LOCK_KEY, LOCK_TTL_MS).catch(() => undefined);
    }, LOCK_RENEW_MS);

    try {
      await this.step();
    } catch (error) {
      this.logger.error({ err: error }, 'video mirror tick failed');
    } finally {
      if (this.renewTimer !== null) clearInterval(this.renewTimer);
      this.renewTimer = null;
      this.running = false;
      await this.redis.del(LOCK_KEY).catch(() => undefined);
    }
  }

  /** One video, start to finish, or nothing. */
  private async step(): Promise<void> {
    const now = new Date();

    /*
     * BOTH pipelines draw from this one queue.
     *
     * `provider` is no longer pinned to `youtube`: an uploaded lecture is the
     * same row in the same three states, and giving it a second worker would
     * mean two of them encoding at once on a VPS that can barely afford one.
     * The dispatch is on the claimed row's provider, below.
     *
     * `uploading` is absent from every branch and that is the point — the
     * bytes are still arriving from the admin's browser and there is nothing
     * yet to package.
     *
     * With YouTube pulls off, only uploads are claimed: a YouTube row would be
     * a download bound to fail and leave half a ladder behind.
     */
    const claimable = [
      { mirrorStatus: 'pending' as const },
      {
        mirrorStatus: 'failed' as const,
        mirrorAttempts: { lt: MIRROR_MAX_ATTEMPTS },
        mirrorAt: { lt: new Date(now.getTime() - RETRY_BACKOFF_MS) },
      },
      // The reaper. A worker killed mid-download leaves a row nothing else
      // would ever look at again — `mirroring` is not a state anything
      // else queries — and the lecture stays dark forever with a status
      // that reads like progress.
      {
        mirrorStatus: 'mirroring' as const,
        mirrorAt: { lt: new Date(now.getTime() - STALE_CLAIM_MS) },
      },
    ];

    const lecture = await this.prisma.lessonVideo.findFirst({
      where: {
        ...(this.pullsFromYouTube ? {} : { provider: 'upload' }),
        OR: claimable,
      },
      orderBy: [{ mirrorAt: { sort: 'asc', nulls: 'first' } }],
      select: {
        lessonId: true,
        externalId: true,
        provider: true,
        mirrorAttempts: true,
        mirrorStatus: true,
      },
    });

    let claimed: Claim | null = null;
    if (lecture !== null) {
      const where = { lessonId: lecture.lessonId };
      claimed = {
        externalId: lecture.externalId,
        provider: lecture.provider,
        mirrorAttempts: lecture.mirrorAttempts,
        mark: async (data) => void (await this.prisma.lessonVideo.update({ where, data })),
        beat: async (data) =>
          void (await this.prisma.lessonVideo.updateMany({ where: { ...where, mirrorStatus: 'mirroring' }, data })),
      };
    } else {
      /*
       * «رفع فيديو» جوّه مواد الدرس — the same encoder, the same lock, the
       * same one-at-a-time, drawn from `lesson_resources` once no lecture is
       * waiting. Lectures first on purpose: the lecture is what a student
       * opened the page for, and a material that waits one more encode loses
       * nothing. Never starved either — a failed lecture is out of the claim
       * for the backoff window, so a broken one cannot hold the queue.
       */
      const material = await this.prisma.lessonResource.findFirst({
        where: { videoProvider: 'upload', OR: claimable },
        orderBy: [{ mirrorAt: { sort: 'asc', nulls: 'first' } }],
        select: { id: true, videoExternalId: true, mirrorAttempts: true },
      });
      if (material !== null && material.videoExternalId !== null) {
        const where = { id: material.id };
        claimed = {
          externalId: material.videoExternalId,
          provider: 'upload',
          mirrorAttempts: material.mirrorAttempts,
          mark: async (data) => void (await this.prisma.lessonResource.update({ where, data })),
          beat: async (data) =>
            void (await this.prisma.lessonResource.updateMany({ where: { ...where, mirrorStatus: 'mirroring' }, data })),
        };
      }
    }

    if (claimed === null && this.pullsFromYouTube) {
      /*
       * «البث المباشر» — the RECORDING of a finished broadcast, so a ministry
       * tablet (YouTube blocked) can still watch it. Same remux, same lock,
       * last in line: lectures and materials are what students opened a page
       * for. Only once the broadcast has been over for a while — YouTube
       * needs time to turn a live into a downloadable video, and a claim
       * before that only burns one of the three attempts.
       */
      const recording = await this.prisma.liveSession.findFirst({
        where: {
          status: 'ended',
          endedAt: { lt: new Date(now.getTime() - LIVE_RECORDING_SETTLE_MS) },
          OR: claimable,
        },
        orderBy: [{ mirrorAt: { sort: 'asc', nulls: 'first' } }],
        select: { id: true, broadcastId: true, mirrorAttempts: true },
      });
      if (recording !== null) {
        const where = { id: recording.id };
        claimed = {
          externalId: recording.broadcastId,
          provider: 'youtube',
          mirrorAttempts: recording.mirrorAttempts,
          mark: async (data) => void (await this.prisma.liveSession.update({ where, data })),
          beat: async (data) =>
            void (await this.prisma.liveSession.updateMany({ where: { ...where, mirrorStatus: 'mirroring' }, data })),
          /*
           * The broadcast deleted while this copy was being made: `removeArtifacts`
           * already cleared the prefix, and this run then uploaded a ladder
           * under it. Take it back out — unless a lecture uses the same id
           * now, in which case the copy is the lecture's.
           */
          after: async () => {
            const now = await this.prisma.liveSession.findUnique({ where, select: { status: true } });
            if (now?.status !== 'deleted' || this.storage === null) return;
            const [lectures, materials] = await Promise.all([
              this.prisma.lessonVideo.count({ where: { provider: 'youtube', externalId: recording.broadcastId } }),
              this.prisma.lessonResource.count({ where: { videoExternalId: recording.broadcastId } }),
            ]);
            if (lectures + materials > 0) return;
            await this.storage.deletePrefix(mirrorPrefix(recording.broadcastId));
            this.logger.log({ broadcastId: recording.broadcastId }, 'live recording copy removed — the broadcast was deleted mid-copy');
          },
        };
      }
    }

    if (claimed === null) {
      // Nothing waiting to be packaged: a night-time «حسّن الجودات» may be.
      if (await this.upgradeStep()) return;
      // The sweep adopts YouTube ladders only, and costs a bucket listing
      // (Class A) every minute — for nothing, with YouTube off.
      if (this.pullsFromYouTube) await this.adoptSweep();
      return;
    }

    await claimed.mark({ mirrorStatus: 'mirroring', mirrorAt: new Date(), mirrorProgress: 0 });

    /*
     * The heartbeat `STALE_CLAIM_MS` is measured against. Scoped to
     * `mirroring` so a beat that lands after the row finished (or failed)
     * cannot drag its `mirrorAt` — which is the failure backoff's clock —
     * forward. A failed write is ignored: one missed beat is not twelve.
     */
    const beating = claimed;
    const heartbeat = setInterval(() => {
      beating.beat({ mirrorAt: new Date() }).catch(() => undefined);
    }, HEARTBEAT_MS);

    try {
      if (claimed.provider === 'upload') await this.transcodeOne(claimed.externalId);
      else await this.mirrorOne(claimed.externalId);
      await claimed.after?.();

      // Recorded from the run, not from the row: `mirrorOne` returns what it
      // actually uploaded, which is not always the ladder we hoped for.
    } catch (error) {
      const attempts = claimed.mirrorAttempts + 1;
      const message = error instanceof Error ? error.message : String(error);

      await claimed.mark({
        mirrorStatus: 'failed',
        mirrorAttempts: attempts,
        // Truncated: this string is rendered in the admin table, and
        // yt-dlp's longer errors carry a full URL and a stack.
        mirrorError: message.slice(0, 500),
        mirrorAt: new Date(),
        mirrorProgress: null,
      });

      this.logger.warn(
        { externalId: claimed.externalId, provider: claimed.provider, attempts, err: error },
        'video mirror failed',
      );
    } finally {
      clearInterval(heartbeat);
    }
  }

  /**
   * ── Rows the queue can no longer reach ─────────────────────────────────
   *
   * `mirrorOne` adopts a ladder the bucket already holds — but only for a row
   * the claim query still returns, and after three consecutive failures it
   * returns none. That ceiling is right when the failures mean YouTube: it
   * stops the worker hammering an address that will keep refusing it.
   *
   * It is wrong for the case that actually happened. Every lecture exhausted
   * its three attempts against the bot check BEFORE the copies existed, so
   * when the backfill finally filled the bucket there was no row left the
   * worker would look at. The fix landed, the bytes were there, and nothing
   * moved — which reads exactly like the fix not working.
   *
   * So: when the queue is empty, ask the bucket what it has and adopt
   * anything whose row is not `ready` yet. One listing, and only for ids that
   * are actually present — the attempts ceiling exists to protect YouTube
   * from us, and this path never calls YouTube at all.
   *
   * Only when the queue is empty: a tick with real work to do should spend
   * its lock on that, and a platform whose rows are all `ready` pays one
   * cheap listing per minute for a sweep that finds nothing.
   */
  private async adoptSweep(): Promise<void> {
    if (this.storage === null) return;

    const mirrored = await this.storage.listMirroredIds();
    if (mirrored.size === 0) return;

    const orphans = await this.prisma.lessonVideo.findMany({
      where: {
        provider: 'youtube',
        externalId: { in: [...mirrored] },
        mirrorStatus: { not: 'ready' },
      },
      select: { externalId: true },
      distinct: ['externalId'],
    });
    // «البث المباشر» — a recording backfilled from a residential line lands
    // under the same keys, and is adopted the same way.
    const recordings = await this.prisma.liveSession.findMany({
      where: { status: 'ended', broadcastId: { in: [...mirrored] }, mirrorStatus: { not: 'ready' } },
      select: { broadcastId: true },
    });
    for (const recording of recordings) {
      if (!orphans.some((orphan) => orphan.externalId === recording.broadcastId)) {
        orphans.push({ externalId: recording.broadcastId });
      }
    }

    for (const orphan of orphans) {
      const ladder = await this.storage.describeLadder(mirrorPrefix(orphan.externalId));
      // A prefix that is not a complete ladder is left alone, not marked
      // failed: an upload still in flight becomes adoptable a minute later.
      if (ladder === null) continue;

      await this.markReady(orphan.externalId, ladder.maxHeight, ladder.bytes);
      this.logger.log(
        { youtubeId: orphan.externalId, maxHeight: ladder.maxHeight, bytes: ladder.bytes },
        'video mirror adopted by sweep — the row had run out of attempts',
      );
    }
  }

  /**
   * Download, package, upload, and record — for one video id.
   *
   * Public so the admin retry endpoint can drive it, and so a spec can run it
   * against a stub tool pair without waiting on a cron.
   */
  async mirrorOne(youtubeId: string): Promise<void> {
    if (this.config === null || this.storage === null) {
      throw new Error('video mirror is not configured');
    }

    const prefix = mirrorPrefix(youtubeId);

    /*
     * ── Adopt a copy that is already there ────────────────────────────────
     *
     * Ask the bucket before asking YouTube, because from this machine YouTube
     * is not answerable: a data-centre IP gets «Sign in to confirm you're not
     * a bot» for every Innertube client, on every video, and no retry
     * outlasts an IP reputation. The backfill therefore runs from a
     * residential connection (`scripts/mirror-local.ts`) and leaves a
     * complete ladder here under the same keys this worker would have
     * written.
     *
     * Without this branch those objects are invisible: the row stays
     * `failed`, every player falls back to YouTube, and the ministry tablet —
     * the entire reason this feature exists — still sees a grey box while a
     * perfectly good copy sits in the bucket, paid for, one lookup away.
     *
     * Adoption is also the right answer on the admin's «حاول تاني»: a retry
     * asks for a working mirror, not specifically for a fresh download.
     */
    const existing = await this.storage.describeLadder(prefix);
    if (existing !== null) {
      await this.markReady(youtubeId, existing.maxHeight, existing.bytes);
      this.logger.log(
        { youtubeId, maxHeight: existing.maxHeight, bytes: existing.bytes },
        'video mirror adopted from the bucket — nothing downloaded',
      );
      return;
    }

    /*
     * The cookie jar lives on disk only for the length of one video.
     *
     * yt-dlp takes a PATH, not a blob, and the jar is the one thing here that
     * is a live credential — a session YouTube would honour for anyone who
     * read the file. So it is written 0600 inside the per-run temp dir, and
     * the `finally` removes it whether the mirror succeeded, threw, or timed
     * out. Nothing logs it and nothing keeps it between videos.
     *
     * `env.VIDEO_MIRROR_COOKIES` absent is the ordinary path, not an error —
     * `cookiesArgs` then passes nothing and the run is exactly what it was
     * before this existed.
     */
    let cookiesDir: string | null = null;
    let tools = this.tools;
    if (this.cookies !== null) {
      cookiesDir = await mkdtemp(join(tmpdir(), `mirror-ck-${youtubeId}-`));
      const cookiesFile = join(cookiesDir, 'cookies.txt');
      await writeFile(
        cookiesFile,
        this.cookies.endsWith('\n') ? this.cookies : `${this.cookies}\n`,
        { mode: 0o600 },
      );
      tools = { ...this.tools, cookiesFile };
    }

    let result: Awaited<ReturnType<typeof mirrorVideo>>;
    try {
      result = await mirrorVideo(youtubeId, tools);
    } finally {
      if (cookiesDir !== null) {
        await rm(cookiesDir, { recursive: true, force: true }).catch(() => undefined);
      }
    }

    try {
      // Clear first. A re-mirror whose ladder lost a rung would otherwise
      // leave the old rung's segments in the bucket, unreferenced and paid
      // for, and — worse — reachable by anyone who had the old playlist.
      await this.storage.deletePrefix(prefix);
      await this.storage.uploadLadder(result.dir, result.files, prefix);
    } finally {
      await result.cleanup();
    }

    await this.markReady(youtubeId, result.maxHeight, result.bytes);

    this.logger.log(
      { youtubeId, maxHeight: result.maxHeight, bytes: result.bytes },
      'video mirrored',
    );
  }

  /**
   * Mark every row pointing at this id `ready`.
   *
   * Every row, not just the one that was claimed: the same video attached to
   * two lessons is one copy in the bucket, and both lessons are ready the
   * moment it lands.
   */
  private async markReady(youtubeId: string, maxHeight: number, bytes: number): Promise<void> {
    await this.prisma.lessonVideo.updateMany({
      where: { externalId: youtubeId, provider: 'youtube' },
      data: {
        mirrorStatus: 'ready',
        mirrorHeight: maxHeight,
        mirrorBytes: BigInt(bytes),
        mirrorError: null,
        mirrorAttempts: 0,
        mirrorAt: new Date(),
      },
    });
    // «البث المباشر» — a broadcast's id IS its recording's video id. Only a
    // broadcast still `ended`: one deleted meanwhile must not come back.
    await this.prisma.liveSession.updateMany({
      where: { broadcastId: youtubeId, status: 'ended' },
      data: {
        mirrorStatus: 'ready',
        mirrorHeight: maxHeight,
        mirrorBytes: BigInt(bytes),
        mirrorError: null,
        mirrorAttempts: 0,
        mirrorAt: new Date(),
        mirrorProgress: null,
      },
    });
  }

  /**
   * Package an UPLOADED lecture — the other half of the queue.
   *
   * The shape is deliberately the same as `mirrorOne`: fetch a source,
   * produce a ladder, clear the prefix, upload, mark every row pointing at
   * this id `ready`. What differs is the middle step, and it differs a lot —
   * this is a real encode (see `upload-pipeline.ts`), so it is minutes to
   * tens of minutes rather than seconds, and it holds the lock the whole
   * time. That is intended: one video at a time, at the lowest scheduling
   * priority, so the site does not go sluggish while a lecture is processed.
   *
   * ⚠️ The source is deleted only AFTER the ladder is in the bucket. Deleting
   * it earlier — say, right after ffmpeg — would make a failed upload
   * unrecoverable: there would be nothing left to retry from, and the admin's
   * only remedy would be to send the whole file again.
   */
  async transcodeOne(uploadId: string): Promise<void> {
    if (this.config === null || this.storage === null) {
      throw new Error('video mirror is not configured');
    }

    const storage = this.storage;
    const prefix = mirrorPrefix(uploadId);
    const sourceKey = uploadSourceKey(uploadId);

    const setProgress = async (progress: number): Promise<void> => {
      await this.writeUploadRows(uploadId, { mirrorProgress: progress }).catch(() => undefined);
    };

    let lastEncodePercent = 20;

    const work = await mkdtemp(join(tmpdir(), `upload-${uploadId}-`));
    const sourceFile = join(work, 'source');

    try {
      const size = await storage.sizeOf(sourceKey);
      if (size === null) {
        // The one failure worth naming precisely: the row says the upload
        // finished and the bucket disagrees. Retrying cannot fix it, and the
        // admin needs to be told to send the file again rather than to wait.
        throw new Error('الملف اللي اترفع مش موجود في التخزين — لازم يترفع تاني');
      }

      // The admin's own choice at upload time (`encrypt` on `VideoUploadStartSchema`),
      // read back here rather than re-derived — `encrypted` defaults `true` so
      // a row written before this flag existed, or a caller that never set it,
      // still gets the old unconditional behaviour.
      //
      // A material's upload (`lesson_resources`) has no such row and no such
      // choice: it is always encrypted, which the `?? true` already says.
      const row = await this.prisma.lessonVideo.findFirst({
        where: { externalId: uploadId, provider: 'upload' },
        select: { encrypted: true },
      });
      const encryption = (row?.encrypted ?? true)
        ? { key: this.videoKey(uploadId), uri: videoKeyUri(this.appUrl, uploadId) }
        : null;

      await setProgress(5);
      await storage.downloadTo(sourceKey, sourceFile);

      await setProgress(15);
      // «مينفعش حد ينزّل الفيديو» — بس بطلب الأدمن بقى، مش افتراض ثابت.
      const result = await transcodeUpload(
        sourceFile,
        work,
        this.encoder,
        (stage) => {
          void setProgress(stage === 'encoding' ? 20 : stage === 'poster' ? 85 : 15);
        },
        encryption,
        // The encode is 20 → 84: it is most of the wait, so most of the bar.
        (fraction) => {
          const percent = 20 + Math.floor(fraction * 64);
          if (percent === lastEncodePercent) return;
          lastEncodePercent = percent;
          void setProgress(percent);
        },
      );

      try {
        await setProgress(90);
        // Clear first — a re-encode whose ladder lost a rung would otherwise
        // leave the old rung's segments unreferenced, paid for, and still
        // reachable by anyone holding the previous playlist.
        await storage.deletePrefix(prefix);
        await storage.uploadLadder(result.dir, result.files, prefix);
      } finally {
        await result.cleanup();
      }

      // Only now. Until this line the original is the only copy of the
      // lecture that exists outside the instructor's laptop.
      await storage.deleteObject(sourceKey);

      await this.writeUploadRows(uploadId, {
        mirrorStatus: 'ready',
        mirrorHeight: result.maxHeight,
        mirrorBytes: BigInt(result.bytes),
        mirrorError: null,
        mirrorAttempts: 0,
        mirrorAt: new Date(),
        mirrorProgress: 100,
        sourceBytes: BigInt(size),
        // The duration comes from the FILE, which is the only thing that
        // knows it. Nobody types it and nothing is asked about it.
        durationSeconds: result.durationSeconds,
      });

      this.logger.log(
        { uploadId, maxHeight: result.maxHeight, bytes: result.bytes, sourceBytes: size },
        'uploaded video packaged',
      );
    } finally {
      await rm(work, { recursive: true, force: true }).catch(() => undefined);
    }
  }

  /**
   * Write the encoder's progress (or its result) to every row naming this
   * upload — a lecture's, or a material's. The upload id is minted per row
   * and never reused, so in practice exactly one of the two matches; writing
   * both is what keeps `transcodeOne` ignorant of which kind of row asked.
   * The column names are the same on both tables on purpose.
   */
  private async writeUploadRows(
    uploadId: string,
    data: {
      mirrorProgress?: number;
      mirrorStatus?: 'ready';
      mirrorHeight?: number;
      mirrorBytes?: bigint;
      mirrorError?: null;
      mirrorAttempts?: number;
      mirrorAt?: Date;
      sourceBytes?: bigint;
      durationSeconds?: number;
    },
  ): Promise<void> {
    await this.prisma.lessonVideo.updateMany({ where: { externalId: uploadId, provider: 'upload' }, data });
    await this.prisma.lessonResource.updateMany({ where: { videoExternalId: uploadId, videoProvider: 'upload' }, data });
  }

  /** The heights a published upload offers, tallest first. `[]` when the bucket cannot say. */
  async ladderHeights(uploadId: string): Promise<number[]> {
    if (this.storage === null) return [];
    try {
      const master = await this.storage.readText(`${mirrorPrefix(uploadId)}/master.m3u8`);
      return variantSizes(master)
        .map((v) => v.height)
        .sort((a, b) => b - a);
    } catch {
      return [];
    }
  }

  /**
   * «حسّن الجودات» — one queued lecture, or nothing. Runs only when no lecture
   * is waiting to be packaged: the owner pressed the button for later, and a
   * student's brand-new upload must never queue behind it.
   *
   * Ayman's stack only (`IS_AYMAN`), and checked HERE as well as at the
   * endpoint: a row somebody queued by other means must not make another
   * tenant's worker encode on the shared VPS.
   */
  private async upgradeStep(): Promise<boolean> {
    if (!IS_AYMAN || this.config === null || this.storage === null) return false;
    const stale = new Date(Date.now() - STALE_CLAIM_MS);
    const row = await this.prisma.lessonVideo.findFirst({
      where: {
        provider: 'upload',
        mirrorStatus: 'ready',
        OR: [
          { upgradeStatus: 'queued' },
          { upgradeStatus: { in: ['running', 'waiting'] }, upgradeAt: { lt: stale } },
        ],
      },
      orderBy: [{ upgradeAt: { sort: 'asc', nulls: 'first' } }],
      select: {
        lessonId: true,
        externalId: true,
        encrypted: true,
        mirrorBytes: true,
        ladderRev: true,
        upgradeHeights: true,
      },
    });
    if (row === null) return false;

    const where = { lessonId: row.lessonId };
    const mark = (data: Prisma.LessonVideoUpdateInput) => this.prisma.lessonVideo.update({ where, data });
    await mark({ upgradeStatus: 'running', upgradeAt: new Date(), upgradeProgress: 0, upgradeError: null });
    const beat = setInterval(() => {
      this.prisma.lessonVideo
        .updateMany({ where: { ...where, upgradeStatus: { in: ['running', 'waiting'] } }, data: { upgradeAt: new Date() } })
        .catch(() => undefined);
    }, HEARTBEAT_MS);

    const work = await mkdtemp(join(tmpdir(), `upgrade-${row.externalId}-`));
    let last = -1;
    try {
      const result = await upgradeLadder({
        storage: this.storage,
        prefix: mirrorPrefix(row.externalId),
        key: row.encrypted ? this.videoKey(row.externalId) : null,
        keyUri: videoKeyUri(this.appUrl, row.externalId),
        work,
        ffmpeg: this.encoder.ffmpeg,
        ffprobe: this.encoder.ffprobe,
        // One core, not the upload encoder's two — see `UPGRADE_THREADS`.
        threads: UPGRADE_THREADS,
        renice: this.encoder.renice,
        // The machine's own load decides when the encoder may run — see
        // `Throttle`. `waiting` is the same job, stopped for the sites' sake.
        throttle: machineThrottle(UPGRADE_THREADS, (waiting) => {
          void this.prisma.lessonVideo
            .updateMany({
              where: { ...where, upgradeStatus: { in: ['running', 'waiting'] } },
              data: { upgradeStatus: waiting ? 'waiting' : 'running' },
            })
            .catch(() => undefined);
        }),
        expectedBytes: Number(row.mirrorBytes ?? 0),
        heights: row.upgradeHeights,
        onProgress: (percent) => {
          if (percent === last) return;
          last = percent;
          void this.prisma.lessonVideo
            .updateMany({
              where: { ...where, upgradeStatus: { in: ['running', 'waiting'] } },
              data: { upgradeProgress: percent },
            })
            .catch(() => undefined);
        },
      });
      await mark({
        upgradeStatus: 'done',
        upgradeProgress: 100,
        upgradeError: null,
        upgradeAt: new Date(),
        // A rewritten master needs a new URL — see `mirrorPlaylistUrl`.
        ...(result.nothingToDo ? {} : { ladderRev: row.ladderRev + 1 }),
        mirrorBytes: BigInt(Number(row.mirrorBytes ?? 0) + result.addedBytes),
      });
      this.logger.log({ uploadId: row.externalId, heights: result.heights, addedBytes: result.addedBytes }, 'ladder upgraded');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error({ err: error, uploadId: row.externalId }, 'ladder upgrade failed');
      await mark({ upgradeStatus: 'failed', upgradeError: message.slice(0, 500), upgradeAt: new Date() }).catch(() => undefined);
    } finally {
      clearInterval(beat);
      await rm(work, { recursive: true, force: true }).catch(() => undefined);
    }
    return true;
  }

  /**
   * Put a video back in the queue. Called when an admin presses retry, and
   * whenever a lesson's video id changes — a new id is a different video and
   * the old mirror is not it.
   */
  async requeue(lessonId: string): Promise<void> {
    await this.prisma.lessonVideo.updateMany({
      where: { lessonId },
      data: {
        mirrorStatus: 'pending',
        mirrorHeight: null,
        mirrorAttempts: 0,
        mirrorError: null,
        mirrorAt: null,
        mirrorProgress: null,
      },
    });
  }
}
