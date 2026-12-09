import { z } from '@ayman/contracts/zod';
import { DEFAULT_PACING } from '@ayman/contracts/marketing/pacing';
import { SchoolStreamSchema } from '@ayman/contracts/onboarding';
import { BookOrderStatusSchema } from '@ayman/contracts/book-orders';
import { LeadStatusSchema } from '@ayman/contracts/wa-bot/schemas';
import { DailyCouponSchema } from '@ayman/contracts/marketing/daily-coupon';
import { WaHistoryFilterSchema } from '@ayman/contracts/marketing/wa-history';

/**
 * «حملة واتساب» — the shapes the admin screen, the API and the sender all
 * agree on.
 *
 * ## What a campaign IS, and the one thing it is not
 *
 * It is a frozen list of phone numbers plus one message template, drained at
 * a deliberately human speed by a number the instructor owns. It is NOT a
 * broadcast: there is no fan-out primitive anywhere in it, every recipient is
 * a row, and every row records what happened to it. That is what makes it
 * pausable, resumable, auditable, and — the part that matters — stoppable
 * after thirty wrong messages instead of four thousand.
 *
 * ## Why the audience is resolved once, at creation
 *
 * The recipient rows are written when the campaign is created, not looked up
 * per send. A campaign that re-queried «كل الطلبة» on every message would
 * change size under a run that takes days, would double-send anybody whose
 * profile was edited mid-run, and could never answer «فاضل كام». Freezing the
 * list makes the progress bar mean something.
 */

export const CAMPAIGN_STATUSES = ['draft', 'running', 'paused', 'done', 'cancelled'] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const RECIPIENT_STATUSES = ['pending', 'sent', 'failed', 'skipped'] as const;
export type RecipientStatus = (typeof RECIPIENT_STATUSES)[number];

/**
 * What the recipient table can be filtered down to — the four statuses, plus
 * two views that are not statuses at all.
 *
 * `undelivered` is the whole reason this type exists separately from
 * `RecipientStatus`. «اتبعتت وماوصلتش» is not a status a row can hold: those
 * rows ARE `sent`, and their sentness is exactly what makes them alarming.
 * It is `status = sent AND deliveredAt IS NULL`, and it is the only view that
 * would have shown the 2026-09 failure — a campaign WhatsApp accepted in full
 * and delivered to nobody, which every other filter on this screen reported
 * as a flawless run.
 */
export const RECIPIENT_FILTERS = ['all', ...RECIPIENT_STATUSES, 'undelivered'] as const;
export type RecipientFilter = (typeof RECIPIENT_FILTERS)[number];

/**
 * The placeholder the instructor types. ONE, deliberately.
 *
 * A template language is a support burden and an injection surface, and the
 * only substitution a WhatsApp blast actually needs is the name — it is what
 * makes two hundred identical messages two hundred different messages, which
 * is a deliverability property and not only a courtesy.
 */
export const NAME_TOKEN = '{{الاسم}}';
/**
 * Optional; when absent and a link is attached, the link is appended.
 *
 * On a course-aware campaign (a daily coupon, or «ناقصه شهور») this is NOT
 * `linkUrl`: it is each recipient's own subscribe page — their course, their
 * first missing month, the day's code — built by the runner. See
 * `isCourseAware`.
 */
export const LINK_TOKEN = '{{اللينك}}';

/**
 * Who gets it.
 *
 * Empty arrays mean "no filter on this axis", never "nobody" — the same
 * convention the admin list filters use, and the one the form's «الكل»
 * checkbox maps onto. `students: false, parents: false, extraPhones: []`
 * resolves to zero recipients and the API refuses to start such a campaign
 * rather than quietly running an empty one.
 */
