// The one file (alongside `./auth.config.ts` and `./auth.module.ts`) that
// imports `better-auth/api` directly. `better-auth` ships ESM-only; Jest's
// CJS loader can't `require()` it. No spec file imports this module —
// `LoginSecurityService`, `LoginThrottleService`, and the credential-check
// functions this wraps are all tested directly, without going through
// Better Auth at all. See Task 2's `guards/auth.guard.ts` for the same
// pattern applied to the session guard.
import { APIError, createAuthMiddleware } from 'better-auth/api';
import {
  emailIdentifier,
  phoneIdentifier,
  type CredentialLookup,
  type LoginIdentifier,
  type StoredCredential,
} from './credential-check.service';
import { DEVICE_LIMIT_ERROR, type DeviceLimitGate } from './device-limit';
import type { LoginSecurityService } from './login-security.service';
import { planFullNameCheck } from './full-name-check';
import { HUMAN_CHECK_HEADER, type HumanCheck } from './human-check';
import { isClosedOtpPath, planPhoneNormalization } from './phone-identity';
import { ipBucket } from '../common/throttle/request-identity';
import { readDeviceId } from '../modules/sessions/device-identity';
import type { PrismaClient } from '../generated/prisma/client';

/**
 * The one concrete `CredentialLookup` — reads the credential-provider
 * `Account` row (`providerId: 'credential'`, per Better Auth's own
 * `sign-up/email` route) for the `User` the identifier names. Returns `null`
 * for both "no such user" and "user exists but has no password credential
 * (OAuth-only account)" — both must be indistinguishable from the caller's
 * point of view, same principle as S1.
 */
export class PrismaCredentialLookup implements CredentialLookup {
  constructor(private readonly prisma: PrismaClient) {}

  async findCredential(identifier: LoginIdentifier): Promise<StoredCredential | null> {
    /**
     * Both columns are unique, so both are single-index reads — a phone login
     * costs exactly what an email login costs. `phoneNumber` is matched
     * byte-for-byte, which is only correct because the value was rewritten to
     * E.164 by `planPhoneNormalization` before reaching here.
     */
    const user =
      identifier.kind === 'email'
        ? await this.prisma.user.findUnique({ where: { email: identifier.value } })
        : await this.prisma.user.findUnique({ where: { phoneNumber: identifier.value } });
    if (!user) return null;

    const account = await this.prisma.account.findFirst({
      where: { userId: user.id, providerId: 'credential' },
    });
    if (!account?.password) return null;

    return { userId: user.id, passwordHash: account.password };
  }
}

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Client IP resolution, consistent with `app.set('trust proxy', 1)` in
 * `main.ts`. That setting tells Express to trust exactly one reverse-proxy
 * hop; the same assumption applies here even though this code runs inside
 * Better Auth's own request context rather than an Express handler (Better
 * Auth's hooks see the raw Fetch `Headers`, not Express's pre-computed
 * `req.ip`).
 *
 * Reads the `X-Forwarded-For` header and takes its LAST (right-most) entry.
 * With exactly one trusted hop, that entry is the one thing on the request
 * a spoofing client cannot control: the client's own `X-Forwarded-For`
 * header (if it sends one at all) only ever contributes entries to the
 * LEFT, because the trusted reverse proxy appends the address it actually
 * saw as the last, right-most entry before forwarding — it does not trust
 * or forward anything past that point. A client can put arbitrary junk in
 * the header it sends; it cannot make the proxy lie about who connected to
 * it. This mirrors Express's own algorithm for a numeric `trust proxy`
 * value (`proxy-addr`'s hop-counting from the socket backwards), applied
 * manually here because this file never sees the Express `req`/`res`.
 *
 * No `X-Forwarded-For` header at all (e.g. local dev with no reverse proxy
 * in front, or a direct connection) falls back to a constant rather than
 * throwing — there's no proxy hop to trust-derive from, but a stable
 * placeholder still keys correctly per-process for the throttle's purposes.
 */
export function resolveClientIp(headers: Headers | undefined): string {
  // Behind Cloudflare the right-most hop below is the Cloudflare EDGE, not the
  // student — so the IP half of the login throttle was one bucket per PoP.
  // `cf-connecting-ip` is the client, and cannot be forged now that the origin
  // admits only Cloudflare (see `clientIpFromRequest`). The hop logic stays for
  // local and CI, where there is no Cloudflare.
  const cf = headers?.get('cf-connecting-ip')?.trim();
  if (cf) return ipBucket(cf);

  const raw = headers?.get('x-forwarded-for');
  if (raw) {
    const hops = raw
      .split(',')
      .map((hop) => hop.trim())
      .filter(Boolean);
    const clientIp = hops.at(-1);
    if (clientIp) return clientIp;
  }
  return 'direct';
}

/**
 * S1-S4, wired into Better Auth's request lifecycle. Runs before Better
 * Auth's own `/sign-in/email` handler, decides the entire outcome itself,
 * and — on any failure — throws the generic `APIError` directly, so Better
 * Auth's own handler (and whatever field-specific message it would
 * otherwise produce) never runs for a failing attempt. On success, this
 * hook returns normally and lets Better Auth's own handler re-verify the
 * password and establish the session as usual.
 */
/**
 * Reads the ban state for a user id. A port rather than a Prisma call inline,
 * for the same reason `CredentialLookup` is one: the hook is not reachable
 * from a spec (see the file header), so anything with a decision in it has to
 * be injectable or it cannot be tested at all.
 */
export interface BannedAccountLookup {
  findBan(userId: string): Promise<{ reason: string | null } | null>;
}

export class PrismaBannedAccountLookup implements BannedAccountLookup {
  constructor(private readonly prisma: PrismaClient) {}

  async findBan(userId: string): Promise<{ reason: string | null } | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { bannedAt: true, bannedReason: true },
    });
    if (!user?.bannedAt) return null;
    return { reason: user.bannedReason };
  }
}

