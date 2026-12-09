import { FLAG_DECLARATIONS } from '@ayman/contracts/admin/flags';
import { DEFAULT_MAX_DEVICES, effectiveMaxDevices } from '@ayman/contracts/device-limit';
import { DEVICE_HOLD_DAYS, DEVICE_HOLD_SINCE } from '../modules/sessions/device-hold';
import { deviceKey, type ActiveDevice } from '../modules/sessions/device-identity';
import { parseUserAgent } from '../modules/sessions/user-agent';
import type { PrismaClient } from '../generated/prisma/client';

/**
 * «ما ينفعش أي أكاونت يتدخل على أكتر من جهازين» — the account sharing gate.
 *
 * Deliberately `better-auth`-free, like `./credential-check.service` and
 * `./login-security.service`: the decision has to be unit-testable, and the
 * two files that DO import Better Auth (`./auth.config.ts`,
 * `./login-security.hook.ts`) take down every Jest spec that loads them.
 *
 * ## What counts as a device, and why not a row
 *
 * `app.session_devices` reads like a device registry and is a SIGN-IN LOG.
 * Measured on the dev cohort (4,554 rows): `revoked_at` is written only by an
 * explicit revoke — never by signing out, never by a session expiring — and
 * `last_seen_at` is written once at creation and never updated again. So
 * `count(*) WHERE revoked_at IS NULL` is "how many times has this person ever
 * logged in", and one student in that database has 459 of them. A limit built
 * on that number refuses the third sign-in of a student's life.
 *
 * Two corrections, and both are needed:
 *
 *   1. Keep only rows that still HOLD a slot — a live session behind them,
 *      or a sign-in since `DEVICE_HOLD_SINCE` that no operator has revoked
 *      (`../modules/sessions/device-hold.ts`). Signing out deletes the
 *      session, and used to free the slot with it; that was the loophole.
 *      The dead rows from before the cutover are excluded by the WHERE
 *      clause rather than mass-UPDATEd: a `SET revoked_at` over thousands of
 *      production rows is a write that cannot be undone and cannot be tested
 *      first; a WHERE clause is both.
 *
 *   2. Count DISTINCT devices, not rows. A long session and no automatic
 *      sign-out mean one phone accumulates a session per login; what stays
 *      constant across them is the device's identity — the browser's own id
 *      from the `__Host-device` cookie plus its name, or the name alone on
 *      rows from before that cookie existed
 *      (`../modules/sessions/device-identity.ts`, which also explains why a
 *      name alone let two phones of the same kind share one slot).
 *
 * ⚠️ What the id costs: a browser whose cookies were cleared, or a private
 * window, is a NEW device. That can refuse somebody legitimate, which is why
 * the refusal carries the instructor's WhatsApp link and the operator can
 * free a slot from the student's admin page (it revokes one whole device at
 * once, see `SessionDeviceService.revokeFor`). Students cannot free one
 * themselves: the «أجهزتي» page was half of the old loophole. The same phone
 * in Chrome and in Facebook's in-app browser is still two devices, as it was
 * under the name rule.
 */

/**
 * «آخره two devices» — the DEFAULT now, not the rule.
 *
 * An account's own `users.max_devices` wins when the instructor has set one
 * («أقدر أحدد بإيدي أزوّد الأجهزة أكتر من ٢»), and NULL — every account nobody
 * has touched — lands here. The number lives in `@ayman/contracts/device-limit`
 * so the admin card that shows «مسموح له بجهازين» and this gate cannot drift.
 */
export const MAX_DEVICES_PER_ACCOUNT = DEFAULT_MAX_DEVICES;

/** The code the web app matches on to render «إنت داخلة على جهازين خلاص». */
export const DEVICE_LIMIT_ERROR = 'DEVICE_LIMIT_REACHED' as const;

export const DEVICE_LIMIT_FLAG = 'sessions.enforceDeviceLimit';

/**
 * The declared default, read from the contract rather than retyped here.
 *
 * The flag has existed with zero readers since it was declared; taking its
 * default from the declaration means turning it on stays a single decision in
 * one file, and a stack that has never seen the row behaves exactly like the
 * admin screen says it does.
 */
export const DEVICE_LIMIT_FLAG_DEFAULT =
  FLAG_DECLARATIONS.find((entry) => entry.key === DEVICE_LIMIT_FLAG)?.defaultValue ?? false;

