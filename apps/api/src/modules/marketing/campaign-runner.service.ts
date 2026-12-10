import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import type Redis from 'ioredis';
import {
  cairoParts,
  fromCairoWall,
  maySendAt,
  nextSend,
  rolled,
  withinWindow,
  type Pacing,
  type RunState,
} from '@ayman/contracts/marketing/pacing';
import { renderCampaignBody } from '@ayman/contracts/marketing/render';
import { AudienceSchema, isCourseAware } from '@ayman/contracts/marketing/campaign';
import { DailyCouponSchema } from '@ayman/contracts/marketing/daily-coupon';
import { missingMonthsPhrase } from '@ayman/contracts/marketing/missing-months';
import { adminCampaignOffer as offerCopy } from '@ayman/contracts/copy/admin-campaign-offer';
import { isFeatureEnabled } from '../../common/entitlements';
import { PrismaService } from '../../prisma/prisma.service';
import { REDIS } from '../../redis/redis.module';
import { InjectMediaUrl, type MediaUrlResolver } from '../../common/media/media-url';
import { copy } from '@ayman/contracts/copy/admin';
import { formatCopy } from '@ayman/contracts/format';
import {
  DeviceCeilingError,
  NotOnWhatsAppError,
  WhatsappDeviceService,
  WhatsappRestrictedError,
  type SendResult,
} from './whatsapp-device.service';
import { OutreachService } from '../outreach/outreach.service';
import { CourseOfferService, DayCouponTakenError, type DayCoupon } from './course-offer.service';
import { pacingOf } from './campaign.service';
import type { MarketingCampaign } from '../../generated/prisma/client';
import { loginLinkCopy } from '@ayman/contracts/copy/login-link';
import { AuditService } from '../../audit/audit.service';
import { asLoginLinkStore } from '../../auth/login-link';
import { loadEnv } from '../../config/env';
import { mintLoginLinkMessage, revokeUnsentLoginLink } from '../login-link/login-link-message';

/**
 * The drip. One message per tick, at most, across the whole platform.
 *
 * ## Why one, and why globally
 *
 * There is ONE phone. Two campaigns running at once would interleave on the
 * same WhatsApp socket and both would exceed their own pacing — the number
 * would see 2× the traffic each campaign thinks it is producing, which is
 * precisely the thing the pacing exists to prevent. So the runner picks the
 * single most-due campaign each tick and ignores the rest; a second campaign
 * simply waits its turn, and its `nextSendAt` drifting into the past is
 * harmless because nothing here treats it as a deadline.
 *
 * ## Why a Redis lock and not `pg_try_advisory_xact_lock`
 *
 * The rest of this codebase reaches for the advisory lock, and it is the
 * right tool there: those sweeps are pure database work measured in
 * milliseconds. This one calls out to a WhatsApp socket and can legitimately
 * take forty seconds. Holding a transaction — and therefore one of the ten
 * connections in the pool every other request shares — open across that call
 * would be a self-inflicted outage under any load at all.
 *
 * The lock fails CLOSED: `enableOfflineQueue: false` means a Redis outage
 * throws rather than queueing, the tick is skipped, and nothing is sent
 * twice. A campaign that pauses during a Redis outage is the correct
 * behaviour and needs no recovery path — the next tick picks it up.
 *
 * ## The tick rate is not the send rate
 *
 * Every ten seconds, and the pacing decides whether anything actually goes
 * out. Making the cron itself the pacing would mean a redeploy could reset a
 * ten-minute batch pause to zero, and would put the safety envelope in a
 * decorator instead of in a tested function.
 */

/** One holder at a time, platform-wide. */
const LOCK_KEY = 'ayman:marketing:runner';
/** Comfortably longer than the send timeout, so a crashed tick self-heals. */
const LOCK_TTL_MS = 90_000;

/** Give up on a recipient after this many device errors and move on. */
const MAX_ATTEMPTS = 3;

/** A skipped recipient costs a short pause, not a full gap — nothing was sent. */
const SKIP_DELAY_MS = 5_000;

/** The skip reason every opt-out writes — `CampaignService.addOptOut` uses the same words. */
const OPTED_OUT_REASON = 'طلب إيقاف';