export const AudienceSchema = z.object({
  /** The student's own number (`users.phone_number`). */
  students: z.boolean(),
  /**
   * `student_profiles.father_phone` / `mother_phone`.
   *
   * Off by default and worth its own switch: a parent never gave this
   * platform permission to message them, they only gave a contact number.
   * Reaching them is legitimate for «ابنك مذاكرش» and is not legitimate for
   * an ad, and the person choosing has to make that call per campaign.
   */
  parents: z.boolean(),
  /** `student_profiles.year` — 1/2/3. Empty = every year. */
  years: z.array(z.number().int().min(1).max(3)),
  /** `student_profiles.school_stream` — عام/لغات. Empty = every stream,
   *  same convention as `years`. `.default([])` so a campaign row written
   *  before this field existed still parses. */
  schoolStreams: z.array(SchoolStreamSchema).default([]),
  /** Enrolled in ANY of these courses. Empty = regardless of enrolment. */
  courseIds: z.array(z.uuid()),
  /**
   * Of the students matched above who are enrolled in one of `courseIds`,
   * keep only the ones who do NOT currently hold a valid grant for it —
   * "signed up but never paid" or "paid, and it lapsed." Meaningless with no
   * `courseIds` selected (there is no course to check "subscribed" against),
   * so `AudienceService` treats it as a no-op in that case. `.default(false)`
   * for the same reason as `schoolStreams` above.
   */
  notSubscribedOnly: z.boolean().default(false),
  /**
   * «لم يشترك في أي كورس» — keep only students who hold no live PAID access
   * to any course at all, and have no transfer waiting for review.
   *
   * Independent of `courseIds`, unlike `notSubscribedOnly` above: that one
   * asks "not subscribed to THIS", this one asks "not subscribed to anything",
   * which is the backlog the automatic «الحساب جاهز» nudge deliberately never
   * reaches (it only writes about sign-ups from the last week). Sending to
   * that backlog is a decision, so it is a campaign — paced, previewed and
   * pressed — rather than something a sweeper discovers on its first run.
   *
   * The platform-wide grant every first enrollment creates does NOT count as
   * a subscription here: see `NEVER_SUBSCRIBED` in the API. `.default(false)`
   * so stored campaigns still parse.
   */
  neverSubscribed: z.boolean().default(false),
  /**
   * «ناقصه شهور في الكورس المختار» — of the students who BELONG to one of
   * `courseIds` (its year and stream, or anybody who ever paid for it — the
   * subscribers report's `audience=all`), keep the ones missing at least one
   * OPEN month of it: never subscribed, or bought month 1 and not 2, or 1 and
   * 2 and not 3. A live term / course / year grant covers every month
   * (`monthSliceOf`).
   *
   * ⚠️ With this on, `courseIds` stops meaning «enrolled in»: most of the
   * people this axis exists for never pressed «اشترك» on the course and have
   * no enrolment row at all. Meaningless with no `courseIds` (no course to be
   * missing months of), so `AudienceService` treats it as a no-op there.
   *
   * Re-checked per recipient at SEND time too — a campaign takes weeks, and a
   * student who bought the missing month on day three must not be told on day
   * nine that it is missing. `.default(false)` so stored campaigns still parse.
   */
  missingMonths: z.boolean().default(false),
  /**
   * «الناس اللي اتشحن ليها، واللي ماتشحنتش ليها، واللي وصل ليها» — students
   * picked by the state of a book order they placed. Empty = no filter on this
   * axis, exactly like `years` and `courseIds` above; it never means "nobody".
   *
   * ## Why the raw `BookOrderStatusSchema` and not a vocabulary of its own
   *
   * The admin who sets this up is the same person who looks at
   * `/admin/books`, and that screen's tabs ARE these five values. A second set
   * of names for the same five states — `awaiting_shipping`, `not_paid` — would
   * read as a second set of states, and the first time the two lists disagreed
   * about anything the picker would be the one nobody trusts. The labels do the
   * translating (`copy.marketing.audienceBookOrderState`), the wire values stay
   * the ones the database already uses, and a sixth status becomes a compile
   * error in the label table rather than a checkbox that silently never appears.
   *
   * ## Where «ماتشحنتش ليها» lands, and where `address_only` does NOT
   *
   * «الناس اللي ماتشحنتش ليها» is `paid` and ONLY `paid`. The statuses are a
   * lifecycle, not flags: an order that shipped moved OFF `paid`, so `paid`
   * already means "the money arrived and the book has not left" — precisely the
   * group owed an apology.
   *
   * `address_only` is a separate checkbox and deliberately not folded in with
   * it. Someone who filled in an address and never sent a transfer is not
   * waiting on a courier and is not owed «معلش اتأخرنا» — they are owed «كمّل
   * الدفع». Same screen, same axis, different message, so it gets its own box
   * rather than being either merged (which would send an apology to people who
   * never paid) or dropped (which would leave the admin no way to reach a group
   * he can see on `/admin/books`).
   *
   * `rejected` is here for the same reason: it exists on the tab strip, the
   * student was told, and «اتصل بينا» is a real follow-up. Nothing selects it by
   * default.
   *
   * ## The match is "HAS an order in one of these states", not "their latest"
   *
   * `some`, the same shape `courseIds` uses on enrolments. A student who
   * ordered twice and had one delivered and one still waiting is in both
   * groups, which is true and is what the admin means when he asks for «اللي
   * لسه مستنيين». Soft-deleted orders count for nothing — see `AudienceService`.
   *
   * ⚠️ A GUEST order — `book_orders.user_id IS NULL`, the checkout that never
   * required an account — cannot be reached through this axis at all. See
   * `AudienceService.students()` for the whole reason and for the escape hatch;
   * it is stated there rather than here because it is a property of how the
   * audience is resolved, not of what the admin asked for.
   *
   * `.default([])` so a campaign row written before this field existed still
   * parses, same as `schoolStreams` and `notSubscribedOnly`.
   */
  bookOrderStatuses: z.array(BookOrderStatusSchema).default([]),
  /**
   * Numbers pasted by hand, already normalised to E.164 by the API.
   *
   * The riskiest audience on this list by a distance — a number that has
   * never heard of the sender is the one that blocks and reports, and blocks
   * are what actually get a WhatsApp number banned. Capped so a spreadsheet
   * cannot be pasted in wholesale.
   */
  extraPhones: z.array(z.string()).max(500),
  /**
   * «المهتمين» — numbers that wrote to the WhatsApp number first and match no
   * account (`wa_chats` with `who = lead`). Behind the `whatsapp.bot`
   * entitlement on the API side, so a stack without the bot resolves it to
   * nobody rather than to an error.
   *
   * The SAFEST audience on this list for a WhatsApp number, not the riskiest:
   * every one of these people opened the chat themselves, which is exactly
   * the condition under which WhatsApp lets a message through (see
   * `whatsapp-sent-is-not-delivered`'s nack 463).
   *
   * `.default(false)` so every campaign row written before it still parses.
   */
  leads: z.boolean().default(false),
  /**
   * Which leads. Empty = every lead that is still `new` or `contacted` — a
   * lead marked «مفيش اهتمام» asked to be left alone in all but words, and one
   * that subscribed is a student now, reached through «الطلبة». Ticking those
   * two explicitly is the only way to include them.
   */
  leadStatuses: z.array(LeadStatusSchema).default([]),
  /**
   * «كلّمني على واتساب» / «مكلّمنيش» — keep only the numbers that already
   * have a chat with the linked number, or only the ones that do not. `null`
   * is no filter. See `marketing/wa-history.ts` for where the answer comes
   * from and why it is the axis WhatsApp itself cares about.
   *
   * Applied LAST, per number, after students, parents, leads and pasted
   * numbers are merged — the question is about the phone a message goes to,
   * not about the account behind it, so a parent's number is judged as the
   * parent's chat and not the child's.
   *
   * Behind the `whatsapp.history` entitlement; a stack without it ignores the
   * field rather than narrowing to nobody. `.default(null)` so every campaign
   * row written before it still parses.
   */
  waHistory: WaHistoryFilterSchema.nullable().default(null),
});
export type Audience = z.infer<typeof AudienceSchema>;

