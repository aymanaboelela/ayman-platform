import {
  admitsDevice,
  CachedFlag,
  DeviceLimitGate,
  DEVICE_LIMIT_FLAG_DEFAULT,
  MAX_DEVICES_PER_ACCOUNT,
  type ActiveDeviceLookup,
} from './device-limit';
import type { ActiveDevice } from '../modules/sessions/device-identity';

/**
 * «ما ينفعش أي أكاونت يتدخل على أكتر من two devices» — the decision, without
 * Prisma and without Better Auth.
 *
 * The two enforcement points (`databaseHooks.session.create.before`, which can
 * only refuse, and `createAuthBeforeHook`, which can explain) both call
 * `DeviceLimitGate.admits`, so everything that can disagree between them is in
 * this file and covered here.
 */

const CHROME_ANDROID = 'Chrome على Android';
const SAFARI_IOS = 'Safari على iOS';
const EDGE_WINDOWS = 'Edge على Windows';

/** A real Chrome-on-Android string, the commonest device on this platform. */
const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 13; SM-A536E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/536.36';
const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

/** A row from before the device cookie: keyed by its name alone. */
const legacy = (deviceName: string): ActiveDevice => ({ deviceId: null, deviceName });

/** The name-only rule, as the tests below were written against it. */
function admitsByName(activeNames: readonly string[], incomingName: string, limit?: number): boolean {
  return admitsDevice(activeNames.map(legacy), legacy(incomingName), limit);
}

class FakeDevices implements ActiveDeviceLookup {
  /** `override` is the account's own `users.max_devices` — `null` = the default. */
  constructor(
    public names: (string | ActiveDevice)[],
    public override: number | null = null,
    public staff = false,
  ) {}
  async activeDevices(): Promise<ActiveDevice[]> {
    return this.names.map((entry) => (typeof entry === 'string' ? legacy(entry) : entry));
  }
  async maxDevicesFor(): Promise<number | null> {
    return this.override;
  }
  async isStaff(): Promise<boolean> {
    return this.staff;
  }
}

function alwaysOn(): CachedFlag {
  return new CachedFlag(async () => true, true);
}