/**
 * ⚠️ THE DEAD-MAN'S SWITCH. Read this before touching either constant.
 *
 * WhatsApp accepting a message and never delivering it is a real failure mode
 * and it is completely silent: `send()` resolves, the row goes `sent`, the
 * screen says «اتبعت», and nothing anywhere is red. It ran that way through an
 * entire seventy-four-recipient campaign in 2026-09 — every message accepted,
 * none delivered — and was found by the instructor noticing one grey tick on
 * his own phone, not by the platform.
 *
 * Now that receipts are recorded (`WhatsappReceiptController`), their ABSENCE
 * is evidence. If the first `BLIND_SEND_PROBE` messages of a run have all been
 * sitting sent for longer than `BLIND_SEND_GRACE_MS` with no device ever
 * acknowledging one, something is wrong with sending itself and the remaining
 * four thousand recipients must not be spent proving it again.
 *
 * The two numbers are a trade between a false pause and a wasted campaign:
 *
 *   · FIVE, because one or two recipients with their phones off is ordinary
 *     and five simultaneously is not — and because five is small enough that
 *     a caught failure costs almost nothing.
 *   · FIFTEEN MINUTES, because a delivery receipt for a phone that is on
 *     arrives in seconds, and the grace is sized for a phone that is off, in a
 *     tunnel, or out of credit. It is deliberately far longer than delivery
 *     takes and far shorter than a campaign.
 *
 * It only ever PAUSES. Nothing is marked failed, no recipient is consumed, and
 * «كمّل» resumes exactly where it stopped once the sender is fixed.
 */
const BLIND_SEND_PROBE = 5;
const BLIND_SEND_GRACE_MS = 15 * 60_000;
/**
 * Shown on the campaign screen. Arabic, and specific about what to check:
 * an operator who reads «اتوقفت» with no reason presses resume.
 */
const BLIND_SEND_REASON =
  'اتوقفت لوحدها: أول رسايل اتبعتت وواتساب استلمها بس ماوصلتش لحد أصلاً. اتأكد إن الجهاز مربوط صح قبل ما تكمّل.';

@Injectable()
export class CampaignRunner {
  private readonly logger = new Logger(CampaignRunner.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly device: WhatsappDeviceService,
    @Inject(REDIS) private readonly redis: Redis,
    @InjectMediaUrl() private readonly mediaUrl: MediaUrlResolver,
    private readonly outreach: OutreachService,
    private readonly offers: CourseOfferService,
    // Only the login-link campaigns write audit rows from here (one per link
    // minted). Optional so the specs that build the runner by hand need not.
    @Optional() private readonly audit?: AuditService,
  ) {}

  @Cron(CronExpression.EVERY_10_SECONDS)
  async tick(): Promise<void> {
    /*
     * ⚠️ NO `if (!this.device.enabled) return` here any more, and that line's
     * removal is the whole point of the `platform` channel.
     *
     * It used to be the first thing this method did, from a time when every
     * campaign was WhatsApp — so "no linked device" and "nothing can be sent"
     * were the same sentence. They are not any more: a `platform` campaign
     * writes into our own database and has no opinion about whether a phone
     * somewhere is awake. Leaving the guard here would have made the one
     * channel that CANNOT fail silently refuse to start whenever the channel
     * that can was offline.
     *
     * The check did not disappear, it moved to where it is actually true —
     * `step()` only considers a campaign the device is not needed for.
     */
    let held = false;
    try {
      held = (await this.redis.set(LOCK_KEY, '1', 'PX', LOCK_TTL_MS, 'NX')) === 'OK';
    } catch (error) {
      // Fail closed. See the class note — a skipped tick is free.
      this.logger.warn({ err: error }, 'marketing runner could not take its lock');
      return;
    }
    if (!held) return;

    try {
      await this.step();
    } catch (error) {
      this.logger.error({ err: error }, 'marketing runner tick failed');
    } finally {
      await this.redis.del(LOCK_KEY).catch(() => undefined);
    }
  }

