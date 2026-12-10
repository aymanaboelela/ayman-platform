import { Injectable, Logger } from '@nestjs/common';
import {
  LOGIN_LINK_COOKIE_FIX_AT,
  LOGIN_LINK_OLD_COOKIE_DAYS,
  LOGIN_LINK_RESEND_GAP_HOURS,
  type LoggedOutList,
  type LoginLinkBulkResult,
  type LoginLinkSendResult,
} from '@ayman/contracts/admin/login-link';
import { loginLinkCopy } from '@ayman/contracts/copy/login-link';
import { formatCopy } from '@ayman/contracts/format';
import { EMPTY_AUDIENCE } from '@ayman/contracts/marketing/campaign';
import { DEFAULT_PACING, withinWindow } from '@ayman/contracts/marketing/pacing';
import { AuditService } from '../../audit/audit.service';
import { asLoginLinkStore, LOGIN_LINK_LIVE, LOGIN_LINK_USED } from '../../auth/login-link';
import { loadEnv } from '../../config/env';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { WhatsappDeviceService } from '../marketing/whatsapp-device.service';
import { mintLoginLinkMessage, revokeUnsentLoginLink } from './login-link-message';

const DAY_MS = 86_400_000;
/** One screen, one campaign: more than this is a query to narrow, not a list. */
const LIST_CAP = 5000;

interface LoggedOutRow {
  user_id: string;
  name: string;
  phone: string;
  cookie_ends_at: Date;
  last_seen_at: Date;
  last_link_at: Date | null;
}

/**
 * «رابط دخول» on the admin side: one link from a student's page, the list of
 * students the old cookie signed out («اتعملهم خروج»), and the bulk send.
 * The token logic is `auth/login-link.ts`; the endpoint that opens a link is
 * `auth/login-link.plugin.ts`.
 *
 * ⚠️ Nothing here ever returns a token. It is minted and handed straight to
 * WhatsApp, so the staff member who pressed the button never holds a working
 * way into the student's account.
 */