export const EMPTY_AUDIENCE: Audience = {
  students: true,
  parents: false,
  years: [],
  schoolStreams: [],
  courseIds: [],
  notSubscribedOnly: false,
  neverSubscribed: false,
  missingMonths: false,
  bookOrderStatuses: [],
  extraPhones: [],
  leads: false,
  leadStatuses: [],
  waHistory: null,
};

/**
 * The four brakes, as the admin may set them.
 *
 * The ceilings are not the form's business — they are the product refusing to
 * be turned into a spam cannon by an impatient afternoon. `dailyCap` tops out
 * at 1000 and the gap cannot go below 5 seconds, because past those numbers
 * the question stops being "will this number get banned" and becomes "when".
 */
const PacingShape = z.object({
    minDelaySeconds: z.number().int().min(5).max(3600),
    maxDelaySeconds: z.number().int().min(5).max(3600),
    batchSize: z.number().int().min(0).max(500),
    batchPauseMinutes: z.number().int().min(0).max(720),
    dailyCap: z.number().int().min(1).max(1000),
    windowStartHour: z.number().int().min(0).max(23),
  windowEndHour: z.number().int().min(1).max(24),
});

/** The same fields with no cross-field rules — for RESPONSES, where the data
 *  is already known good and a refinement would only cost a parse. */