/** The code the web app matches on to render the Arabic «الحساب موقوف» screen. */
export const BANNED_ACCOUNT_ERROR = 'ACCOUNT_BANNED' as const;

/**
 * Does this number already have an account? A port for the same reason
 * `BannedAccountLookup` is one: this hook cannot be reached from a spec, so a
 * decision inside it has to be injectable or it is untestable.
 */
export interface RegisteredPhoneLookup {
  isTaken(phoneNumber: string): Promise<boolean>;
}

export class PrismaRegisteredPhoneLookup implements RegisteredPhoneLookup {
  constructor(private readonly prisma: PrismaClient) {}

  async isTaken(phoneNumber: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { phoneNumber },
      select: { id: true },
    });
    return user !== null;
  }
}

/**
 * «الرقم ده ليه حساب بالفعل» — the code the register form matches on.
 *
 * ## Why this one error is specific, when login's are all generic
 *
 * Every sign-IN failure on this platform answers with one message on purpose:
 * a distinguishable "no such account" turns the login form into a tool for
 * asking whether a given number is registered. That reasoning is sound and it
 * does NOT transfer to sign-UP, because a sign-up form answers the same
 * question no matter what it says. Refusing to create the account IS the
 * answer; keeping the wording vague hides it from the one person who cannot
 * work it out — the student who already has an account and is being told, over
 * and over, that «البيانات محتاجة مراجعة».
 *
 * Measured on production 2026-09-05: `+201224447156` — a real, already
 * registered number — got 422 `FAILED_TO_CREATE_USER`, which the web mapped to
 * a generic «مقدرناش نعمل الحساب. البيانات محتاجة مراجعة». Nothing on that
 * screen said the number was the problem, and nothing pointed at the login
 * page. A student in that state retries forever.
 *
 * So the trade is: sign-in stays silent, sign-up says which field and offers
 * the way out. That is the same call every product that does not want a
 * support queue makes.
 */
export const PHONE_TAKEN_ERROR = 'PHONE_ALREADY_REGISTERED' as const;

/** A name that fails `FullNameSchema` — the message says which rule. */
export const INVALID_FULL_NAME_ERROR = 'INVALID_FULL_NAME' as const;