@Injectable()
export class LoginLinkService {
  private readonly logger = new Logger(LoginLinkService.name);
  private readonly appUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly device: WhatsappDeviceService,
    private readonly audit: AuditService,
  ) {
    this.appUrl = loadEnv(process.env).APP_URL;
  }

  /** «ابعت رابط دخول» on one student. */
  async sendOne(userId: string, actorUserId: string, now = new Date()): Promise<LoginLinkSendResult> {
    // Checked BEFORE minting: a link must never exist for a send that cannot happen.
    if (!this.device.enabled || (await this.device.status()).state !== 'connected') {
      return { status: 'unavailable' };
    }

    const store = asLoginLinkStore(this.prisma);
    const minted = await mintLoginLinkMessage({
      prisma: store,
      audit: this.audit,
      appUrl: this.appUrl,
      userId,
      actorUserId,
      via: 'single',
      now,
    });
    if (!minted.ok) {
      const { result } = minted;
      return result.status === 'recent'
        ? { status: 'recent', lastSentAt: result.lastSentAt.toISOString() }
        : { status: result.status };
    }

    try {
      await this.device.send({ phone: minted.phone, text: minted.text, source: 'login_link' });
    } catch (error) {
      // The number's ceiling, a dropped socket — either way nothing reached
      // the student, so the link goes and the button can be pressed again.
      await revokeUnsentLoginLink(store, minted.rowId);
      this.logger.warn({ err: error instanceof Error ? error.name : 'unknown', userId }, 'login link not delivered');
      return { status: 'unavailable' };
    }
    return { status: 'sent' };
  }

  /**
   * «اتعملهم خروج» — students holding a still-valid session row that was last
   * used before the rolling-cookie fix, whose old 90-day cookie has died or
   * dies within `withinDays`, and who have no session used since the fix (a
   * student with one working device is not signed out — they have a cookie).
   *
   * The 90-day mark is counted from the session's `created_at`: before the
   * fix the cookie was written at sign-in and never again.
   */
  async loggedOut(withinDays: number, now = new Date()): Promise<LoggedOutList> {
    const cutoff = new Date(LOGIN_LINK_COOKIE_FIX_AT);
    const horizon = new Date(now.getTime() + withinDays * DAY_MS);
    const oldCookie = Prisma.raw(`interval '${LOGIN_LINK_OLD_COOKIE_DAYS} days'`);

    const rows = await this.prisma.$queryRaw<LoggedOutRow[]>`
      WITH at_risk AS (
        SELECT s.user_id,
               min(s.created_at + ${oldCookie}) AS cookie_ends_at,
               max(s.updated_at) AS last_seen_at
        FROM app.sessions s
        WHERE s.expires_at > ${now}
          AND s.updated_at < ${cutoff}
          AND s.created_at < ${cutoff}
        GROUP BY s.user_id
      )
      SELECT u.id AS user_id, u.name, u.phone_number AS phone,
             r.cookie_ends_at, r.last_seen_at,
             (SELECT max(v.created_at) FROM app.verifications v
               WHERE v.identifier IN (${LOGIN_LINK_LIVE}, ${LOGIN_LINK_USED}) AND v.value = u.id) AS last_link_at
      FROM at_risk r
      JOIN app.users u ON u.id = r.user_id
      WHERE u.role = 'student'
        AND u.banned_at IS NULL
        AND u.phone_number IS NOT NULL
        AND r.cookie_ends_at <= ${horizon}
        AND NOT EXISTS (
          SELECT 1 FROM app.sessions f
          WHERE f.user_id = u.id AND f.expires_at > ${now}
            AND (f.updated_at >= ${cutoff} OR f.created_at >= ${cutoff})
        )
      ORDER BY r.cookie_ends_at ASC, u.id ASC
      LIMIT ${LIST_CAP}
    `;

    const gapStart = now.getTime() - LOGIN_LINK_RESEND_GAP_HOURS * 3600_000;
    let expired = 0;
    let recentlyLinked = 0;
    for (const row of rows) {
      if (row.cookie_ends_at.getTime() <= now.getTime()) expired += 1;
      if (row.last_link_at && row.last_link_at.getTime() > gapStart) recentlyLinked += 1;
    }
    return {
      expired,
      upcoming: rows.length - expired,
      recentlyLinked,
      rows: rows.map((row) => ({
        userId: row.user_id,
        name: row.name,
        phone: row.phone,
        cookieEndsAt: row.cookie_ends_at.toISOString(),
        lastSeenAt: row.last_seen_at.toISOString(),
        lastLinkAt: row.last_link_at?.toISOString() ?? null,
      })),
    };
  }

  /**
   * The bulk send, as an ordinary paced campaign with `loginLink: true`: the
   * campaign runner already knows how to send to thousands without getting
   * the number banned (window, gaps, batch pauses, daily cap, opt-outs, the
   * blind-send pause), and the campaigns screen already shows progress and
   * has «وقّف». The runner mints each recipient's link at the moment it sends
   * (`CampaignRunner.loginLinkText`), so a link's week starts when it arrives,
   * and the 24-hour gap is checked again per send.
   */
  async startBulk(withinDays: number, actorUserId: string, now = new Date()): Promise<LoginLinkBulkResult> {
    const list = await this.loggedOut(withinDays, now);
    const gapStart = now.getTime() - LOGIN_LINK_RESEND_GAP_HOURS * 3600_000;

    // Students already waiting in an unfinished login-link campaign stay in it.
    const queuedElsewhere = new Set(
      (
        await this.prisma.marketingRecipient.findMany({
          where: {
            status: 'pending',
            userId: { in: list.rows.map((row) => row.userId) },
            campaign: { loginLink: true, status: { in: ['draft', 'running', 'paused'] } },
          },
          select: { userId: true },
        })
      ).map((row) => row.userId),
    );

    const due = list.rows.filter(
      (row) => !(row.lastLinkAt && new Date(row.lastLinkAt).getTime() > gapStart) && !queuedElsewhere.has(row.userId),
    );
    const skippedRecent = list.rows.length - due.length;
    if (due.length === 0) return { campaignId: null, queued: 0, skippedRecent };

    const date = now.toISOString().slice(0, 10);
    const campaign = await this.prisma.$transaction(async (tx) => {
      const created = await tx.marketingCampaign.create({
        data: {
          name: formatCopy(loginLinkCopy.admin.campaignName, { date }).slice(0, 120),
          // Shown on the campaigns screen only — the runner renders each
          // recipient's own message with their own link.
          body: loginLinkCopy.message,
          audience: EMPTY_AUDIENCE as unknown as Prisma.InputJsonValue,
          channel: 'whatsapp',
          loginLink: true,
          status: 'running',
          nextSendAt: withinWindow(now, DEFAULT_PACING),
          startedAt: now,
          createdById: actorUserId,
          ...DEFAULT_PACING,
        },
      });
      await tx.marketingRecipient.createMany({
        data: due.map((row, index) => ({
          campaignId: created.id,
          phone: row.phone.slice(0, 20),
          name: row.name,
          userId: row.userId,
          position: index,
        })),
        skipDuplicates: true,
      });
      return created;
    });

    await this.audit.record({
      action: 'campaign:create',
      resourceType: 'marketing_campaign',
      resourceId: campaign.id,
      outcome: 'success',
      actorUserId,
      metadata: { name: campaign.name, recipients: due.length, loginLink: true, withinDays, skippedRecent },
    });

    return { campaignId: campaign.id, queued: due.length, skippedRecent };
  }
}