  /** One campaign, one recipient, one outcome. */
  private async step(): Promise<void> {
    const now = new Date();

    const campaign = await this.prisma.marketingCampaign.findFirst({
      /*
       * With no linked device, ONLY `platform` is eligible — `both` is
       * excluded on purpose, because it promises a WhatsApp copy it could not
       * send, and half-delivering it would burn the recipient: the row would
       * settle as `sent` and never be retried once the device came back.
       */
      where: {
        status: 'running',
        nextSendAt: { lte: now },
        ...(this.device.enabled ? {} : { channel: 'platform' as const }),
      },
      orderBy: { nextSendAt: 'asc' },
    });
    if (!campaign) return;

    const pacing = pacingOf(campaign);
    const state = rolled(stateOf(campaign), now);

    // The stored `nextSendAt` can be stale in two ways a timestamp cannot
    // express: the window may have closed while the row waited, and the daily
    // cap may have been lowered under a running campaign. Both are re-checked
    // here rather than trusted from the row.
    if (!maySendAt(now, pacing, state)) {
      await this.prisma.marketingCampaign.update({
        where: { id: campaign.id },
        data: { ...state, nextSendAt: reopensAt(now, pacing, state) },
      });
      return;
    }

    // Before spending another recipient, check the ones already spent. See
    // `BLIND_SEND_PROBE` — this is the only thing standing between a broken
    // sender and a whole audience burned proving it.
    if (await this.sendingBlind(campaign.id, now)) {
      await this.prisma.marketingCampaign.update({
        where: { id: campaign.id },
        data: { status: 'paused', nextSendAt: null, pausedReason: BLIND_SEND_REASON },
      });
      this.logger.error(
        { campaign: campaign.id, probe: BLIND_SEND_PROBE },
        'campaign paused — messages are being accepted by WhatsApp and delivered to nobody',
      );
      return;
    }

    const recipient = await this.prisma.marketingRecipient.findFirst({
      where: { campaignId: campaign.id, status: 'pending' },
      orderBy: { position: 'asc' },
    });
    if (!recipient) {
      await this.prisma.marketingCampaign.update({
        where: { id: campaign.id },
        data: { status: 'done', nextSendAt: null, finishedAt: now },
      });
      this.logger.log({ campaign: campaign.id }, 'campaign finished');
      return;
    }

    // Re-checked per message, not only when the audience was resolved: a
    // «قف» that arrives on day three has to stop days four and five.
    //
    // A login-link campaign does NOT send to `recipient.phone`: the link goes
    // to the account's CURRENT number (`loginLinkText`), which can differ from
    // the one queued days ago. Its opt-out is checked on that number, inside
    // `issueLoginLink`, before a link is minted — so it is skipped here rather
    // than checked against a number nothing will be sent to.
    const optedOut = campaign.loginLink
      ? null
      : await this.prisma.marketingOptOut.findUnique({
          where: { phone: recipient.phone },
          select: { phone: true },
        });
    if (optedOut) {
      await this.settle(recipient.id, { status: 'skipped', error: OPTED_OUT_REASON });
      await this.reschedule(campaign, new Date(now.getTime() + SKIP_DELAY_MS), state);
      return;
    }

    const image = campaign.imageAssetId
      ? await this.prisma.mediaAsset.findUnique({
          where: { id: campaign.imageAssetId },
          select: { storageKey: true },
        })
      : null;

    /*
     * ## The platform leg runs FIRST, and its failure is not the send's failure
     *
     * `postAdminMessage` writes a row in our own database. It cannot bounce,
     * cannot be rate-limited and cannot be refused by a device that is asleep
     * — so if it throws, something is wrong HERE, and the whole step should
     * fail and retry rather than march on to WhatsApp and mark the recipient
     * sent. That is why it is not wrapped in its own swallow.
     *
     * ⚠️ A recipient with no `userId` has no thread to write into. That is not
     * an error: `AudienceService` deliberately queues pasted numbers and
     * parents' phones, and neither has an account. On a `platform`-only
     * campaign they are settled as `skipped` with a reason that names the
     * cause, because reporting them as `sent` would be a lie about the one
     * thing this screen exists to answer — «وصلت لمين».
     */
    const wantsPlatform = campaign.channel === 'platform' || campaign.channel === 'both';
    const wantsWhatsapp = campaign.channel === 'whatsapp' || campaign.channel === 'both';

    // The number's daily ceiling, asked BEFORE the platform leg: on `both`,
    // learning it only at the WhatsApp leg would re-post the platform message
    // every day the campaign is held back. `send()` checks again.
    if (wantsWhatsapp) {
      try {
        await this.device.assertWithinCeiling(now, 'campaign');
      } catch (error) {
        // Anything else (a database blip) fails the tick, not the recipient.
        if (!(error instanceof DeviceCeilingError)) throw error;
        await this.failed(campaign, recipient.id, recipient.attempts, error, now, state);
        return;
      }
    }

    /*
     * Rendered only now — after the opt-out, the window and the number's
     * ceiling — because on a course-aware campaign rendering can CREATE the
     * day's coupon, and a day that sends nothing must not leave a code behind.
     */
    // «رابط دخول»: each recipient's own one-time link, minted now — see
    // `loginLinkText`. `mintedLink` is what to revoke if the send then fails.
    let text: string | null;
    let mintedLink: string | null = null;
    let sendTo = recipient.phone;
    if (campaign.loginLink) {
      const minted = await this.loginLinkText(campaign, recipient, now, state);
      if (minted === null) return;
      ({ text, rowId: mintedLink, phone: sendTo } = minted);
    } else {
      text = await this.textFor(campaign, recipient, now, state);
    }
    if (text === null) return;

    if (wantsPlatform) {
      if (recipient.userId !== null) {
        await this.outreach.postAdminMessage(recipient.userId, text);
      } else if (!wantsWhatsapp) {
        // On `both` the WhatsApp leg below is still a real way to reach them,
        // so only a platform-ONLY campaign has nothing left to try.
        await this.settle(recipient.id, {
          status: 'skipped',
          error: 'مفيش حساب على المنصة — رقم متكتب بالإيد أو رقم ولي أمر',
        });
        await this.reschedule(campaign, new Date(now.getTime() + SKIP_DELAY_MS), state);
        return;
      }
    }

    /*
     * `null` on a PLATFORM-ONLY campaign, and that is the honest value: no
     * stanza was ever handed to WhatsApp, so there is no id a receipt could
     * ever match. Writing one would make a message that cannot be acknowledged
     * look like one still waiting to be — and `blindSend` counts exactly that.
     */
    let messageId: string | null = null;

    if (wantsWhatsapp) {
      let sendResult: SendResult;
      try {
        sendResult = await this.device.send({
          phone: sendTo,
          text,
          imageUrl: image ? this.mediaUrl.resolve(image.storageKey) : null,
          source: 'campaign',
        });
      } catch (error) {
        // A link that never left must not hold the 24-hour gap shut for the retry.
        if (mintedLink !== null) await revokeUnsentLoginLink(asLoginLinkStore(this.prisma), mintedLink);
        await this.failed(campaign, recipient.id, recipient.attempts, error, now, state);
        return;
      }
      messageId = sendResult.messageId;
    }

    // ⚠️ `sent` IS NOT DELIVERED, and the id is what lets us find out.
    //
    // This returning without throwing means `sock.sendMessage()` resolved —
    // WhatsApp's servers took custody of the stanza. ONE GREY TICK. Whether it
    // reached a device is answered minutes later, out of band, by a receipt
    // arriving at `WhatsappReceiptController`, and the only thing that can
    // match that receipt to this row is the message id.
    //
    // It used to be discarded on this line — `await this.device.send(...)`
    // with the result unassigned — which is why a campaign WhatsApp accepted
    // in full and delivered to nobody was indistinguishable from a perfect
    // one on every screen the platform has.
    await this.settle(recipient.id, {
      status: 'sent',
      sentAt: now,
      messageId,
    });

    const next = nextSend(now, pacing, state, Math.random());
    await this.prisma.marketingCampaign.update({
      where: { id: campaign.id },
      data: {
        nextSendAt: next.at,
        sentInBatch: next.state.sentInBatch,
        sentToday: next.state.sentToday,
        dayKey: next.state.dayKey,
      },
    });
  }