export interface ActiveDeviceLookup {
  /**
   * Distinct (device id, device name) pairs for `userId` that still hold a
   * slot (`../modules/sessions/device-hold.ts`). The id is `null` on rows
   * written before the device cookie existed — see `device-identity.ts`.
   */
  activeDevices(userId: string): Promise<ActiveDevice[]>;
  /**
   * The account's own override (`users.max_devices`), or `null` for «the
   * platform default». On the lookup rather than a second collaborator
   * because it is the same question — «how many may this account have, and how
   * many does it» — and a gate wired with one half would count against the
   * wrong limit without anything failing.
   */
  maxDevicesFor(userId: string): Promise<number | null>;
  /**
   * Staff (any role but `student`) are never held to a device limit. The
   * limit exists to stop students sharing one paid account; an instructor's
   * admin account is meant to be open on his phone, his laptop, his
   * assistant's laptop and the centre's PC. Held to two, the admin account
   * of one stack (2026-12-09) refused every new sign-in, and the screen that
   * frees a slot is behind that very sign-in, so nobody could get back in.
   */
  isStaff(userId: string): Promise<boolean>;
}

/**
 * What the gate decided, and against which number.
 *
 * `limit` rides along on a refusal so the sign-in hook's explanation carries
 * the account's REAL limit — a student the instructor raised to four must not
 * be told «two».
 */
export type DeviceLimitDecision = { admitted: true } | { admitted: false; limit: number };

/**
 * The whole decision, as a pure function.
 *
 * A device already on the list is ALWAYS admitted, even at the limit — the
 * student signing in again from the phone they use every day must never be
 * the one refused. Only a name that is not there yet has to find room.
 */
export function admitsDevice(
  active: readonly ActiveDevice[],
  incoming: ActiveDevice,
  limit: number = MAX_DEVICES_PER_ACCOUNT,
): boolean {
  const distinct = new Set(active.map(deviceKey));
  if (distinct.has(deviceKey(incoming))) return true;
  // A browser that has just been given its id, signing in while its own
  // name-only sign-ins are still on the list: the same device, not a new one
  // (`recordLogin` then stamps the id onto those rows — `device-identity.ts`).
  if (incoming.deviceId && distinct.has(deviceKey({ deviceId: null, deviceName: incoming.deviceName }))) {
    return true;
  }
  return distinct.size < limit;
}

export class PrismaActiveDeviceLookup implements ActiveDeviceLookup {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Raw SQL rather than two Prisma calls, because `session_devices.session_id`
   * is deliberately a plain column and not a `@relation` (see its schema
   * comment), so there is no `include` to ask for. The alternative — read
   * every row, then `findMany` the sessions with a 459-element `IN` — is two
   * round trips on the sign-in path to compute a number Postgres can group in
   * one.
   *
   * LEFT JOIN, because a signed-out device has no session row left and must
   * still be counted (see `device-hold.ts`).
   *
   * ⚠️ `now() AT TIME ZONE 'UTC'` and not a bare `now()` — the predicate has
   * to match `SessionDeviceService.listFor` exactly (what the gate counts must
   * be what the operator can see and free), and a bare `now()` is wrong in
   * both for the same reason: `expires_at` is `timestamp WITHOUT time zone`
   * holding UTC, so comparing it to a `timestamptz` reinterprets it in the
   * server's timezone. The dev database runs `Africa/Cairo`, where that made
   * a session with an hour left read as two hours expired.
   */
  async activeDevices(userId: string): Promise<ActiveDevice[]> {
    const rows = await this.prisma.$queryRaw<{ device_id: string | null; device_name: string }[]>`
      SELECT DISTINCT d.device_id, d.device_name
      FROM app.session_devices d
      LEFT JOIN app.sessions s ON s.id = d.session_id
      WHERE d.user_id = ${userId}
        AND d.revoked_at IS NULL
        AND (
          s.expires_at > (now() AT TIME ZONE 'UTC')
          OR d.logged_in_at >= GREATEST(
            ${DEVICE_HOLD_SINCE}::timestamp,
            (now() AT TIME ZONE 'UTC') - ${DEVICE_HOLD_DAYS}::int * interval '1 day'
          )
        )
    `;
    return rows.map((row) => ({ deviceId: row.device_id, deviceName: row.device_name }));
  }