export const PacingViewSchema = PacingShape;

export const PacingSchema = PacingShape
  .refine((p) => p.maxDelaySeconds >= p.minDelaySeconds, {
    message: 'أقصى مدة بين الرسايل لازم تكون أكبر من أقلها أو تساويها',
    path: ['maxDelaySeconds'],
  })
  .refine((p) => p.windowEndHour > p.windowStartHour, {
    message: 'ساعة الإقفال لازم تكون بعد ساعة الفتح',
    path: ['windowEndHour'],
  });

/** The same numbers `DEFAULT_PACING` carries, as a form seed. */
export const DEFAULT_PACING_INPUT = DEFAULT_PACING;

/**
 * The message itself.
 *
 * 900 characters rather than WhatsApp's own 4096: a blast long enough to
 * scroll does not get read, and the ceiling is a design constraint on the
 * instructor rather than a technical one.
 */
/**
 * Where the message is delivered — see the `CampaignChannel` enum in
 * schema.prisma for why `whatsapp` is the default and `both` is not.
 *
 * The choice is not cosmetic: it decides who is REACHABLE. A campaign on the
 * platform can only land in the thread of a student who has an account, so a
 * pasted number and a parent's phone are unreachable on it by construction —
 * `AudienceService` still queues them, and the runner settles them as
 * `skipped` with a reason that says so rather than pretending they were sent.
 */
export const CampaignChannelSchema = z.enum(['whatsapp', 'platform', 'both']);
export type CampaignChannel = z.infer<typeof CampaignChannelSchema>;

const BodySchema = z.string().trim().min(4).max(900);

export const CampaignCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  /**
   * The message. On a «ناقصه شهور» campaign with `bodyPartial` set, this is
   * the text for a student who holds NO open month of their course (never
   * subscribed, or every month lapsed) — and for anybody the runner has no
   * course for (a parent's number, a pasted one).
   */
  body: BodySchema,
  /**
   * «للي مشترك في شهور وناقصه شهور» — the second text, for a student who holds
   * at least one open month of their course and is missing others. `null` =
   * everybody gets `body`.
   *
   * Two whole texts rather than a conditional block inside one: the instructor
   * writes and proof-reads each as the message somebody will actually get, the
   * preview shows both, and there is no template syntax to mistype on a send
   * that cannot be taken back. `.default(null)` so stored campaigns parse.
   */
  bodyPartial: BodySchema.nullable().default(null),
  /** Attached above the text as a WhatsApp image message. */
  imageAssetId: z.uuid().nullable(),
  linkUrl: z
    .string()
    .trim()
    .url()
    .refine((v) => v.startsWith('https://') || v.startsWith('http://'), {
      message: 'اللينك لازم يبدأ بـ http:// أو https://',
    })
    .nullable(),
  audience: AudienceSchema,
  pacing: PacingSchema,
  /** `.default('whatsapp')` so a client written before this field existed —
   *  and every stored campaign — still parses as what it actually was. */
  channel: CampaignChannelSchema.default('whatsapp'),
  /** «كود خصم لكل يوم» — see `marketing/daily-coupon.ts`. `null` = no code. */
  dailyCoupon: DailyCouponSchema.nullable().default(null),
})
  .refine((value) => !isCourseAware(value) || value.linkUrl === null, {
    message: 'اللينك بيتعمل لوحده لكل طالب في الحملة دي — خانة اللينك تفضل فاضية',
    path: ['linkUrl'],
  })
  .refine((value) => !value.audience.missingMonths || value.audience.courseIds.length > 0, {
    message: 'اختار الكورس اللي هنشوف الشهور الناقصة فيه',
    path: ['audience', 'courseIds'],
  });
export type CampaignCreate = z.infer<typeof CampaignCreateSchema>;