  /**
   * The message for one recipient, or `null` when this step already settled
   * the recipient (skipped) or paused the campaign — the caller just returns.
   *
   * A plain campaign is `renderCampaignBody` over the template, as it always
   * was. A course-aware one (a daily coupon, or «ناقصهم شهور» — see
   * `isCourseAware`) also reads, per recipient and at THIS moment:
   *
   *   · which of the campaign's courses is theirs and which open months they
   *     are missing (`CourseOfferService.offerFor`, `monthSliceOf`'s rule) —
   *     nothing missing any more on a «ناقصهم شهور» campaign is a skip, not a
   *     message about months already bought;
   *   · which text: `bodyPartial` for somebody holding some open months, when
   *     the campaign has one; `body` for everybody else;
   *   · the day's code, made on the first send of the Cairo day;
   *   · `{{اللينك}}` = their subscribe page, first missing month, the code.
   */
  private async textFor(
    campaign: MarketingCampaign,
    recipient: { id: string; name: string | null; userId: string | null },
    now: Date,
    state: RunState,
  ): Promise<string | null> {
    // `== null`, not `=== null`: a row read through an older select (and the
    // specs' hand-built campaigns) has no such key at all.
    const dailyCoupon = campaign.dailyCoupon == null ? null : DailyCouponSchema.parse(campaign.dailyCoupon);
    const parsed = AudienceSchema.safeParse(campaign.audience);
    const audience = parsed.success ? parsed.data : null;
    if (audience === null || !isCourseAware({ audience, dailyCoupon })) {
      return renderCampaignBody({ body: campaign.body, name: recipient.name, linkUrl: campaign.linkUrl });
    }

    // The courses the link and the months are about: the audience's when it
    // asked for «ناقصهم شهور», otherwise the ones the code applies to.
    const courseIds = audience.missingMonths ? audience.courseIds : (dailyCoupon?.courseIds ?? []);
    const courses = await this.offers.courses(courseIds);
    const offer = await this.offers.offerFor(recipient.userId, courses, now);

    if (audience.missingMonths && offer !== null && offer.missing.length === 0) {
      await this.settle(recipient.id, { status: 'skipped', error: offerCopy.skipNothingMissing });
      await this.reschedule(campaign, new Date(now.getTime() + SKIP_DELAY_MS), state);
      return null;
    }

    let coupon: DayCoupon | null = null;
    if (dailyCoupon !== null) {
      if (!isFeatureEnabled('campaignCoupons') || !isFeatureEnabled('coupons')) {
        await this.pauseWith(campaign, offerCopy.pauseFeatureOff);
        return null;
      }
      try {
        coupon = await this.offers.ensureDayCoupon(campaign, dailyCoupon, now);
      } catch (error) {
        if (!(error instanceof DayCouponTakenError)) throw error;
        await this.pauseWith(campaign, formatCopy(offerCopy.pauseCodeTaken, { code: error.code }));
        return null;
      }
    }

    const body = campaign.bodyPartial != null && offer?.holdsSome ? campaign.bodyPartial : campaign.body;
    return renderCampaignBody({
      body,
      name: recipient.name,
      linkUrl: this.offers.linkFor(offer, coupon?.code ?? null),
      coupon,
      missingMonths: offer ? missingMonthsPhrase(offer.missing.map((m) => m.monthIndex), offer.openCount) : null,
    });
  }

