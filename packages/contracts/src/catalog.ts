import { z } from '@ayman/contracts/zod';
import { CourseMonthSchema } from '@ayman/contracts/months';
import { CourseEmphasisSchema } from '@ayman/contracts/content';

/**
 * The PUBLIC read shapes. Anything absent here is absent from the wire — this
 * file is the allowlist the catalog serializer is tested against, which is why
 * it does not simply mirror the Prisma models. `status`, `priceCents`,
 * `instructorId`, `coverKey`-adjacent internals and every draft row stop here.
 */
/**
 * ⚠️ There is deliberately NO `videoExternalId` here, and adding one back is a
 * security regression, not a feature.
 *
 * It used to be present "for free previews only", which put a playable YouTube
 * id in an `@Public()` response — the public course page embedded it, and
 * `videoObjectJsonLd` announced it a second time in the same document. Anyone
 * could watch without ever having an account.
 * `2026-08-03-login-gated-content-design.md` §4.1 is the decision: no lesson
 * content of any kind reaches an anonymous caller, free or not. The id now
 * lives only behind `GET /api/lessons/:lessonId/player`, which requires a
 * session AND an active enrollment.
 *
 * The field is removed from this ALLOWLIST rather than filtered in
 * `CatalogService` on purpose: this file is what the serializer is typed
 * against, so re-adding the id to the wire is a compile error rather than a
 * one-line change nobody reviews.
 */
export const CatalogLessonSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  kind: z.enum(['video', 'quiz', 'attachment', 'text']),
  estimatedSeconds: z.number().int().min(0),
  /**
   * Still meaningful — it marks the lesson that leads the outline — but it no
   * longer implies "playable by strangers". Not a key to anything.
   */
  isFreePreview: z.boolean(),
  durationSeconds: z.number().int().min(0).nullable(),
  /**
   * مدارس عام / مدارس لغات. Public on purpose: it is a label a visitor needs
   * in order to tell whether an outline entry is meant for them, and it
   * unlocks nothing — unlike `videoExternalId` above, which is why that one is
   * absent and this one is not.
   */
  forGeneral: z.boolean(),
  forLanguages: z.boolean(),
  /**
   * «المحاضرة دي تابعة لشهر كام» — the curriculum months that open this
   * lecture, as ids into this course's own `months` list.
   *
   * PUBLIC, and in the same class as `forGeneral` one line up: it is course
   * STRUCTURE, not a fact about the student looking at it, so it costs the
   * cached document nothing and unlocks nothing. What it buys is the only
   * thing that lets a padlock say WHICH month — without it the locked-lecture
   * dialog can only say «شهر مش داخل في اشتراكك», which names nothing to buy.
   *
   * Empty on every lesson of a course with no months, and a real state even on
   * one that has them: an untagged lecture reaches term and yearly subscribers
   * and no monthly one.
   */
  monthIds: z.array(z.uuid()),
});

export const CatalogSectionSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  summary: z.string().nullable(),
  /** «صورة الوحدة» — see `OutlineSectionSchema.coverKey`. */
  coverKey: z.string().nullable().default(null),
  lessons: z.array(CatalogLessonSchema),
});

