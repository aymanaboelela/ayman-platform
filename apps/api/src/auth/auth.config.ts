// Better Auth is wired here as a plain module-level singleton rather than a
// Nest provider — `@thallesp/nestjs-better-auth`'s `AuthModule.forRoot({ auth })`
// (mounted in Task 2) needs the fully-configured instance synchronously at
// import time, before Nest's DI container exists. Everything below was
// checked against the better-auth docs/source via context7
// (`/better-auth/better-auth`, matched against v1.6.23 — the closest indexed
// version to the pinned 1.6.25) rather than written from memory; see the
// inline notes for what was verified and what differed from the plan's
// assumptions.
import { isPlaceholderEmail, normalizeEgyptianPhone } from '@ayman/contracts/phone';
import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { prismaAdapter } from 'better-auth/adapters/prisma';
// The NARROW subpath, never the `better-auth/plugins` barrel. Same class of
// hazard as this repo's contracts root barrel: the barrel pulls in every
// plugin's module-evaluation side effects for the one we use.
import { bearer } from 'better-auth/plugins/bearer';
import { phoneNumber } from 'better-auth/plugins/phone-number';
import { importPKCS8, SignJWT } from 'jose';
import { loadEnv } from '../config/env';
import { PrismaClient } from '../generated/prisma/client';
import { cookieHeaderOf, readDeviceId } from '../modules/sessions/device-identity';
import { SessionDeviceService } from '../modules/sessions/session-device.service';
import { ARGON2_OPTIONS } from './argon2-options';
import { createDeviceLimitGate } from './device-limit';
import {
  PrismaBannedAccountLookup,
  PrismaRegisteredPhoneLookup,
  PrismaCredentialLookup,
  createAuthBeforeHook,
} from './login-security.hook';
import { LoginSecurityService } from './login-security.service';
import { loginThrottle } from './login-throttle.instance';
import { createTurnstileCheck } from './human-check';
import { OTP_PATHS_WITHOUT_DELIVERY } from './phone-identity';
import { ownerSignIn } from './owner-sign-in.plugin';
import { loginLink } from './login-link.plugin';
import { AuditService } from '../audit/audit.service';
import { IS_AYMAN } from '../common/tenant';
import { attributeSignup } from '../modules/referrals/referral-attribution';

const env = loadEnv(process.env);
const isProduction = env.NODE_ENV === 'production';

// A second PrismaClient, independent of Nest-managed `PrismaService`, for
// the same reason as above: this file has no DI container to pull one from.
// Same adapter-pg + DATABASE_URL as PrismaService, so this still only ever
// connects as `ayman_runtime` (DML only, never DDL).
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
});

// ── Argon2id, explicit parameters (Plan 2 Global Constraint #7) ───────────
// Verified via context7: better-auth's own docs
// (docs/content/docs/authentication/email-password.mdx) confirm the
// *default* algorithm is scrypt, not argon2 — "Better Auth uses `scrypt` to
// hash passwords... OWASP recommends `scrypt` if `argon2id` is not
// available." The override point is `emailAndPassword.password.{hash,verify}`
// (packages/core/src/types/init-options.ts), unchanged in shape since at
// least 1.2.9 through the 1.6.x line indexed by context7, so accepting the
// library default was never an option here — it had to be overridden
// explicitly, which is what the plan requires anyway.
//
// The docs' own override example hashes with `@node-rs/argon2`; this repo
// pins the `argon2` (node-argon2) package instead per the plan's tech stack,
// which has a different (Promise-based, no explicit `outputLen`) API —
// verified separately against context7's `/ranisalt/node-argon2` docs rather
// than assumed to match `@node-rs/argon2`'s shape.
//
// `ARGON2_OPTIONS` now lives in `./argon2-options` — shared with
// `./credential-check.service`'s dummy hash (Task 3, S2) so the two can never
// drift to different costs.