  /**
   * A login-link campaign's message for one recipient (`LoginLinkService.
   * startBulk`), or `null` when the recipient was settled as skipped.
   *
   * Minted HERE, at send time, not when the campaign was queued: a paced
   * campaign over a thousand students runs for days, and a link minted on day
   * one would have spent most of its week in the queue. The 24-hour resend
   * gap is re-checked by the mint itself, so a student who got a link from
   * their page in the meantime is skipped, not messaged twice. It goes to the
   * account's CURRENT number, not the one queued: the link opens that account.
   */
  private async loginLinkText(
    campaign: MarketingCampaign,
    recipient: { id: string; userId: string | null },
    now: Date,
    state: RunState,
  ): Promise<{ text: string; rowId: string; phone: string } | null> {
    const minted = recipient.userId
      ? await mintLoginLinkMessage({
          prisma: asLoginLinkStore(this.prisma),
          audit: this.audit,
          appUrl: loadEnv(process.env).APP_URL,
          userId: recipient.userId,
          actorUserId: campaign.createdById,
          via: 'bulk',
          campaignId: campaign.id,
          now,
        })
      : null;
    if (minted?.ok) return { text: minted.text, rowId: minted.rowId, phone: minted.phone };

    const results = loginLinkCopy.admin.results;
    const reason =
      minted === null
        ? results.not_student
        : minted.result.status === 'recent'
          ? formatCopy(results.recent, { at: minted.result.lastSentAt.toISOString().slice(0, 16).replace('T', ' ') })
          : minted.result.status === 'opted_out'
            ? OPTED_OUT_REASON
            : results[minted.result.status];
    await this.settle(recipient.id, { status: 'skipped', error: reason.slice(0, 300) });
    await this.reschedule(campaign, new Date(now.getTime() + SKIP_DELAY_MS), state);
    return null;
  }