/**
 * A campaign whose `{{اللينك}}` is per recipient — their course's subscribe
 * page, their first missing month, the day's code. Either half makes it so:
 * a code needs a page to be typed into, and «ناقصك الشهر التالت» needs a link
 * that opens on the third month.
 */
export function isCourseAware(campaign: {
  audience: Pick<Audience, 'missingMonths'>;
  dailyCoupon: unknown;
}): boolean {
  return campaign.dailyCoupon !== null || campaign.audience.missingMonths;
}

/**
 * What a draft may still have changed.
 *
 * ⚠️ Written out field by field rather than `CampaignCreateSchema.partial()`.
 * `.partial()` keeps every `.default()` underneath it, which is how a rename
 * once un-published a lecture on this platform — a PATCH carrying only
 * `{ name }` arrived at the service with the whole object re-defaulted. There
 * are no defaults in the schema above precisely so that trap cannot reappear,
 * and this stays explicit so it cannot be reintroduced by adding one.
 */
export const CampaignPatchSchema = z
  .object({
    name: CampaignCreateSchema.shape.name,
    body: BodySchema,
    bodyPartial: BodySchema.nullable(),
    imageAssetId: CampaignCreateSchema.shape.imageAssetId,
    linkUrl: CampaignCreateSchema.shape.linkUrl,
    pacing: PacingSchema,
  })
  .partial();
export type CampaignPatch = z.infer<typeof CampaignPatchSchema>;

/** Live counters, computed rather than stored — see `CampaignDetail`. */
export const CampaignCountsSchema = z.object({
  total: z.number().int(),
  pending: z.number().int(),
  sent: z.number().int(),
  failed: z.number().int(),
  skipped: z.number().int(),
  /**
   * Of the `sent`, how many WhatsApp confirmed reached a DEVICE.
   *
   * Not a fifth status and not a stage after `sent` — a second axis. A
   * delivered message is still `sent`; this counts the subset of them that
   * got a second tick. `sent - delivered` is «اتبعتت ومحدش استلمها», which is
   * the number that matters and which the screen could not express at all
   * before: a campaign that WhatsApp accepted in full and delivered to nobody
   * reported «٧٤ من ٧٤ · اتبعت · ٠ فشل», identical to a perfect run.
   *
   * Rows that predate the receipt listener are permanently uncounted here —
   * their receipts were never subscribed to. See the migration.
   */
  delivered: z.number().int(),
});
export type CampaignCounts = z.infer<typeof CampaignCountsSchema>;

export const CampaignRowSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  status: z.enum(CAMPAIGN_STATUSES),
  counts: CampaignCountsSchema,
  createdAt: z.iso.datetime(),
  startedAt: z.iso.datetime().nullable(),
  finishedAt: z.iso.datetime().nullable(),
  nextSendAt: z.iso.datetime().nullable(),
  /**
   * Why the runner stopped this campaign on its own. NULL when a human
   * paused it — that needs no explanation — and NULL once they resume.
   */
  pausedReason: z.string().nullable(),
});
export type CampaignRow = z.infer<typeof CampaignRowSchema>;

/** One day's code, as the campaign screen lists it. */
export const CampaignDayCouponSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  /** The Cairo send day it was made for, `YYYY-MM-DD`. */
  day: z.string(),
  endsAt: z.iso.datetime().nullable(),
  usesCount: z.number().int(),
});
export type CampaignDayCoupon = z.infer<typeof CampaignDayCouponSchema>;

export const CampaignDetailSchema = CampaignRowSchema.extend({
  body: z.string(),
  bodyPartial: z.string().nullable().default(null),
  dailyCoupon: DailyCouponSchema.nullable().default(null),
  /** The codes this campaign has made so far, newest first. */
  dayCoupons: z.array(CampaignDayCouponSchema).default([]),
  /** `bodyPartial` rendered for the same next recipient; `null` without one. */
  previewPartial: z.string().nullable().default(null),
  imageAssetId: z.uuid().nullable(),
  imageUrl: z.string().nullable(),
  linkUrl: z.string().nullable(),
  audience: AudienceSchema,
  pacing: PacingViewSchema,
  channel: CampaignChannelSchema,
  sentToday: z.number().int(),
  /** Minutes of wall clock the remaining recipients are expected to take. */
  estimateMinutes: z.number().int(),
  /** Rendered for the first pending recipient — what the next person sees. */
  preview: z.string(),
});
export type CampaignDetail = z.infer<typeof CampaignDetailSchema>;