export const CatalogCourseSchema = z.object({
  /**
   * اكتمل نزول المحتوى — the instructor's own statement that the syllabus is
   * fully uploaded, NOT anything derived from the lesson count.
   *
   * Every «خلصت الكورس» on the platform used to mean `clearedLessons ===
   * totalLessons`, and `totalLessons` is only what has been published so far.
   * A student who watched the one lecture of a course still being recorded was
   * told they had finished it. So the word is gated on this, and a course that
   * is still filling up says «خلّصت اللي نزل» instead — true either way.
   *
   * ⚠️ Never an access decision, and it does not move the exam gate: the gate
   * asks whether the student cleared the lectures that EXIST, which is a
   * different question and stays answered the same way.
   */
  contentComplete: z.boolean(),
  id: z.uuid(),
  slug: z.string(),
  title: z.string(),
  subtitle: z.string().nullable(),
  systemSlug: z.string(),
  systemNameAr: z.string(),
  year: z.number().int().min(1).max(3),
  trackLabelAr: z.string().nullable(),
  subjectNameAr: z.string(),
  coverKey: z.string().nullable(),
  lessonCount: z.number().int().min(0),
  totalSeconds: z.number().int().min(0),
  /**
   * How many terms the course sells right now (open and priced). The card
   * shows «ترم أول + ترم تاني» instead of the monthly price once there are
   * two — a split course is bought by the term, and «150 ج / الشهر» on its
   * card quoted a plan the subscribe page no longer leads with. Optional so a
   * web build newer than the API parses during a deploy.
   */
  termCount: z.number().int().min(0).optional(),
  forGeneral: z.boolean(),
  forLanguages: z.boolean(),
  /**
   * The card's badge and its one-line note. Both nullable and both purely
   * presentational — see `CourseEmphasis` in schema.prisma. A client that
   * ignores them renders exactly the catalog it rendered before.
   */
  emphasis: CourseEmphasisSchema.nullable(),
  emphasisNote: z.string().nullable(),
  /**
   * EGP cents, `null` when that plan is not for sale — public on purpose, so
   * a visitor with no session can see what a course costs before signing up.
   * Never used to decide access; see `Course.monthlyPriceCents`'s own note.
   */
  /*
   * ⚠️ `.describe()` beside a JSDoc block that already says «EGP cents», and it
   * is not a duplicate. `z.toJSONSchema` reads Zod METADATA, not JSDoc, so this
   * sentence is the only copy of the unit that reaches `/openapi.json` — which
   * publishes these fields as a bare unbounded integer. Measured 2026-09-15:
   * the live 22 KB document contains zero occurrences of «EGP» and zero of
   * «currenc», so an agent reading it sees `15000` and has to guess whether
   * that is 150 pounds, 15000 pounds, or dollars. The ARD manifest points price
   * questions at this very document.
   */
  monthlyPriceCents: z
    .number()
    .int()
    .nullable()
    .describe('Egyptian piastres. 15000 is 150 EGP (ج.م). null when this plan is not for sale.'),
  /**
   * Can the monthly plan be BOUGHT right now — as opposed to «does it have a
   * price». `false` on a course sold by curriculum month with every month
   * closed: the price still stands and the course is still paid, but there is
   * no month to buy, and the «شهر» card that used to show anyway always failed
   * at checkout.
   *
   * ⚠️ Read it only through the price (`monthlyForSaleCents` on the web), never
   * alone, and never for «is this course free?» — that question stays on the
   * price. `.default(true)`: an older API or a cached payload without the field
   * reads as the behaviour before it existed.
   */
  monthlyOnSale: z
    .boolean()
    .default(true)
    .describe(
      'Whether the monthly plan can be bought right now. false when the course sells by curriculum month and no month is open; monthlyPriceCents still states the price and the course is still paid.',
    ),
  quarterlyPriceCents: z
    .number()
    .int()
    .nullable()
    .describe('Egyptian piastres. 30000 is 300 EGP (ج.م). null when this plan is not for sale.'),
  /** EGP cents, `null` when this plan is not for sale — a full-year
   *  subscription, same public-pricing reasoning as the two above. */
  yearlyPriceCents: z
    .number()
    .int()
    .nullable()
    .describe('Egyptian piastres. 95000 is 950 EGP (ج.م). null when this plan is not for sale.'),
  /**
   * «عرض» — the month's and the year's sale price, and when the offer ends
   * (`null` = open-ended). Only a LIVE sale is published: the API drops one
   * whose date has passed. A cached payload can still carry one that ended
   * since, so the web reads them through `activeSalePrice` and never alone.
   * Optional, so a payload from before the fields existed — and every
   * fixture that predates them — reads as no sale.
   */
  saleMonthlyPriceCents: z
    .number()
    .int()
    .nullish()
    .describe('Egyptian piastres. The monthly price during a running offer; null when there is none.'),
  saleYearlyPriceCents: z
    .number()
    .int()
    .nullish()
    .describe('Egyptian piastres. The yearly price during a running offer; null when there is none.'),
  saleEndsAt: z.iso.datetime().nullish().describe('When the running offer ends; null when open-ended.'),
  /**
   * الكتاب الورقي — `null` when this course has no printed textbook to
   * order, which is what gates «اطلب الكتاب» everywhere it can appear: the
   * public course page, and the signed-in dashboard's `EnrolledCourseCard`
   * (see `EnrolledCourse` in `progress.ts`, which mirrors this same pair).
   * Public on the LIST too, not just the detail read, for the same reason
   * the subscription prices above are: a visitor browsing the catalog
   * should see what a book costs before ever opening the course. Independent
   * of `monthlyPriceCents`/etc — a free course can still sell a book.
   */
  bookTitle: z.string().nullable(),
  bookPriceCents: z
    .number()
    .int()
    .nullable()
    .describe('Egyptian piastres. 25000 is 250 EGP (ج.م). null when this course has no printed book.'),
  publishedAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

/**
 * The `?stream=` filter on the public list. `both` is not a value: a visitor
 * asking for عام wants every course a عام student can take, which includes the
 * ones that serve both — so the filter is a membership test, not an equality
 * one, and there is no third option to offer.
 */
export const CatalogStreamFilterSchema = z.enum(['general', 'languages']);
export type CatalogStreamFilter = z.infer<typeof CatalogStreamFilterSchema>;

/**
 * الترم الأول / الترم الثاني — a THIRD purchase option alongside
 * `monthlyPriceCents`/`quarterlyPriceCents`, public for the same reason those
 * two are: a visitor with no session can see what a term costs before
 * signing up. Only OPEN, PRICED terms are ever in this list — see
 * `CatalogService.findBySlug`'s own query filter; a closed or unpriced term
 * is not for sale and has no reason to appear on a public page.
 */
export const CatalogCourseTermSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  priceCents: z.number().int().describe('Egyptian piastres. 45000 is 450 EGP (ج.م).'),
  /** «عرض» on this term — ends with the course's `saleEndsAt`. */
  salePriceCents: z
    .number()
    .int()
    .nullish()
    .describe('Egyptian piastres. The term price during a running offer; null when there is none.'),
  /** «كارت الترم» — the line under the term's name on the subscribe card.
   *  `nullish` so a web build that lands before its API still parses. */
  subtitle: z.string().nullish(),
  /** «صورة الترم» — a storage KEY, never a URL (the `coverKey` rule
   *  everywhere else); the web turns it into one with `mediaUrl()`. */
  coverKey: z.string().nullish(),
});
export type CatalogCourseTerm = z.infer<typeof CatalogCourseTermSchema>;