// ── Task 3: login hardening (S1-S4, S7) ────────────────────────────────────
// `LoginThrottleService` (email-keyed attempt/lock bookkeeping, S3+S4) and
// `LoginSecurityService` (S1+S2: one Argon2 verify per attempt, against the
// real hash or a precomputed dummy of identical cost) are pure, DB/ESM-free
// classes — see their own files for why. `PrismaCredentialLookup` is the one
// concrete adapter that touches Prisma; `createLoginSecurityHook` is the one
// place that touches `better-auth/api` (`createAuthMiddleware`/`APIError`),
// so this file stays the only import boundary, same as Task 2's guard.
// The ledger itself is NOT constructed here — `./login-throttle.instance`
// owns the one instance, because the admin «تعيين كلمة سر جديدة» path has to
// clear a student's soft lock and cannot import this file to reach it (ESM).
const credentialLookup = new PrismaCredentialLookup(prisma);
const loginSecurityService = new LoginSecurityService(loginThrottle, credentialLookup);
// حظر — read only AFTER a password verifies, so the ban is never an
// account-enumeration oracle. See the block in `createLoginSecurityHook`.
const bannedAccountLookup = new PrismaBannedAccountLookup(prisma);
const registeredPhoneLookup = new PrismaRegisteredPhoneLookup(prisma);

// ── Task 7: أجهزتي (sessions/devices) ──────────────────────────────────────
// Same pattern as the three services above: constructed directly against
// this file's own raw `PrismaClient`, since there's no Nest container here.
// `SessionsModule` builds a second instance of the same class via Nest DI
// (its own `PrismaService`) for the controller side — see that module's
// comment for why one class can be constructed both ways.
const sessionDeviceService = new SessionDeviceService(prisma);

// ── حد الأجهزة: «آخره two devices» ─────────────────────────────────────────
// Gated on `sessions.enforceDeviceLimit`, which the gate reads through Prisma
// and caches for 30s — `FlagsService` is a Nest provider and this file has no
// injector, the same constraint `login-throttle.instance.ts` records. Off by
// declaration, so nothing changes on any stack until an instructor switches it
// on from the flags screen.
const deviceLimitGate = createDeviceLimitGate(prisma);

/**
 * Generates Apple's `client_secret`: a short-lived ES256 JWT signed with the
 * private key from the Apple Developer portal, per
 * docs/content/docs/authentication/apple.mdx. Apple does not accept a static
 * client secret — max validity is 6 months, so this must be regenerated
 * per-request rather than read from an env var. Only called when all four
 * Apple env vars are present (see `socialProviders` below).
 */
async function generateAppleClientSecret(
  clientId: string,
  teamId: string,
  keyId: string,
  privateKey: string,
): Promise<string> {
  const key = await importPKCS8(privateKey, 'ES256');
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: 'ES256', kid: keyId })
    .setIssuer(teamId)
    .setSubject(clientId)
    .setAudience('https://appleid.apple.com')
    .setIssuedAt(now)
    .setExpirationTime(now + 180 * 24 * 60 * 60) // Apple's own 6-month ceiling
    .sign(key);
}