export const RecipientRowSchema = z.object({
  id: z.uuid(),
  phone: z.string(),
  name: z.string().nullable(),
  userId: z.string().nullable(),
  status: z.enum(RECIPIENT_STATUSES),
  attempts: z.number().int(),
  sentAt: z.iso.datetime().nullable(),
  /**
   * When a device acknowledged it — the second tick. NULL on a row that was
   * sent and never delivered, which is exactly the row worth looking at.
   */
  deliveredAt: z.iso.datetime().nullable(),
  error: z.string().nullable(),
});
export type RecipientRow = z.infer<typeof RecipientRowSchema>;

/** What the audience picker shows before anything is created. */
export const AudiencePreviewSchema = z.object({
  /** Distinct, opted-in, reachable numbers — the number that will be queued. */
  recipients: z.number().int(),
  /** Numbers dropped because the platform has no valid E.164 for them. */
  unreachable: z.number().int(),
  /** Numbers dropped because somebody replied «قف». */
  optedOut: z.number().int(),
  estimateMinutes: z.number().int(),
});
export type AudiencePreview = z.infer<typeof AudiencePreviewSchema>;

/** The sender device, as the API reports it. */
export const WHATSAPP_DEVICE_STATES = [
  'disabled',
  'unreachable',
  'disconnected',
  'linking',
  'connected',
] as const;
export type WhatsappDeviceState = (typeof WHATSAPP_DEVICE_STATES)[number];

/**
 * What WhatsApp currently allows the number to do about NEW chats — read by
 * the sidecar from WhatsApp itself (Baileys 7's reach-out timelock and
 * new-chat cap queries). On a new number this is the line that explains a
 * 463 before it happens.
 */
export const WhatsappLimitsSchema = z.object({
  /** WhatsApp is refusing new chats right now. */
  restricted: z.boolean(),
  reason: z.enum(['timelock', 'capped']).nullable(),
  /** When the restriction ends, if WhatsApp said. */
  until: z.iso.datetime().nullable(),
  quotaTotal: z.number().nullable(),
  quotaUsed: z.number().nullable(),
  capStatus: z.string().nullable(),
  checkedAt: z.iso.datetime().nullable(),
});
export type WhatsappLimits = z.infer<typeof WhatsappLimitsSchema>;

export const WhatsappDeviceSchema = z.object({
  state: z.enum(WHATSAPP_DEVICE_STATES),
  /** E.164 of the linked number, once there is one. */
  phone: z.string().nullable(),
  /** A `data:image/png;base64,…` QR, present only while `state` is linking. */
  qr: z.string().nullable(),
  /**
   * `XXXX-XXXX`, while pairing by phone number instead of QR — for linking
   * from the same phone the admin page is open on.
   */
  pairingCode: z.string().nullable().default(null),
  /** Why the last connection closed, or why the service is unreachable. */
  detail: z.string().nullable(),
  connectedAt: z.iso.datetime().nullable().default(null),
  limits: WhatsappLimitsSchema.nullable().default(null),
});
export type WhatsappDevice = z.infer<typeof WhatsappDeviceSchema>;

/** Who asked the device to send — the ledger's `source`. */
/**
 * `outreach` is «رسايل الواتساب التلقائية» — the abandoned-checkout reminder
 * and the signup nudge (`AutoOutreachSweeper`). Its own source so the device
 * page can tell an automatic message from a campaign one. `bot` is the
 * auto-reply bot's answer and `inbox` a reply typed in the WhatsApp inbox —
 * both into a chat the other side opened (`wa_chats`). `otp` is a «نسيت
 * كلمة السر» code (`modules/password-reset`) — counted against the number like
 * everything else, and never a reason for the bot or outreach to follow up.
 * `login_link` is a «رابط دخول» sent from a student's page
 * (`@ayman/contracts/admin/login-link`); the bulk ones go out as a campaign.
 */