  /** A pause the runner decided, with the sentence the screen shows. */
  private async pauseWith(campaign: MarketingCampaign, reason: string): Promise<void> {
    await this.prisma.marketingCampaign.update({
      where: { id: campaign.id },
      data: { status: 'paused', nextSendAt: null, pausedReason: reason.slice(0, 200) },
    });
    this.logger.error({ campaign: campaign.id, reason }, 'campaign paused by its daily coupon');
  }

  /**
   * Has everything sent so far vanished?
   *
   * True when the first `BLIND_SEND_PROBE` messages of this campaign have all
   * been `sent` for longer than the grace period and NOT ONE of them was ever
   * acknowledged by a device. That is not a recipient with their phone off —
   * it is the sender failing in the one way it fails silently.
   *
   * Three deliberate properties:
   *
   *   · **The oldest rows, not the newest.** `position` order, so the probe is
   *     a fixed set that either resolves or does not. Sampling the most recent
   *     sends would re-arm the grace period with every message and a campaign
   *     could run forever without ever completing the check.
   *   · **Fewer than the probe count is not a verdict.** A campaign three
   *     messages in has not yet produced enough evidence to stop on, and
   *     `< BLIND_SEND_PROBE` returning false is what makes the first few sends
   *     the experiment rather than the casualty.
   *   · **One delivery clears it, permanently.** The check asks whether ANY of
   *     the probe was delivered. If sending works at all, this never fires
   *     again for this campaign — a student who blocks the number later cannot
   *     accumulate into a false pause.
   *
   * A row sent before the receipt listener shipped has no `deliveredAt` and
   * never will, which would read here as a blind send. That is why the window
   * is bounded by `sentAt` recency as well: rows older than the grace are
   * eligible, but a campaign whose probe predates the deploy is one nobody
   * should resume blind anyway — it stops, says why, and a human looks.
   */
  private async sendingBlind(campaignId: string, now: Date): Promise<boolean> {
    const probe = await this.prisma.marketingRecipient.findMany({
      where: { campaignId, status: 'sent' },
      orderBy: { position: 'asc' },
      take: BLIND_SEND_PROBE,
      select: { sentAt: true, deliveredAt: true },
    });

    if (probe.length < BLIND_SEND_PROBE) return false;
    // One arrival is proof the sender works. Nothing else matters.
    if (probe.some((row) => row.deliveredAt !== null)) return false;

    const deadline = new Date(now.getTime() - BLIND_SEND_GRACE_MS);
    return probe.every((row) => row.sentAt !== null && row.sentAt <= deadline);
  }