describe('admitsDevice — the whole decision, as a pure function', () => {
  it('admits while there is room', () => {
    expect(admitsByName([], CHROME_ANDROID)).toBe(true);
    expect(admitsByName([CHROME_ANDROID], SAFARI_IOS)).toBe(true);
  });

  it('refuses a THIRD distinct device', () => {
    expect(admitsByName([CHROME_ANDROID, SAFARI_IOS], EDGE_WINDOWS)).toBe(false);
  });

  /**
   * The case that decides whether this control is usable at all.
   *
   * Sessions last 90 days and nothing signs a student out, so the phone they
   * open every morning accumulates a row per login — one student in the dev
   * cohort has 459 of them. If a familiar device had to find room like a new
   * one, the limit would refuse the person it is supposed to protect on their
   * third sign-in ever.
   */
  it('always admits a device that is already on the list, even at the limit', () => {
    expect(admitsByName([CHROME_ANDROID, SAFARI_IOS], CHROME_ANDROID)).toBe(true);
  });

  it('counts distinct names, not rows — fifty logins from one phone are one device', () => {
    const fiftyLogins = Array.from({ length: 50 }, () => CHROME_ANDROID);
    expect(admitsByName(fiftyLogins, SAFARI_IOS)).toBe(true);
    expect(admitsByName([...fiftyLogins, SAFARI_IOS], EDGE_WINDOWS)).toBe(false);
  });

  it('two phones of the same kind with different ids are two devices', () => {
    const phoneA = { deviceId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', deviceName: CHROME_ANDROID };
    const phoneB = { deviceId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', deviceName: CHROME_ANDROID };
    const phoneC = { deviceId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', deviceName: CHROME_ANDROID };
    expect(admitsDevice([phoneA], phoneB)).toBe(true);
    expect(admitsDevice([phoneA, phoneB], phoneC)).toBe(false);
    expect(admitsDevice([phoneA, phoneB], phoneA)).toBe(true);
  });

  it('a copied cookie does not carry a device to a different kind of browser', () => {
    const phone = { deviceId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', deviceName: CHROME_ANDROID };
    const laptopWithPhonesCookie = { deviceId: phone.deviceId, deviceName: EDGE_WINDOWS };
    expect(admitsDevice([phone, legacy(SAFARI_IOS)], laptopWithPhonesCookie)).toBe(false);
  });

  it('a browser arriving with its new id claims its own name-only rows', () => {
    const phone = { deviceId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', deviceName: CHROME_ANDROID };
    expect(admitsDevice([legacy(CHROME_ANDROID), legacy(SAFARI_IOS)], phone)).toBe(true);
  });

  it('a browser WITHOUT an id does not match a device that has one — clearing the cookie is a new device', () => {
    const phone = { deviceId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', deviceName: CHROME_ANDROID };
    expect(admitsDevice([phone, legacy(SAFARI_IOS)], legacy(CHROME_ANDROID))).toBe(false);
  });

  it('the limit the platform owner asked for is two', () => {
    expect(MAX_DEVICES_PER_ACCOUNT).toBe(2);
  });
});

describe('DeviceLimitGate — the flag is the switch, and off is the default', () => {
  /**
   * The flag has been declared with zero readers since it was written. Wiring
   * it up must not change behaviour on any stack until an instructor turns it
   * on from the flags screen — three live platforms rebuild from this commit.
   */
  it('is declared off', () => {
    expect(DEVICE_LIMIT_FLAG_DEFAULT).toBe(false);
  });

  it('admits everything while the flag is off, without even asking the database', async () => {
    let asked = false;
    const devices: ActiveDeviceLookup = {
      async activeDevices() {
        asked = true;
        return [legacy(CHROME_ANDROID), legacy(SAFARI_IOS)];
      },
      async maxDevicesFor() {
        asked = true;
        return 1;
      },
      async isStaff() {
        asked = true;
        return false;
      },
    };
    const gate = new DeviceLimitGate(new CachedFlag(async () => false, false), devices);

    expect(await gate.admits('user-1', ANDROID_UA)).toBe(true);
    expect(asked).toBe(false);
  });

  it('refuses the third device once the flag is on', async () => {
    const gate = new DeviceLimitGate(alwaysOn(), new FakeDevices([SAFARI_IOS, EDGE_WINDOWS]));
    expect(await gate.admits('user-1', ANDROID_UA)).toBe(false);
  });

  it('lets a known device back in at the limit', async () => {
    const gate = new DeviceLimitGate(alwaysOn(), new FakeDevices([CHROME_ANDROID, EDGE_WINDOWS]));
    expect(await gate.admits('user-1', ANDROID_UA)).toBe(true);
  });

  it('reads the device identity off the user agent the same way the device list does', async () => {
    const gate = new DeviceLimitGate(alwaysOn(), new FakeDevices([CHROME_ANDROID, SAFARI_IOS]));
    // Both of these parse to names already on the list, so both are admitted —
    // which is only true if this gate and `parseUserAgent` agree.
    expect(await gate.admits('user-1', ANDROID_UA)).toBe(true);
    expect(await gate.admits('user-1', IPHONE_UA)).toBe(true);
  });

  /**
   * FAIL OPEN, at every step, and this is the test that keeps it that way.
   *
   * The gate runs inside `databaseHooks.session.create.before`, whose only
   * vocabulary is "allow" or "refuse the session write". A device query that
   * times out would otherwise mean nobody on the stack can sign in, register
   * or come back from Google — and the message would be «Failed to create
   * session». Account sharing for the length of an incident is cheaper than
   * that by a wide margin.
   */
  it('admits when the device lookup fails', async () => {
    const devices: ActiveDeviceLookup = {
      async activeDevices(): Promise<ActiveDevice[]> {
        throw new Error('connection terminated');
      },
      async maxDevicesFor() {
        return null;
      },
      async isStaff() {
        return false;
      },
    };
    const gate = new DeviceLimitGate(alwaysOn(), devices);
    expect(await gate.admits('user-1', ANDROID_UA)).toBe(true);
  });

  it('admits when the flag read fails before it has ever succeeded', async () => {
    const flag = new CachedFlag(async () => {
      throw new Error('connection terminated');
    }, DEVICE_LIMIT_FLAG_DEFAULT);
    const gate = new DeviceLimitGate(flag, new FakeDevices([SAFARI_IOS, EDGE_WINDOWS]));
    expect(await gate.admits('user-1', ANDROID_UA)).toBe(true);
  });

  /**
   * A user agent Better Auth could not read arrives as `''` (it writes
   * `headers?.get("user-agent") || ""`), which `parseUserAgent` turns into one
   * shared «جهاز غير معروف». That collapses every unidentifiable client onto a
   * single slot — an UNDER-count, which admits where it might have refused,
   * and the right way round for a control that must never lock out a paying
   * student over a missing header.
   */
  it('treats an unreadable user agent as one shared device, not as a new one each time', async () => {
    const gate = new DeviceLimitGate(alwaysOn(), new FakeDevices(['جهاز غير معروف', SAFARI_IOS]));
    expect(await gate.admits('user-1', '')).toBe(true);
    expect(await gate.admits('user-1', null)).toBe(true);
  });
});

/**
 * «أقدر أحدد بإيدي أزوّد الأجهزة اللي هيدخل بيها أكتر من ٢».
 *
 * The limit is per account now: `users.max_devices`, NULL for everyone the
 * instructor has not touched. What has to hold is that the gate counts to the
 * number the admin card shows — `effectiveMaxDevices` on both sides — and that
 * nobody who was never touched notices anything.
 */
describe('DeviceLimitGate — the account\'s own limit', () => {
  it('lets a raised account in on a third device', async () => {
    const gate = new DeviceLimitGate(alwaysOn(), new FakeDevices([SAFARI_IOS, EDGE_WINDOWS], 3));
    expect(await gate.admits('user-1', ANDROID_UA)).toBe(true);
  });

  it('still refuses the device past the raised limit', async () => {
    const gate = new DeviceLimitGate(
      alwaysOn(),
      new FakeDevices([SAFARI_IOS, EDGE_WINDOWS, 'Firefox على Linux'], 3),
    );
    expect(await gate.check('user-1', ANDROID_UA)).toEqual({ admitted: false, limit: 3 });
  });

  it('holds a lowered account to one — and still lets that one device back in', async () => {
    const gate = new DeviceLimitGate(alwaysOn(), new FakeDevices([SAFARI_IOS], 1));
    expect(await gate.admits('user-1', ANDROID_UA)).toBe(false);
    expect(await gate.admits('user-1', IPHONE_UA)).toBe(true);
  });

  it('an untouched account (NULL) is held to the default, exactly as before', async () => {
    const gate = new DeviceLimitGate(alwaysOn(), new FakeDevices([SAFARI_IOS, EDGE_WINDOWS], null));
    expect(await gate.check('user-1', ANDROID_UA)).toEqual({
      admitted: false,
      limit: MAX_DEVICES_PER_ACCOUNT,
    });
  });

  /**
   * The column's CHECK keeps 0 out, so a 0 can only come from a hand edit —
   * and a hand edit must not turn into a second, unaudited ban.
   */
  it('reads an out-of-range override as the default, never as «no devices»', async () => {
    const gate = new DeviceLimitGate(alwaysOn(), new FakeDevices([], 0));
    expect(await gate.admits('user-1', ANDROID_UA)).toBe(true);
  });

  it('admits when the limit read fails — the same fail-open as the device read', async () => {
    const devices: ActiveDeviceLookup = {
      async activeDevices() {
        return [legacy(SAFARI_IOS), legacy(EDGE_WINDOWS)];
      },
      async maxDevicesFor() {
        throw new Error('connection terminated');
      },
      async isStaff() {
        return false;
      },
    };
    const gate = new DeviceLimitGate(alwaysOn(), devices);
    expect(await gate.check('user-1', ANDROID_UA)).toEqual({ admitted: true });
  });
});

describe('DeviceLimitGate — staff are never held to a limit', () => {
  it('admits an admin on a third device, with the flag on', async () => {
    const gate = new DeviceLimitGate(alwaysOn(), new FakeDevices([SAFARI_IOS, EDGE_WINDOWS], null, true));
    expect(await gate.check('admin-1', ANDROID_UA)).toEqual({ admitted: true });
  });

  it('admits staff even when the account was lowered to one device', async () => {
    const gate = new DeviceLimitGate(alwaysOn(), new FakeDevices([SAFARI_IOS], 1, true));
    expect(await gate.admits('admin-1', ANDROID_UA)).toBe(true);
  });

  it('still refuses a student on the same third device', async () => {
    const gate = new DeviceLimitGate(alwaysOn(), new FakeDevices([SAFARI_IOS, EDGE_WINDOWS], null, false));
    expect(await gate.check('student-1', ANDROID_UA)).toEqual({ admitted: false, limit: MAX_DEVICES_PER_ACCOUNT });
  });
});

describe('CachedFlag — one read per TTL, on the sign-in path', () => {
  function clockedFlag(load: () => Promise<boolean>) {
    let now = 0;
    const flag = new CachedFlag(load, false, 30_000, () => now);
    return { flag, advance: (ms: number) => (now += ms) };
  }

  it('reads once and then serves the cached value', async () => {
    let reads = 0;
    const { flag } = clockedFlag(async () => {
      reads += 1;
      return true;
    });

    expect(await flag.enabled()).toBe(true);
    expect(await flag.enabled()).toBe(true);
    expect(await flag.enabled()).toBe(true);
    expect(reads).toBe(1);
  });

  it('re-reads once the TTL has passed, so switching the flag on takes effect', async () => {
    let value = false;
    const { flag, advance } = clockedFlag(async () => value);

    expect(await flag.enabled()).toBe(false);
    value = true;
    expect(await flag.enabled()).toBe(false); // still cached
    advance(30_000);
    expect(await flag.enabled()).toBe(true);
  });

  /**
   * A failed read keeps the last known value and does NOT mark itself fresh —
   * otherwise one transient error would pin a stale answer for a full TTL,
   * including right after an instructor has just switched the flag on.
   */
  it('keeps the last known value on a failed read, and retries on the very next call', async () => {
    let fail = false;
    let reads = 0;
    const { flag, advance } = clockedFlag(async () => {
      reads += 1;
      if (fail) throw new Error('down');
      return true;
    });

    expect(await flag.enabled()).toBe(true);
    expect(reads).toBe(1);

    advance(30_000);
    fail = true;
    expect(await flag.enabled()).toBe(true); // the read threw; last known value stands
    expect(reads).toBe(2);

    // A failed read must NOT mark itself fresh. If it did, one transient error
    // would pin a stale answer for a full TTL — including right after an
    // instructor switched the flag on and is watching for it to take effect.
    fail = false;
    expect(await flag.enabled()).toBe(true);
    expect(reads).toBe(3);
  });
});
