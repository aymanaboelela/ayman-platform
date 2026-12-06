/**
 * What «one device» means to the device limit — a browser's own id, not only
 * its name.
 *
 * ## Why a name was not enough
 *
 * The limit used to count distinct `device_name`s («Chrome على Android»).
 * That is two words of a user agent, so every Android phone running Chrome is
 * the SAME device to it: a student could hand their account to a friend with
 * the same kind of phone and the limit would never notice. MAC addresses are
 * not visible to a web page at all, and IPs change with every network switch
 * and are shared by a whole household, so neither is an identity.
 *
 * ## What it is now
 *
 * `apps/web/proxy.ts` gives every browser a random id in the `__Host-device`
 * cookie (httpOnly, 400 days) before it can reach a sign-in form. The cookie
 * arrives with the sign-in request — the API is on the same origin — and the
 * id is stored on the `session_devices` row next to the name.
 *
 * A device is the PAIR (id, name). The name stays in the key so a copied
 * cookie does not carry a device across: the id from an Android phone pasted
 * into a laptop's browser is a different device, because the laptop is not
 * «Chrome على Android».
 *
 * The price, accepted by the platform owner: a browser whose cookies are
 * cleared, or a private window, is a NEW device and needs the instructor to
 * free a slot from the student's admin page.
 *
 * ## Rows without an id
 *
 * Every row written before this shipped, and every client that sends no
 * cookie (the native app signs in with a bearer token), has `device_id NULL`
 * and is keyed by its name alone — exactly the old rule.
 *
 * A browser that has an id signing in where its own name-only rows are still
 * on the list is the same device arriving with its new id. It is admitted
 * (`admitsDevice`) and `SessionDeviceService.recordLogin` stamps its id onto
 * those rows, so the legacy name stops existing as a separate device and the
 * next browser of that kind must find its own room. The one window this
 * leaves — a same-kind device claiming the legacy rows first — is no wider
 * than the name-only rule it replaces, and it closes for good on the first
 * claim.
 */

/** Minted by `apps/web/proxy.ts` (`ensureDeviceCookie`); keep the two in step. */
export const DEVICE_COOKIE = '__Host-device';

/**
 * `randomUUID()` output, nothing else. The value is client-controlled; this
 * keeps junk, oversized strings and anything that is not what the proxy
 * minted out of the table. An invalid value is treated as no cookie at all.
 */
const DEVICE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ActiveDevice {
  deviceId: string | null;
  deviceName: string;
}

/** The identity the limit counts. See the module comment for why the name stays in it. */
export function deviceKey(device: ActiveDevice): string {
  return device.deviceId ? `id:${device.deviceId.toLowerCase()}|${device.deviceName}` : `name:${device.deviceName}`;
}

/** The device id carried by a `Cookie` header, or `null` when absent or malformed. */
export function readDeviceId(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() !== DEVICE_COOKIE) continue;
    const value = part.slice(eq + 1).trim();
    return DEVICE_ID.test(value) ? value.toLowerCase() : null;
  }
  return null;
}

/**
 * The cookie header off whatever Better Auth hands a hook: an endpoint
 * context (`headers` or `request`) inside a request, `null` outside one. Same
 * shape the referral attribution in `auth.config.ts` reads.
 */
export function cookieHeaderOf(context: unknown): string | null {
  const ctx = (context as { headers?: Headers; request?: Request } | null) ?? null;
  return ctx?.headers?.get('cookie') ?? ctx?.request?.headers.get('cookie') ?? null;
}