// ── Cookies: httpOnly + Secure + SameSite=Lax + __Host- (S8, amended) ─────
// S8 as written said `SameSite=Strict`; it is `Lax` here, because `Strict`
// silently breaks the Google OAuth return trip. The reasoning, and why S9's
// CSRF defence does not depend on the difference, is on the `sameSite` line
// itself further down rather than duplicated here.
// Verified via context7 against better-auth's cookie factory
// (packages/better-auth/src/cookies/index.ts): Better Auth only automates
// the `__Secure-` prefix (via `advanced.useSecureCookies`) — the source
// comment there says outright that `__Host-` is *not* wired up by the
// session cookie factory, even though the prefix constant exists in the
// codebase. This is a real gap versus the plan's assumption that
// `advanced.cookiePrefix` + attributes alone would produce a `__Host-`
// cookie.
//
// Worked around by disabling the automatic prefix (`useSecureCookies:
// false`, so the library prepends nothing) and setting the session cookie's
// *name* to the literal `__Host-` string ourselves, while still forcing
// `secure: true` on that cookie's attributes directly (attribute overrides
// are applied after the useSecureCookies-derived default, so this doesn't
// depend on the prefix flag). Path is left at Better Auth's default `/` and
// no `domain` attribute is ever set — both are hard requirements of the
// `__Host-` prefix, and setting a domain would silently break it.
//
// `__Host-` requires the `Secure` attribute, which in turn requires a
// "potentially trustworthy" origin. Chrome and Firefox special-case
// `http://localhost` as trustworthy and will accept the cookie; Safari does
// not reliably do the same. Rather than ship a cookie that silently fails
// to be set in one major dev browser, the prefix (and the `secure`
// attribute) is applied in production only — development gets a plain,
// still-httpOnly/SameSite=Lax cookie without a scheme requirement.
// 400 days: the longest Max-Age Chrome will store (it clamps anything longer
// to 400 days), and the owner's call on 2026-12-05 — «مش عاوز التوكن يطلع
// خالص». With the proxy re-issuing the cookie on every confirmed visit
// (`refreshSessionCookie` in `apps/web/proxy.ts`), a student is signed out only
// after 400 days without opening the site. Must equal
// `SESSION_COOKIE_MAX_AGE` there.
const SESSION_SECONDS = 60 * 60 * 24 * 400;

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  basePath: '/api/auth',
  // Better Auth's own origin check (separate from CORS — none is configured
  // anywhere, see main.ts) rejects any request whose `Origin` header isn't
  // `baseURL` itself by default. The browser always talks to the WEB origin
  // (`APP_URL`, :3200); Next's rewrite forwards the request to this API
  // server-side but preserves the original `Origin` header, so without this
  // the check fails every real browser sign-up/sign-in with "Invalid
  // origin" even though the request never left same-origin from the
  // browser's point of view. `env.ts`'s own comment on `APP_URL` already
  // named this as the intended use ("Better Auth reads this for
  // trusted-origin/cookie config") — this was the missing wiring.
  trustedOrigins: [env.APP_URL],

  // The phone plugin's OTP routes store a real code even though `sendOTP`
  // refuses to send one — see `OTP_PATHS_WITHOUT_DELIVERY` for how that became
  // a password-less way into an account, and why the before-hook checks too.
  disabledPaths: [...OTP_PATHS_WITHOUT_DELIVERY],

  // Better Auth's defaults (on in production only, per-process memory store)
  // with one rule changed. The stock sign-up rule is 3 per 10 s with nothing
  // above it — ~26,000 accounts a day from one address. 20 an hour replaces it
  // (a custom rule overrides the stock one, it does not stack), which still
  // lets a centre register a room of students over its wifi one after another.
  // Memory, not Redis, on purpose: Redis is the throttler's fail-closed store,
  // and sign-in must not stop working the moment it blips; a deploy resetting
  // these counters costs nothing. Only meaningful now that the key is the real
  // client — see `advanced.ipAddress` below.
  rateLimit: {
    customRules: {
      '/sign-up/email': { window: 60 * 60, max: 20 },
      // «رابط دخول» — a real student opens one link, maybe twice. Tokens are
      // 256 random bits, so this is not what keeps them unguessable; it caps
      // the refusal log and audit rows a script can make one address write.
      '/login-link': { window: 60, max: 10 },
    },
  },

  database: prismaAdapter(prisma, { provider: 'postgresql' }),

  emailAndPassword: {
    enabled: true,
    password: {
      hash: (password) => argon2.hash(password, ARGON2_OPTIONS),
      verify: ({ hash, password }) => argon2.verify(hash, password),
    },
  },

  // ── Session lifetime ───────────────────────────────────────────────────
  // Better Auth's default is 7 days, which this file previously accepted by
  // saying nothing — so a student away for a week signed in again, every week.
  // 400 days (was 90 until 2026-12-05), rolling: `updateAge` extends a session that gets used, so anyone
  // who opens the platform at least once a term signs in exactly once
  // (`2026-08-03-login-gated-content-design.md` §7). `expiresIn` drives both
  // the session row's expiry and the cookie's Max-Age.
  //
  // `updateAge` bounds the refresh to one WRITE per day per session rather
  // than one per request — without it, rolling expiry means a session-table
  // update on every single authenticated request.
  //
  // ⚠️ `session.cookieCache` is deliberately ABSENT, and enabling it is a
  // security regression, not a performance win. It lets the API trust a signed
  // cookie for its TTL without reading the session row — which is exactly what
  // makes a device revoke stop being immediate. The operator's «سجّل خروج» on
  // a student's admin page (`DELETE /api/admin/students/:id/sessions/:device`)
  // is how a lost phone is cut off; it would keep working for the length of
  // the cache window. One indexed
  // primary-key read per request is not this platform's bottleneck, and trading
  // a live security control for it is not the trade to make. Decided
  // explicitly — see §3.4 of the design.
  session: {
    expiresIn: SESSION_SECONDS,
    updateAge: 60 * 60 * 24,
  },

  // ── S6 + S7: account linking ───────────────────────────────────────────
  // S6 (accounts keyed on (providerId, accountId), never email) is enforced
  // by Better Auth's own internal-adapter writes (`providerId: 'credential'`
  // / `providerId: 'google'`, `accountId` = the provider's own user id) plus
  // the DB-level `@@unique([providerId, accountId])` constraint on `Account`
  // in `prisma/schema.prisma` — nothing in this file keys anything on email.
  //
  // S7 (never auto-link an OAuth account to an existing local account when
  // the provider reports `email_verified: false`) — verified via context7
  // against the actual source, not the docs prose, because Task 1 flagged
  // `accountLinking.requireLocalEmailVerified` as `@deprecated` in this
  // version:
  //   - `packages/better-auth/src/api/routes/callback.ts` — the OAuth
  //     callback route itself rejects the link outright when
  //     `!isTrustedProvider && !userInfo.emailVerified`, *before* any
  //     `requireLocalEmailVerified` logic runs. `isTrustedProvider` is
  //     `account.accountLinking.trustedProviders.includes(provider.id)`.
  //   - `packages/better-auth/src/oauth2/link-account.ts` — the deeper
  //     implicit-linking gate repeats the identical
  //     `!isTrustedProvider && !userInfo.emailVerified` check as one of
  //     several OR'd conditions that deny the link.
  //   So the primitive that actually closes S7 is `isTrustedProvider`, not
  //   the deprecated flag — deprecation only affects the *separate*,
  //   stricter, already-`true`-by-default check on the *local* user's own
  //   `emailVerified`. `trustedProviders` is set to `[]` explicitly below
  //   (rather than left at its own default, which also happens to be `[]`)
  //   so this stays true even if a future Better Auth version changes that
  //   default — neither `google` nor `apple` is ever exempted from the
  //   provider-reported `email_verified` check.
  //   Not independently verifiable end-to-end without a real Google OAuth
  //   round-trip (same limitation Task 1 recorded for Apple); this is
  //   confirmed by reading the gate's actual source condition via context7,
  //   not by driving a live provider flow.
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: [],
    },
  },

  // `role` drives Task 2's authorization guard (role -> permission map, never
  // role equality checks). `input: false` is load-bearing: it stops
  // sign-up/update-user payloads from ever setting it, so a client POSTing
  // `{ role: 'admin' }` to `/api/auth/sign-up/email` is silently ignored by
  // Better Auth itself, on top of whatever DTO whitelisting Task 4 adds.
  // Without this block, `role` would be a plain unrecognised column that
  // Better Auth strips from the session's `user` object entirely — the guard
  // needs it to come back from `getSession()`.
  user: {
    additionalFields: {
      role: {
        type: ['admin', 'owner', 'student', 'designer', 'video_editor', 'center_manager'],
        required: false,
        defaultValue: 'student',
        input: false,
      },
      /**
       * Re-declares a CORE field, which is unusual — every other entry here
       * adds a new one. It works because `getAuthTables` builds the user table
       * as `{ ...coreFields, ...user?.fields, ...options.user?.additionalFields }`
       * (`@better-auth/core/dist/db/get-tables.mjs`), so this object replaces
       * the built-in `email` definition outright rather than merging into it.
       *
       * That is the ONLY supported way to make the address optional in 1.6.25:
       * the core block hardcodes `required: true`, and `user.fields.email`
       * only renames the column (its value type is `string`, so it cannot
       * carry attributes).
       *
       * Every property below has to be restated, because this is a
       * replacement. Dropping `unique` would silently remove
       * `users_email_key`'s meaning from Better Auth's point of view; dropping
       * `sortable` would break admin sorting. Only `required` actually
       * changes.
       *
       * What this does NOT do is get past `/sign-up/email`'s own
       * `z.email().safeParse(email)` gate, which runs in the route handler
       * before any table definition is consulted and has no config switch.
       * `createAuthBeforeHook` covers that half — see the pair of hooks there
       * and in `databaseHooks.user.create` below.
       */
      email: {
        type: 'string',
        required: false,
        unique: true,
        sortable: true,
      },
    },
  },

  // Registered conditionally so a missing client id never crashes boot —
  // required per the plan since local development happens before the OAuth
  // apps exist. `env.ts`'s `.refine()` pairing already guarantees these are
  // all-or-nothing, so checking the first var of each pair is sufficient.
  socialProviders: {
    ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
          },
        }
      : {}),
    // Scaffolded per the plan, but genuinely untestable locally: Apple
    // rejects http://localhost redirect URIs outright, independent of
    // anything configured here. Do not treat a clean boot with these vars
    // set as proof this flow works end-to-end.
    //
    // The Apple provider config is an async factory (per
    // docs/content/docs/authentication/apple.mdx) rather than a plain
    // object, since the JWT client secret has to be (re)signed rather than
    // read as a static value — a plain object literal can't `await` this
    // file's top-level scope, which compiles to CJS.
    ...(env.APPLE_CLIENT_ID && env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY
      ? {
          apple: async () => ({
            clientId: env.APPLE_CLIENT_ID as string,
            clientSecret: await generateAppleClientSecret(
              env.APPLE_CLIENT_ID as string,
              env.APPLE_TEAM_ID as string,
              env.APPLE_KEY_ID as string,
              env.APPLE_PRIVATE_KEY as string,
            ),
          }),
        }
      : {}),
  },

  // ── Phone as the primary sign-up identifier ──────────────────────────────
  //
  // What this plugin is actually here for, and what it is NOT.
  //
  // It contributes two things today: the `phoneNumber` / `phoneNumberVerified`
  // columns on `user` (it declares them on the USER model and offers only a
  // rename, which is why they cannot live on `student_profiles` next to the
  // existing `phone`), and `POST /sign-in/phone-number`.
  //
  // It does NOT create accounts here. The plugin exposes no
  // `/sign-up/phone-number` at all — its only account-creating path is
  // `/phone-number/verify` with `signUpOnVerification`, which is OTP-gated by
  // construction and mints a user with NO credential account, i.e. no
  // password. Registration therefore still goes through `/sign-up/email`,
  // carrying `phoneNumber` as an extra field (Better Auth's `parseUserInput`
  // merges plugin schema fields, and this one does not set `input: false`, so
  // the column is writable at sign-up). `signUpOnVerification` is deliberately
  // absent below to keep that single path.
  //
  // ⚠️ `phoneNumberValidator` is a GATE, not a transform — its return type is
  // `boolean`, and Better Auth keeps whatever string it was handed, then looks
  // accounts up by exact match. Normalisation therefore CANNOT happen here; it
  // happens in `createAuthBeforeHook` before the value ever reaches the
  // plugin. This validator only rejects what normalisation could not fix.
  plugins: [
    /**
     * The ONLY thing that lets the Flutter app hold a session.
     *
     * Every sign-in and sign-up response already returns the session token in
     * its JSON body; what was missing was a way to send it back. A native
     * client has no cookie jar it can be trusted to drive — iOS and Android
     * both persist `__Host-` cookies inconsistently across process death, and
     * a cookie a native client DOES send drags better-auth's origin check in
     * with it (`origin-check.mjs`: `useCookies = headers.has('cookie')`),
     * which then 403s because a native request has no `Origin` at all.
     *
     * This plugin adds two hooks:
     *   - before: `Authorization: Bearer <token>` is HMAC-verified against
     *     `BETTER_AUTH_SECRET` and injected as the session cookie.
     *   - after: any response that sets the session cookie also emits
     *     `set-auth-token`, which is what the app stores in the Keychain.
     *
     * ⚠️ It covers the whole API, not just `/api/auth/**`, and that is not a
     * coincidence to rely on quietly: `AuthGuard` resolves sessions through
     * `this.auth.api.getSession({ headers: toWebHeaders(request.headers) })`,
     * and `toWebHeaders` copies EVERY incoming header including
     * `authorization`. `auth.api.*` runs plugin hooks, so the bearer token is
     * resolved there too. Remove this plugin and every mobile request becomes
     * anonymous — not 401, ANONYMOUS — so public routes keep working and only
     * the signed-in ones break.
     *
     * Registered FIRST so its before-hook has injected the cookie before any
     * other plugin's hook looks for a session.
     */
    bearer(),

    phoneNumber({
      phoneNumberValidator: (value) => normalizeEgyptianPhone(value) !== null,

      /**
       * `requireVerification` is deliberately LEFT OFF (defaults false), and
       * turning it on today would lock every existing student out.
       *
       * With it on, `/sign-in/phone-number` refuses any account whose
       * `phoneNumberVerified` is false and fires an OTP instead — and every
       * row backfilled by `20260816180000_user_phone_number` is false, because
       * nobody has ever been sent a code. It becomes safe to enable only once
       * `sendOTP` below can actually deliver one.
       */

      /**
       * Required by the plugin's own types, and intentionally a refusal.
       *
       * There is no way to send a message to a phone from this codebase: no
       * SMS provider, no WhatsApp Business API credentials, no mail either —
       * the API makes exactly one outbound HTTP call in total, and it is a
       * YouTube duration lookup. Wiring the plugin up with a `sendOTP` that
       * quietly resolved would leave five endpoints that appear to work and
       * silently deliver nothing, which is worse than five that say so.
       *
       * So the OTP surface is closed, loudly, and the schema is already in
       * place behind it. When a WhatsApp Business API number is approved,
       * turning the whole flow on — including `/phone-number/reset-password`,
       * which would be this platform's FIRST account-recovery path, since a
       * student who forgets their password currently has none — is this
       * function body plus `requireVerification`, with no migration.
       */
      sendOTP: async () => {
        throw new APIError('NOT_IMPLEMENTED', {
          code: 'OTP_NOT_CONFIGURED',
          message: 'لسه مفيش طريقة نبعت بيها كود التأكيد — رسالة للدعم.',
        });
      },
    }),

    /**
     * «لوحته» — the platform owner opening this instructor's admin from his
     * control plane, with no password. Not registered on his own stack at
     * all, so the route does not exist there (404), not merely refuses.
     */
    ...(IS_AYMAN ? [] : [ownerSignIn({ prisma, appUrl: env.APP_URL, sessionSeconds: SESSION_SECONDS })]),

    /**
     * «رابط دخول» — a student signed out by the pre-2026-12-04 cookie bug
     * comes back in with a one-time link from WhatsApp. Bug recovery, so
     * every stack, no gate (`@ayman/contracts/admin/login-link`).
     */
    loginLink({
      prisma,
      appUrl: env.APP_URL,
      audit: new AuditService(prisma as never),
      recordDevice: (input) => sessionDeviceService.recordLogin(input),
    }),
  ],

  advanced: {
    useSecureCookies: false, // see comment above: prevents the automatic __Secure- prefix
    // `useSecureCookies: false` above is a NAMING switch, but Better Auth
    // derives every cookie's `secure` ATTRIBUTE from that same flag
    // (`secure: !!secureCookiePrefix` in packages/better-auth/src/cookies/index.ts).
    // Turning the prefix off to hand-roll `__Host-` therefore also silently
    // dropped `Secure` from every OTHER auth cookie — including the signed
    // `state` cookie that carries the OAuth CSRF nonce — leaving them sendable
    // over plaintext on an HTTPS site. `session_token` was unaffected because
    // it sets `secure` explicitly below; nothing else did.
    //
    // `defaultCookieAttributes` is applied AFTER the flag-derived default and
    // BEFORE per-cookie `attributes`, so this restores `Secure` everywhere in
    // production without disturbing the `__Host-` arrangement.
    defaultCookieAttributes: {
      secure: isProduction,
    },
    // Whose request is this — the one question the rate limiter and the
    // session's `ipAddress` both ask, and in production it had no answer.
    //
    // The default reads `x-forwarded-for` and gives up unless it holds exactly
    // ONE address (see `session-device.service.ts`); behind Cloudflare, Traefik
    // and Next's rewrite it holds several. With no IP, Better Auth keys every
    // caller into ONE `no-trusted-ip|<path>` bucket — 3 requests per 10 s on
    // `/sign-in/*` and `/sign-up/*` for the whole stack. One script sending a
    // request every three seconds locked every student out of signing in.
    //
    // `cf-connecting-ip` is set by Cloudflare to the single address it saw, and
    // since the host firewall admits only Cloudflare's ranges, a client cannot
    // reach the origin without passing through it — so the header can no
    // longer be forged. (It could before; don't copy this onto a host that is
    // reachable directly.) Next's rewrite forwards it unchanged. Locally and in
    // CI there is no Cloudflare, so the value is absent and Better Auth falls
    // back as it always did. IPv6 is grouped by /64 by default.
    ipAddress: {
      ipAddressHeaders: ['cf-connecting-ip'],
    },
    cookies: {
      session_token: {
        name: isProduction ? '__Host-session_token' : 'session_token',
        attributes: {
          httpOnly: true,
          secure: isProduction,
          // `lax`, NOT `strict` — and this is load-bearing for Google sign-in.
          //
          // Google's callback is a CROSS-SITE redirect into this origin, and a
          // browser withholds `SameSite=Strict` cookies for the whole redirect
          // chain, not just the first hop. With `strict` the flow breaks in a
          // way that only appears once Google is really configured: the session
          // cookie IS set on the callback response, the callback then 302s to
          // `/onboarding`, and the browser declines to send the cookie it just
          // stored — so the app sees an anonymous request and bounces a
          // successfully-authenticated user back to `/login`. Email/password
          // never hit this because it is a same-site `fetch`.
          //
          // This knowingly departs from the plan's S8 ("SameSite=Strict"). It
          // is safe here because S9 does not lean on SameSite: per
          // `modules/security/csrf.guard.ts`'s own docblock, the load-bearing
          // control is the required `x-csrf-token` header — which a cross-site
          // HTML form cannot set and a cross-origin `fetch` cannot get past a
          // CORS preflight this API never answers — backed by `Origin` and
          // `Sec-Fetch-Site` validation. `lax` also still withholds the cookie
          // from every cross-site POST, which is the vector `strict` was
          // actually buying us over `lax`.
          sameSite: 'lax',
          path: '/',
        },
      },
    },
  },

  // S1-S4 (identical responses, timing equalisation, joint email+IP
  // throttle, progressive delay + auto-clearing soft lock) — see
  // `./login-security.hook` for why this is the one hook that owns the
  // entire `/sign-in/email` failure path, short-circuiting before Better
  // Auth's own handler ever runs so no library-specific message reaches the
  // client.
  hooks: {
    before: createAuthBeforeHook(
      loginSecurityService,
      bannedAccountLookup,
      registeredPhoneLookup,
      deviceLimitGate,
      env.TURNSTILE_SECRET_KEY ? createTurnstileCheck(env.TURNSTILE_SECRET_KEY) : null,
    ),
  },

  // ── Task 7: أجهزتي — populate SessionDevice on every session creation ────
  // `databaseHooks` (not `hooks`, which is a request-lifecycle hook keyed on
  // a path) fires on the DB write itself, so this runs for email/password
  // sign-in AND sign-up (Better Auth creates a session immediately after
  // registering) AND any future OAuth provider, with no per-path wiring.
  // `session` here is the just-created row, which already carries the
  // `ipAddress`/`userAgent` Better Auth captured from the request — see
  // `docs/content/docs/concepts/database.mdx`'s session table schema (verified
  // via context7) for those two fields living on the base table, not as
  // `additionalFields`. Best-effort and non-blocking: a failure recording the
  // device must never fail the sign-in itself.
  databaseHooks: {
    user: {
      create: {
        /**
         * The second half of "the email is optional", and the half that keeps
         * the placeholder OUT OF THE DATABASE.
         *
         * `/sign-up/email` validates its body with `z.email()` in the route
         * handler itself, before any table definition or hook is consulted,
         * and no option turns that off. So a student who gives no address
         * cannot reach the handler at all unless something puts a
         * syntactically valid string in the body —
         * `createAuthBeforeHook` does exactly that, marking it with the
         * reserved `@phone.invalid` domain.
         *
         * This hook is where that marker is stripped, on the row about to be
         * written. The throwaway address therefore exists only between the two
         * hooks, inside a single request: nothing persists it, nothing renders
         * it, and no consumer needs to know it ever existed.
         *
         * Deliberately matched on the DOMAIN rather than a flag threaded
         * through the request. Better Auth gives a `before` hook the row, not
         * the request context, so there is no shared object to put a flag on —
         * and a value on an RFC 2606 reserved TLD cannot be an address a
         * student actually owns, so matching it can never null out real data.
         */
        before: async (user) => {
          const email = (user as { email?: unknown }).email;
          if (typeof email === 'string' && isPlaceholderEmail(email)) {
            /**
             * `as` because Better Auth's own `User` type still declares
             * `email: string` — the library's TYPES were never widened even
             * though `additionalFields` makes the COLUMN optional and
             * `parseUserOutput` (a plain field filter, no zod) passes a null
             * straight through. Verified by reading
             * `@better-auth/core/dist/db/get-tables.mjs` and
             * `better-auth/dist/db/schema.mjs`, and end-to-end against a
             * running server, rather than assumed from the type.
             */
            return { data: { ...user, email: null } as unknown as typeof user };
          }
          return { data: user };
        },
        /**
         * «دعوة الصحاب» — which share link, if any, brought this account in.
         *
         * `after`, on the user WRITE, so every way an account comes into
         * existence is covered (email, phone, Google) with no per-path wiring
         * — the same argument the session hooks below make. It reads the
         * `/r/<code>` cookie off the sign-up request itself: the cookie is
         * first-party and the API is on the same origin, so it arrives with
         * the POST (or the OAuth callback) like any other.
         *
         * Never throws: attribution is not worth a failed registration, and
         * nothing here moves money — see `referral-attribution.ts`.
         */
        after: async (user, context) => {
          try {
            const headers = (context as { headers?: Headers; request?: Request } | null) ?? null;
            const cookieHeader = headers?.headers?.get('cookie') ?? headers?.request?.headers.get('cookie') ?? null;
            if (!cookieHeader) return;
            await attributeSignup(prisma, { userId: user.id, cookieHeader });
          } catch (error) {
            console.error('referrals: failed to attribute sign-up', error);
          }
        },
      },
    },
    session: {
      /**
       * حظر — the single choke point that enforces it.
       *
       * `before` on the session WRITE, deliberately, and not a per-path
       * request hook like `createLoginSecurityHook` above. That hook owns
       * `/sign-in/email` and only that path; a ban has to hold for every way
       * a session can come into existence, and there are already three:
       * email/password sign-in, sign-UP (Better Auth mints a session
       * immediately after registering, so a banned student could otherwise
       * re-register their way back in), and Google. Any provider added later
       * is covered here with no new wiring — the same argument the `after`
       * hook below makes for device recording.
       *
       * Returning `false` aborts the write (`db/with-hooks.mjs:17` —
       * `if (result === false) return null`), and `sign-in.mjs:329` turns that
       * null into `APIError.from("UNAUTHORIZED", FAILED_TO_CREATE_SESSION)`.
       * So the fallback is a 401 rather than a 500, which is why this is safe
       * to rely on as the enforcing layer even though its message is generic.
       *
       * That generic message is also the reason this is not the ONLY layer.
       * `createLoginSecurityHook` checks the ban again on `/sign-in/email`,
       * after the password has verified, and throws a `FORBIDDEN` carrying
       * `ACCOUNT_BANNED` plus the reason — so the student who owns the account
       * is told what happened instead of reading "Failed to create session".
       * Checking it only after a correct password is deliberate: announcing a
       * ban to anyone who merely types an address would reopen the
       * account-enumeration oracle S1 exists to close.
       *
       * ⚠️ This is only half of the control and cannot be the whole of it: it
       * runs on CREATION, so it says nothing about the 90-day session a
       * student is already holding when the ban lands. `StudentsService.ban`
       * deletes those rows in the same transaction that sets the flag. Remove
       * either half and a ban stops meaning anything — see the note on
       * `bannedAt` in `schema.prisma`.
       */
      create: {
        before: async (session, context) => {
          const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { bannedAt: true },
          });
          if (user?.bannedAt) return false;

          /**
           * حد الأجهزة — the ENFORCING half, here for the same reason the ban
           * is: this is the only choke point every session passes through.
           * `createAuthBeforeHook` covers `/sign-in/email` and
           * `/sign-in/phone-number`, which leaves Google — and an account
           * already on two devices signing in with Google would otherwise walk
           * straight past a limit the instructor was told holds everywhere.
           *
           * Sign-up reaches this too (Better Auth mints a session the moment
           * the row is written) and is unaffected by construction: a brand new
           * account has no live sessions, so `admits` is trivially true.
           * Worth stating because a bug in the COUNT would surface here as
           * «مقدرناش نعمل الحساب» on registration — the loudest possible
           * failure and the hardest to attribute.
           *
           * Fails OPEN on a read error, inside `CachedFlag`/`admits`: a flag
           * or device query that times out must not turn into a platform
           * nobody can log into.
           */
          // The browser's own id rides in on the sign-in request's cookie —
          // see `modules/sessions/device-identity.ts`. Absent (native app,
          // or a hook run outside a request) it is `null` and the device is
          // keyed by its name, the old rule.
          const admitted = await deviceLimitGate.admits(
            session.userId,
            session.userAgent,
            readDeviceId(cookieHeaderOf(context)),
          );
          if (!admitted) return false;

          return { data: session };
        },
        after: async (session, context) => {
          try {
            await sessionDeviceService.recordLogin({
              sessionId: session.id,
              userId: session.userId,
              ipAddress: session.ipAddress ?? null,
              userAgent: session.userAgent ?? null,
              deviceId: readDeviceId(cookieHeaderOf(context)),
            });
          } catch (error) {
            console.error('session-device: failed to record login', error);
          }
        },
      },
    },
  },
});