  /**
   * A send that did not happen.
   *
   * Three shapes, and they are genuinely different:
   *
   *   · **not on WhatsApp** — a fact about the number, not a fault. Skipped
   *     immediately, no retries, and it does NOT spend the daily quota:
   *     nothing was delivered to anybody.
   *   · **the device is not connected** — the campaign pauses itself. Marching
   *     four thousand recipients into `failed` because a phone lost its
   *     pairing at 2am is unrecoverable; a paused campaign is one button.
   *   · **anything else** — retried up to `MAX_ATTEMPTS`, then failed, and the
   *     run carries on. One bad number must not stop a campaign.
   */
  private async failed(
    campaign: MarketingCampaign,
    recipientId: string,
    attempts: number,
    error: unknown,
    now: Date,
    state: RunState,
  ): Promise<void> {
    const message = error instanceof Error ? error.message.slice(0, 300) : 'unknown error';

    /*
     * The NUMBER spent today's ceiling (every sender together — see
     * `device-ceiling.ts`). Nothing was sent and nothing is wrong with the
     * recipient, so no attempt is spent: the campaign simply waits for
     * tomorrow's window. Not a pause — it resumes on its own.
     */
    if (error instanceof DeviceCeilingError) {
      await this.prisma.marketingCampaign.update({
        where: { id: campaign.id },
        data: { nextSendAt: error.resumesAt, ...state },
      });
      this.logger.warn(
        { campaign: campaign.id, limit: error.limit, resumesAt: error.resumesAt },
        'campaign waiting — the number reached its daily ceiling',
      );
      return;
    }

    /*
     * WhatsApp has said this number may not start new chats right now, and
     * the sidecar refused to send into that (every attempt deepens it). A
     * campaign is nothing but new chats on a new number, so it PAUSES, with
     * the end time when WhatsApp gave one — and no recipient is consumed.
     */
    if (error instanceof WhatsappRestrictedError) {
      const until = error.until
        ? formatCopy(copy.marketing.waRestrictedUntil, { when: cairoWhen(error.until) })
        : '';
      await this.prisma.marketingCampaign.update({
        where: { id: campaign.id },
        data: {
          status: 'paused',
          nextSendAt: null,
          pausedReason: formatCopy(copy.marketing.waRestrictedPause, { until }),
        },
      });
      this.logger.error(
        { campaign: campaign.id, reason: error.reason, until: error.until },
        'campaign paused — WhatsApp is not allowing this number to start new chats',
      );
      return;
    }

    if (error instanceof NotOnWhatsAppError) {
      await this.settle(recipientId, { status: 'skipped', error: 'الرقم مش على واتساب' });
      await this.reschedule(campaign, new Date(now.getTime() + SKIP_DELAY_MS), state);
      return;
    }

    const device = await this.device.status();
    if (device.state !== 'connected') {
      await this.prisma.marketingCampaign.update({
        where: { id: campaign.id },
        data: {
          status: 'paused',
          nextSendAt: null,
          pausedReason: `اتوقفت لوحدها: جهاز الواتساب مش متوصّل (${device.state}). اربطه تاني وكمّل.`,
        },
      });
      this.logger.error(
        { campaign: campaign.id, device: device.state },
        'campaign paused — the WhatsApp device is not connected',
      );
      return;
    }

    const next = attempts + 1;
    await this.prisma.marketingRecipient.update({
      where: { id: recipientId },
      data: {
        attempts: next,
        error: message,
        ...(next >= MAX_ATTEMPTS ? { status: 'failed' as const } : {}),
      },
    });
    // A full gap even on a failure: retrying a refused message immediately is
    // exactly the pattern that turns one refusal into a block.
    const scheduled = nextSend(now, pacingOf(campaign), state, Math.random());
    await this.prisma.marketingCampaign.update({
      where: { id: campaign.id },
      // The counters do NOT advance — nothing reached anybody, so nothing was
      // spent from the day's allowance.
      data: { nextSendAt: scheduled.at },
    });
  }

  private settle(
    recipientId: string,
    data: { status: 'sent' | 'skipped'; sentAt?: Date; error?: string; messageId?: string | null },
  ): Promise<unknown> {
    return this.prisma.marketingRecipient.update({ where: { id: recipientId }, data });
  }

  private reschedule(campaign: MarketingCampaign, at: Date, state: RunState): Promise<unknown> {
    return this.prisma.marketingCampaign.update({
      where: { id: campaign.id },
      data: { nextSendAt: withinWindow(at, pacingOf(campaign)), ...state },
    });
  }
}

/** «الأربعاء ٢٨ أكتوبر، ١٠:٠٠ ص» — Cairo wall time, for a paused reason. */
function cairoWhen(at: Date): string {
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    timeZone: 'Africa/Cairo',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
  }).format(at);
}

function stateOf(campaign: MarketingCampaign): RunState {
  return {
    sentInBatch: campaign.sentInBatch,
    sentToday: campaign.sentToday,
    dayKey: campaign.dayKey,
  };
}

/**
 * When a campaign that may not send right now may send again.
 *
 * Two reasons it cannot, and they resolve to different times: outside the
 * window is "when the window opens", a spent daily cap is "tomorrow morning"
 * even if the window is still open for hours.
 */
function reopensAt(now: Date, pacing: Pacing, state: RunState): Date {
  if (state.sentToday >= pacing.dailyCap) {
    const today = cairoParts(now);
    const tomorrow = new Date(Date.UTC(today.year, today.month - 1, today.date + 1));
    return fromCairoWall(
      tomorrow.getUTCFullYear(),
      tomorrow.getUTCMonth() + 1,
      tomorrow.getUTCDate(),
      pacing.windowStartHour,
    );
  }
  return withinWindow(now, pacing);
}
