/**
 * How long a device keeps its slot under the account's device limit — the one
 * rule `device-limit.ts` (the gate) and `SessionDeviceService.listFor` (the
 * admin card) must both apply, so it lives here and nowhere else.
 *
 * ## Signing out does not free a slot
 *
 * The gate used to count a device only while a live session stood behind it.
 * Better Auth DELETES the session row on sign-out, so «تسجيل خروج» freed the
 * slot: students signed out of phone A, signed in on a third device, signed
 * out there, signed back in on A — and the two-device limit held nobody. The
 * student «أجهزتي» page made it a button.
 *
 * Now a device holds its slot from its last sign-in until EITHER:
 *   · an operator frees it from the student's admin page (`revoked_at`
 *     stamped, or the rows erased by «تعيين كلمة سر» / ban), or
 *   · it has not signed in for `DEVICE_HOLD_DAYS` and has no live session —
 *     the session lifetime (`SESSION_SECONDS` in `auth.config.ts`, 400 days,
 *     rolling), so a device in daily use never lapses and an abandoned one
 *     eventually does without anybody's help.
 *
 * Nothing a student can do from their own account frees one. The refusal on
 * the login page carries the instructor's WhatsApp link for the legitimate
 * case (a new phone, the Facebook in-app browser counting as a second
 * «device» — see the identity caveats in `device-limit.ts`).
 *
 * ## Why a cutover date
 *
 * `session_devices` is a sign-in log and nothing ever pruned it: under the
 * OLD rule a row whose session was gone did not count, so the table holds
 * months of signed-out rows that were never «devices» in anybody's mind.
 * Counting them on the day this ships would refuse students who did nothing
 * new. So a row without a live session counts only if it was signed in on or
 * after `DEVICE_HOLD_SINCE`; older rows keep the old rule (live session only)
 * and age out of the table's relevance on their own.
 *
 * Both are written into the SQL as UTC `timestamp` arithmetic, never compared
 * against a JS `Date` parameter: `logged_in_at` and `expires_at` are
 * `timestamp WITHOUT time zone` holding UTC, and the timezone trap documented
 * on `PrismaActiveDeviceLookup.activeDeviceNames` applies to them both.
 */
export const DEVICE_HOLD_SINCE = '2026-12-06 00:00:00';
export const DEVICE_HOLD_DAYS = 400;
