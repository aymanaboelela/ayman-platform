import { z } from '@ayman/contracts/zod';

/**
 * «رابط دخول» — a one-time sign-in link a student gets on WhatsApp.
 *
 * ## Why this exists
 *
 * Until 2026-12-04 the browser cookie never rolled: sessions slid forward in
 * the database, but the cookie kept the 90-day Max-Age it was set with at
 * sign-in (see `refreshSessionCookie` in `apps/web/proxy.ts`). A student who
 * signed in before the fix and has not opened the platform since carries that
 * old cookie, and on day 90 the browser drops it while the session row is
 * still valid. Almost none of them know their password — they signed up once
 * and never needed it — so «you were signed out» is, for them, «the platform
 * is gone». The link puts them back in without a password.
 *
 * It is bug recovery, not a feature: no flag, every stack.
 *
 * ## The token
 *
 * 32 random bytes, base64url. Only its SHA-256 is stored (a `verifications`
 * row, see `apps/api/src/auth/login-link.ts`), bound to one user id, burned on
 * first open, dead after `LOGIN_LINK_TTL_SECONDS`. The admin API never returns
 * it: it goes straight from the server to the student's WhatsApp, so no staff
 * member ever holds a working credential for a student's account.
 */

/** Opened by the browser, so it lives under Better Auth's base path. */
export const LOGIN_LINK_PATH = '/api/auth/login-link';

/** A week: long enough for a student who reads WhatsApp on Friday. */
export const LOGIN_LINK_TTL_SECONDS = 7 * 24 * 60 * 60;

/** Never two links to the same student inside this window — single or bulk. */
export const LOGIN_LINK_RESEND_GAP_HOURS = 24;

/**
 * When the rolling-cookie fix reached production (#854). A session last used
 * before this still carries the browser cookie it was signed in with.
 */
export const LOGIN_LINK_COOKIE_FIX_AT = '2026-12-04T18:30:00Z';

/** The Max-Age every pre-fix cookie was set with. */
export const LOGIN_LINK_OLD_COOKIE_DAYS = 90;

/** Where a refused link lands — the login page reads `?link=` and explains. */
export const LOGIN_LINK_REFUSED_QUERY = 'link';
export const LoginLinkRefusalSchema = z.enum(['used', 'expired', 'invalid', 'blocked']);
export type LoginLinkRefusal = z.infer<typeof LoginLinkRefusalSchema>;

/** What sending one link came to. Never carries the token. */
export const LoginLinkSendResultSchema = z.object({
  status: z.enum([
    'sent',
    /** A link already went to this student inside the resend gap. */
    'recent',
    /** No linked WhatsApp number, or it is over its ceiling right now. */
    'unavailable',
    'no_phone',
    'banned',
    'not_student',
    /** The account's current number asked to stop messages (`marketing_opt_outs`). */
    'opted_out',
  ]),
  /** When the last link went out — set on `recent`. */
  lastSentAt: z.string().nullable().optional(),
});
export type LoginLinkSendResult = z.infer<typeof LoginLinkSendResultSchema>;

export const LOGGED_OUT_WITHIN_DAYS_MAX = 60;

export const LoggedOutQuerySchema = z
  .object({
    /** Also list students whose old cookie dies within this many days. */
    withinDays: z.coerce.number().int().min(0).max(LOGGED_OUT_WITHIN_DAYS_MAX).default(3),
  })
  .strict();
export type LoggedOutQuery = z.infer<typeof LoggedOutQuerySchema>;

export const LoggedOutStudentSchema = z.object({
  userId: z.string(),
  name: z.string(),
  phone: z.string(),
  /** Earliest moment one of their old cookies died (or will die). ISO. */
  cookieEndsAt: z.string(),
  /** Last time any of their sessions was used. ISO. */
  lastSeenAt: z.string(),
  /** Last login link sent to them, if any. ISO. */
  lastLinkAt: z.string().nullable(),
});
export type LoggedOutStudent = z.infer<typeof LoggedOutStudentSchema>;

export const LoggedOutListSchema = z.object({
  /** Already past their 90-day mark. */
  expired: z.number().int(),
  /** Mark is still ahead, within `withinDays`. */
  upcoming: z.number().int(),
  /** Of all listed, how many got a link inside the resend gap. */
  recentlyLinked: z.number().int(),
  rows: z.array(LoggedOutStudentSchema),
});
export type LoggedOutList = z.infer<typeof LoggedOutListSchema>;

export const LoginLinkBulkSchema = z
  .object({
    withinDays: z.number().int().min(0).max(LOGGED_OUT_WITHIN_DAYS_MAX),
  })
  .strict();
export type LoginLinkBulk = z.infer<typeof LoginLinkBulkSchema>;

export const LoginLinkBulkResultSchema = z.object({
  /** The paced campaign carrying the sends — `null` when nobody was due. */
  campaignId: z.string().nullable(),
  queued: z.number().int(),
  /** Skipped because a link went out inside the resend gap. */
  skippedRecent: z.number().int(),
});
export type LoginLinkBulkResult = z.infer<typeof LoginLinkBulkResultSchema>;