export const WHATSAPP_SEND_SOURCES = ['campaign', 'shipping', 'outreach', 'test', 'other', 'bot', 'inbox', 'otp', 'login_link'] as const;
export type WhatsappSendSource = (typeof WHATSAPP_SEND_SOURCES)[number];

/**
 * «الإرسال في آخر ٢٤ ساعة» — the device page's answer to "is it actually
 * delivering", from the `whatsapp_sends` ledger: every message the number sent
 * through the platform, whichever feature sent it.
 */
export const WhatsappHealthSchema = z.object({
  window: z.object({
    sent: z.number().int(),
    /** Reached a device (read included). */
    delivered: z.number().int(),
    read: z.number().int(),
    refused: z.number().int(),
    /** Neither delivered nor refused yet. */
    waiting: z.number().int(),
    /** `delivered / sent`, 0–1; null below a handful of sends. */
    deliveryRate: z.number().nullable(),
  }),
  lastDeliveredAt: z.iso.datetime().nullable(),
  lastSentAt: z.iso.datetime().nullable(),
  /** Refusals in the window, grouped by WhatsApp's code, most frequent first. */
  refusals: z.array(
    z.object({
      code: z.string(),
      count: z.number().int(),
      /** The Arabic explanation (`waErrorFor`). */
      explanation: z.string(),
    }),
  ),
  /** The latest refusals, newest first. The phone is masked. */
  recent: z.array(
    z.object({
      at: z.iso.datetime(),
      phone: z.string(),
      source: z.enum(WHATSAPP_SEND_SOURCES),
      code: z.string().nullable(),
      explanation: z.string().nullable(),
    }),
  ),
  /** The number's own daily ceiling — see `device-ceiling.ts`. */
  ceiling: z.object({
    usedToday: z.number().int(),
    limit: z.number().int(),
    /** 0-based day of the warm-up ramp. */
    day: z.number().int(),
    warmingUp: z.boolean(),
  }),
});
export type WhatsappHealth = z.infer<typeof WhatsappHealthSchema>;

/**
 * «رسالة تجربة» — one message to one number, to find out what is actually
 * happening before an audience is spent finding out.
 *
 * ## Why this exists at all
 *
 * Until it did, the smallest experiment the platform permitted was firing a
 * real campaign at a real audience. When messages started being accepted by
 * WhatsApp and delivered to nobody, there was no way to ask a single question
 * of the sender — so the question was answered by seventy-four students not
 * receiving a lecture reminder.
 *
 * ## What it reports, and why each field is here
 *
 * `lid` is informational. WhatsApp has been migrating accounts from
 * phone-number addressing to a Linked Identity; the sender now runs Baileys 7,
 * which keeps the LID↔PN mapping itself and encrypts to the right identity.
 * The field is kept because it is impossible to obtain retroactively when a
 * delivery question comes up later.
 */
export const TestSendResultSchema = z.object({
  /** NULL means WhatsApp says this number has no account — nothing was sent. */
  messageId: z.string().nullable(),
  onWhatsApp: z.boolean(),
  /** What the sender addressed. */
  jid: z.string().nullable(),
  /** What WhatsApp calls it. Normally identical to `jid`. */
  serverJid: z.string().nullable(),
  /** Non-null = this account has migrated to LID addressing. */
  lid: z.string().nullable(),
});
export type TestSendResult = z.infer<typeof TestSendResultSchema>;

/**
 * What WhatsApp has said about that message since.
 *
 * `null` is «لسه ماوصلتش خبر» — NOT failure. A phone that is off legitimately
 * takes hours, and reading no-receipt-yet as failure is the exact mirror of
 * the bug where `sent` was read as delivered.
 */
export const TestSendReceiptSchema = z.object({
  messageId: z.string(),
  /** `proto.WebMessageInfo.Status`: 2 server, 3 delivered, 4 read, 0 refused. */
  status: z.number().int().nullable(),
  /** WhatsApp's refusal code when `status` is 0 — `463` and friends. */
  code: z.string().nullable().default(null),
  /** Its Arabic explanation. */
  explanation: z.string().nullable().default(null),
});
export type TestSendReceipt = z.infer<typeof TestSendReceiptSchema>;

export const OptOutRowSchema = z.object({
  phone: z.string(),
  reason: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export type OptOutRow = z.infer<typeof OptOutRowSchema>;