/** Sign-up without a valid Turnstile token — see `./human-check`. */
export const HUMAN_CHECK_FAILED_ERROR = 'HUMAN_CHECK_FAILED' as const;

/**
 * Better Auth allows exactly ONE top-level `hooks.before` (see
 * `api/dispatch.mjs`'s `getHooks`: the option is a single function, registered
 * with a match-everything matcher). So the two things that have to happen
 * before a request reaches a handler — normalising the phone in the body, and
 * S1-S4 on the sign-in paths — are composed here rather than registered
 * separately.
 */
export function createAuthBeforeHook(
  loginSecurity: LoginSecurityService,
  bannedAccounts: BannedAccountLookup,
  registeredPhones: RegisteredPhoneLookup,
  deviceLimit: DeviceLimitGate,
  /** Null when the stack has no Turnstile secret — then sign-up is unchecked. */
  humanCheck: HumanCheck | null = null,
) {
  return createAuthMiddleware(async (ctx) => {
    // `disabledPaths` already 404s these at the router; this catches the same
    // endpoints reached by a path spelling that string compare misses, and any
    // server-side `auth.api.*` call. See `OTP_PATHS_WITHOUT_DELIVERY`.
    if (isClosedOtpPath(ctx.path)) {
      throw new APIError('NOT_FOUND');
    }

    // `image` is written by two things only: the avatar upload (our own
    // storage key) and Google sign-in (an https URL). `/update-user` accepted
    // any string, and the next avatar upload ARCHIVES whatever asset the old
    // value names (`ProfileService.setAvatar`) — so a student could set it to a
    // course cover's key and have the platform take the cover down.
    if (
      ctx.path === '/update-user' &&
      typeof ctx.body === 'object' &&
      ctx.body !== null &&
      'image' in ctx.body
    ) {
      throw new APIError('BAD_REQUEST', {
        code: 'IMAGE_NOT_EDITABLE',
        message: 'الصورة بتتغيّر من رفع صورة الحساب بس',
      });
    }

    /**
     * Phone normalisation runs FIRST and on every path, because sign-in reads
     * the value it produces and sign-up stores it. Returning a `context` from
     * a before-hook is how Better Auth lets a hook rewrite the request:
     * `runBeforeHooks` merges the returned `context` into the one the handler
     * receives. The body is spread whole rather than returning the single key,
     * since that merge is a deep merge over the object it is handed.
     */
    const plan = planPhoneNormalization(ctx.path, ctx.body);
    if (plan.action === 'reject') {
      throw new APIError('BAD_REQUEST', {
        code: 'INVALID_PHONE_NUMBER',
        message: plan.message,
      });
    }

    /**
     * The name, on sign-up and `/update-user` — «ثلاثي على الأقل», one script.
     * See `./full-name-check`. Checked before the phone lookup below because
     * it needs no database round trip.
     */
    const namePlan = planFullNameCheck(ctx.path, ctx.body);
    if (namePlan.action === 'reject') {
      throw new APIError('BAD_REQUEST', {
        code: INVALID_FULL_NAME_ERROR,
        message: namePlan.message,
      });
    }

    let normalizedPhone: string | null = null;
    let rewrite: { context: { body: Record<string, unknown> } } | undefined;
    if (plan.action === 'rewrite') {
      normalizedPhone = plan.phoneNumber;
      rewrite = {
        context: {
          body: {
            ...(ctx.body as Record<string, unknown>),
            phoneNumber: plan.phoneNumber,
            /**
             * Present only on a sign-up where the student gave no address.
             * `/sign-up/email` refuses a body that fails `z.email()` before
             * any hook or table definition is consulted, so this is what
             * lets an email-less registration reach the handler at all. It
             * carries the reserved `@phone.invalid` domain and
             * `databaseHooks.user.create.before` strips it off the row, so
             * it never reaches the database.
             */
            ...(plan.email ? { email: plan.email } : {}),
          },
        },
      };
    }
    if (namePlan.action === 'rewrite') {
      rewrite = {
        context: {
          body: {
            ...(rewrite?.context.body ?? (ctx.body as Record<string, unknown>)),
            name: namePlan.name,
          },
        },
      };
    }

    /**
     * SIGN-UP: refuse a number that already has an account, by name.
     *
     * Better Auth would refuse it anyway — `users.phone_number` is UNIQUE, and
     * the insert fails — but it surfaces as `FAILED_TO_CREATE_USER`, a code
     * that covers a unique violation, a hashing failure and a dead database
     * alike. The web app cannot tell those apart, so it says the same
     * unhelpful thing for all three. Catching it HERE is what turns the
     * commonest of the three into a sentence with an action in it.
     *
     * `normalizedPhone` and not the raw body: the column stores E.164, so
     * comparing anything else would miss «01224447156» against a stored
     * «+201224447156» and let the request fall through to the same opaque 422.
     *
     * ⚠️ Runs BEFORE the account exists, so it is not a race-free guarantee —
     * two simultaneous sign-ups on one number still end with the loser getting
     * `FAILED_TO_CREATE_USER`. That is correct: the UNIQUE index is the
     * guarantee and this is the message. Removing the index because of this
     * check would be the mistake.
     */
    /*
     * «مش روبوت» — before anything else on sign-up is looked up, including
     * whether the number is taken: that answer is a registered-phones oracle,
     * and it should cost a script a solved challenge per question too.
     */
    if (ctx.path === '/sign-up/email' && humanCheck) {
      const token = ctx.headers?.get(HUMAN_CHECK_HEADER);
      const ip = ctx.headers?.get('cf-connecting-ip')?.trim() || null;
      if (!(await humanCheck.verify(token, ip))) {
        throw new APIError('FORBIDDEN', {
          code: HUMAN_CHECK_FAILED_ERROR,
          message: 'human check failed',
        });
      }
    }

    if (ctx.path === '/sign-up/email' && normalizedPhone !== null) {
      if (await registeredPhones.isTaken(normalizedPhone)) {
        throw new APIError('UNPROCESSABLE_ENTITY', {
          code: PHONE_TAKEN_ERROR,
          message: 'هذا الرقم لديه حساب بالفعل',
        });
      }
    }

    const isEmailSignIn = ctx.path === '/sign-in/email';
    const isPhoneSignIn = ctx.path === '/sign-in/phone-number';
    if (!isEmailSignIn && !isPhoneSignIn) return rewrite;

    const body = ctx.body as { email?: unknown; password?: unknown } | undefined;
    const password = typeof body?.password === 'string' ? body.password : '';
    const ip = resolveClientIp(ctx.headers);

    /**
     * On the phone route, `normalizedPhone` is null only when the submitted
     * number could not be parsed at all. Falling back to the raw string keeps
     * that attempt on the ordinary failure path — it looks up nothing, fails
     * the verify against the dummy hash, and returns the same generic 401 —
     * rather than short-circuiting into a distinguishable "bad format" branch.
     */
    const identifier: LoginIdentifier = isPhoneSignIn
      ? phoneIdentifier(
          normalizedPhone ??
            (typeof (body as { phoneNumber?: unknown })?.phoneNumber === 'string'
              ? ((body as { phoneNumber: string }).phoneNumber as string)
              : ''),
        )
      : emailIdentifier(typeof body?.email === 'string' ? body.email : '');

    const result = await loginSecurity.evaluate(identifier, password, ip);

    if (result.delayMs > 0) {
      await sleep(result.delayMs);
    }

    if (result.outcome === 'failure') {
      throw new APIError('UNAUTHORIZED', result.responseBody);
    }

    /**
     * القفل — the one refusal this flow names before a password has verified,
     * and the reasoning for the exception is in `LoginSecurityService`'s
     * header rather than here, because it is a property of WHICH bucket
     * produced it: the identifier bucket fills identically for an address
     * that has no account, so «مقفول ١٠ دقايق» answers nothing about who is
     * registered. The account bucket, which does only exist for real
     * students, never reaches this branch — it is refused silently unless the
     * password verified first.
     *
     * 429 rather than 401 so the one distinguishable login response is not
     * hiding inside the status every other failure shares.
     */
    if (result.outcome === 'locked') {
      throw new APIError('TOO_MANY_REQUESTS', result.responseBody);
    }

    /**
     * حظر, checked ONLY after the password has been verified — and that
     * ordering is the entire security argument, not an implementation detail.
     *
     * S1 above spends this whole file making every failure byte-identical so
     * that an attacker cannot learn which emails exist. Announcing «this
     * account is banned» to anyone who merely TYPES the address would hand
     * back exactly that oracle, and would do it for the accounts most worth
     * probing for. Announcing it to someone who has just proved they hold the
     * password reveals nothing they did not already know.
     *
     * So a wrong password on a banned account is still the generic error, and
     * only the account's actual owner is told what happened.
     *
     * Telling them is the point. A banned student who gets «بيانات الدخول غلط»
     * retypes their password, trips the progressive delay in
     * `login-throttle.service`, waits 30 seconds, tries again, and eventually
     * messages the instructor — who then has to work out that the account he
     * banned last week is the one being asked about. One clear sentence here
     * removes all of that.
     *
     * `FORBIDDEN` and not `UNAUTHORIZED`: the credentials were right. The
     * account is what is refused.
     *
     * ⚠️ This is the friendly half, not the enforcing half. It covers the two
     * sign-in routes and nothing else — sign-up and Google never reach it. The
     * control that actually holds is `databaseHooks.session.create.before` in
     * `auth.config.ts`, which refuses the session write on every path.
     * Deleting this block degrades the message; deleting that one removes the
     * ban.
     */
    if (result.userId) {
      const ban = await bannedAccounts.findBan(result.userId);
      if (ban) {
        throw new APIError('FORBIDDEN', {
          code: BANNED_ACCOUNT_ERROR,
          message: 'This account has been suspended',
          reason: ban.reason,
        });
      }

      /**
       * حد الأجهزة — the friendly half, exactly as حظر is split, and for the
       * identical reason.
       *
       * The control that actually HOLDS is
       * `databaseHooks.session.create.before` in `auth.config.ts`: it covers
       * sign-up and Google as well, and it can only answer «Failed to create
       * session». This block covers the two sign-in routes and turns that into
       * a sentence with a way out in it — «الحساب مفتوح على كل الأجهزة المسموح بيها»
       * plus the instructor's WhatsApp link, which the WEB attaches from
       * `settings.contact.whatsapp`. The number is never written into an API
       * message: it differs per stack, and a literal here would be a tenant
       * leak the identity guard would catch.
       *
       * After the password has verified, like the ban above — otherwise the
       * login box would answer "does this account exist and is it in use",
       * which is a better oracle than the one S1 closes.
       *
       * Both halves ask the same gate with the same three arguments, so they
       * cannot disagree. The user agent comes off the request headers here and
       * off the session row there; Better Auth copies one to the other
       * (`internal-adapter.mjs`: `userAgent: headers?.get("user-agent")`), so
       * they are the same string. The device id is read off the same
       * request's cookie in both (`readDeviceId`).
       *
       * `check` rather than `admits` so `limit` is THIS account's — its own
       * `users.max_devices` when the instructor raised it, not the default.
       */
      const decision = await deviceLimit.check(
        result.userId,
        ctx.headers?.get('user-agent'),
        readDeviceId(ctx.headers?.get('cookie')),
      );
      if (!decision.admitted) {
        throw new APIError('FORBIDDEN', {
          code: DEVICE_LIMIT_ERROR,
          message: 'Device limit reached for this account',
          limit: decision.limit,
        });
      }
    }

    /**
     * Load-bearing on the phone route. Better Auth's own `/sign-in/phone-number`
     * handler runs AFTER this hook and does its own lookup by exact string; if
     * the rewritten body were dropped here, the handler would re-read the raw
     * `01012345678` the student typed, find nothing, and 401 a student whose
     * password this hook just confirmed was correct.
     */
    return rewrite;
  });
}