  /**
   * A primary-key read of one nullable column. `findUnique` and not a join
   * into the query above: that one is `DISTINCT` over device rows, and an
   * account with no live device (every sign-up, every student back after 90
   * days) has no row for the limit to ride on.
   */
  async maxDevicesFor(userId: string): Promise<number | null> {
    const row = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { maxDevices: true },
    });
    return row?.maxDevices ?? null;
  }

  /** `role !== 'student'` is the house test for staff (`wa-bot-identity`, `students.service`). */
  async isStaff(userId: string): Promise<boolean> {
    const row = await this.prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    return row !== null && row.role !== 'student';
  }
}

/**
 * A feature flag read from a place that has no Nest container.
 *
 * `auth.config.ts` configures Better Auth at import time, outside the
 * injector, so `FlagsService` is unreachable from it — the same constraint
 * `login-throttle.instance.ts` documents. That leaves a Prisma read, and an
 * uncached one would put an extra query on EVERY session creation, i.e. on
 * every sign-in, sign-up and Google callback.
 *
 * Fails to the last known value, and to the declared default before the first
 * successful read. Both directions of that matter: a gate that refuses
 * sign-ins because a flag read timed out is a worse outage than the sharing
 * it prevents.
 */
export class CachedFlag {
  private value: boolean;
  private readAt: number | null = null;

  constructor(
    private readonly load: () => Promise<boolean>,
    fallback: boolean,
    private readonly ttlMs = 30_000,
    private readonly now: () => number = Date.now,
  ) {
    this.value = fallback;
  }

  async enabled(): Promise<boolean> {
    const now = this.now();
    if (this.readAt !== null && now - this.readAt < this.ttlMs) return this.value;
    try {
      this.value = await this.load();
      this.readAt = now;
    } catch {
      // Keep whatever was last known and retry on the next call rather than
      // pinning the stale value for a full TTL — a flag the instructor has
      // just switched on should not wait on a transient error.
    }
    return this.value;
  }
}

/**
 * The gate itself. One `check` (or `admits`, its yes/no) answers both
 * enforcement points:
 * `databaseHooks.session.create.before` (which can only refuse) and
 * `createAuthBeforeHook` (which can explain). They MUST ask the same question
 * — a message that does not match the refusal is worse than no message.
 */
export class DeviceLimitGate {
  constructor(
    private readonly flag: CachedFlag,
    private readonly devices: ActiveDeviceLookup,
  ) {}

  async admits(
    userId: string,
    userAgent: string | null | undefined,
    deviceId: string | null = null,
  ): Promise<boolean> {
    return (await this.check(userId, userAgent, deviceId)).admitted;
  }

  /**
   * Fails OPEN, on purpose and at every step.
   *
   * This runs inside `databaseHooks.session.create.before`, where the only
   * vocabulary is "allow" or "refuse the session write". A device query that
   * times out would otherwise mean nobody on the stack — not one student, all
   * of them — can sign in, register, or come back from Google, and the
   * message they would get is «Failed to create session». Account sharing for
   * the length of an incident is the cheaper failure by a wide margin.
   *
   * The two reads run together: the override is a primary-key lookup, the
   * device list is the query that was already here, and neither needs the
   * other's answer. `effectiveMaxDevices` is the same function the admin card
   * resolves «مسموح له بـ…» with, so what the instructor reads is what this
   * counts to.
   */
  async check(
    userId: string,
    userAgent: string | null | undefined,
    deviceId: string | null = null,
  ): Promise<DeviceLimitDecision> {
    try {
      if (!(await this.flag.enabled())) return { admitted: true };
      const { deviceName } = parseUserAgent(userAgent);
      const [active, override, staff] = await Promise.all([
        this.devices.activeDevices(userId),
        this.devices.maxDevicesFor(userId),
        this.devices.isStaff(userId),
      ]);
      if (staff) return { admitted: true };
      const limit = effectiveMaxDevices(override);
      return admitsDevice(active, { deviceId, deviceName }, limit) ? { admitted: true } : { admitted: false, limit };
    } catch (error) {
      console.error('device-limit: admitting by default after a failed check', error);
      return { admitted: true };
    }
  }
}

/** Wiring helper, so `auth.config.ts` states the intent and not the plumbing. */
export function createDeviceLimitGate(prisma: PrismaClient): DeviceLimitGate {
  return new DeviceLimitGate(
    new CachedFlag(async () => {
      const row = await prisma.featureFlag.findUnique({
        where: { key: DEVICE_LIMIT_FLAG },
        select: { enabled: true },
      });
      return row?.enabled ?? DEVICE_LIMIT_FLAG_DEFAULT;
    }, DEVICE_LIMIT_FLAG_DEFAULT),
    new PrismaActiveDeviceLookup(prisma),
  );
}