/**
 * A term that EXISTS and is not on sale yet — «الترم التاني» while the first
 * one is running. A name and nothing else: no price (it may not have one), and
 * nothing a checkout could act on. It is published so a screen that lists the
 * ways to subscribe can say «الترم التاني — لسه ما اتفتحش» instead of pretending
 * the year has one term.
 *
 * ⚠️ Never a row to SELL. `terms` above stays the only list of things a claim
 * may name, and `SubmitPaymentSchema` plus the server's own read are what
 * refuse anything else; this list is display only.
 */
export const CatalogUpcomingTermSchema = z.object({
  id: z.uuid(),
  title: z.string(),
});
export type CatalogUpcomingTerm = z.infer<typeof CatalogUpcomingTermSchema>;

export const CatalogCourseDetailSchema = CatalogCourseSchema.extend({
  description: z.string().nullable(),
  terms: z.array(CatalogCourseTermSchema),
  /**
   * `.optional()`, not `.default([])`: an API one deploy behind the web does
   * not send the key at all, and that must read as «none» rather than fail the
   * parse of a payload every checkout depends on. See
   * `CatalogService.findBySlug` for which terms count as upcoming.
   */
  upcomingTerms: z.array(CatalogUpcomingTermSchema).optional(),
  /**
   * «الأشهر اللي يقدر يشترك فيها» — the curriculum months this course sells,
   * OPEN ones only, in `monthIndex` order.
   *
   * EMPTY is the normal state and is load-bearing: a course with no months is
   * still sold on the old rolling monthly plan, and the subscribe panel shows
   * the plain «شهر» card it always did. A non-empty list is what turns that
   * card into a picker. This says WHICH months; `monthlyOnSale` says WHETHER
   * «شهر» is sold at all — empty with `monthlyOnSale: false` is a course sold
   * by month with none open, the one state this array alone could not tell
   * from a course with no months.
   */
  months: z.array(CourseMonthSchema),
  sections: z.array(CatalogSectionSchema),
  /**
   * The admin's own «لسه هننزل قريبًا» wording — `null` when they have not set
   * one, which is most courses. The page only renders this (or the platform's
   * stock fallback) while `lessonCount` is `0`; a non-empty course carries
   * whatever an admin typed here too, but nothing reads it.
   */
  comingSoonNote: z.string().nullable(),
});

/**
 * Zero real lectures published yet — the same rule
 * `DashboardService`/`CourseProgressService`/`CatalogService` already apply
 * server-side to produce `lessonCount`/`totalLessons`
 * (`isPublished && section.isPublished && kind != 'quiz'`, PR #232).
 *
 * A course CAN be published with no lecture at all — `CourseService.setStatus`
 * only requires one published lesson of ANY kind, which a lone quiz (an exam
 * scaffold, say) satisfies — so "published" alone never implied "has
 * something to watch". This is the one place that turns the already-correct
 * count into the display decision, so the course page, the enrolled-course
 * card and the library card cannot each invent their own threshold.
 *
 * ⚠️ `totalSeconds === 0` as well as `lessonCount === 0`, because the count
 * alone was being defeated by a PLACEHOLDER. Read off production 2026-09-15:
 * `programming-cs-year1-2027-general` and `-languages` each carry one
 * `kind: 'text'` row titled «لسه اول محاضره هتنزل قريب جداً», which makes
 * `lessonCount` 1 and `totalSeconds` 0 — so the «قريبًا» panel did not render,
 * and the course published four purchasable Offers beside a description
 * promising recorded lectures. There is nothing to watch; the duration is the
 * honest test.
 *
 * ⚠️ NEVER gate this on `contentComplete`. That is the instructor's manual
 * «اكتمل نزول المحتوى» flag and it is `false` on every live course including
 * the four-hour foundation one — see its own note above. Using it here would
 * stamp "coming soon" on the entire catalogue, which is the `price: '0'`
 * mistake pointed the other way.
 */
export function isComingSoon(course: { lessonCount: number; totalSeconds: number }): boolean {
  return course.lessonCount === 0 || course.totalSeconds === 0;
}

export const CatalogListSchema = z.object({
  courses: z.array(CatalogCourseSchema),
  total: z.number().int().min(0),
});

export type CatalogLesson = z.infer<typeof CatalogLessonSchema>;
export type CatalogSection = z.infer<typeof CatalogSectionSchema>;
export type CatalogCourse = z.infer<typeof CatalogCourseSchema>;
export type CatalogCourseDetail = z.infer<typeof CatalogCourseDetailSchema>;
export type CatalogList = z.infer<typeof CatalogListSchema>;
