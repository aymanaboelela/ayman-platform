import { z } from '@ayman/contracts/zod';
// The PACKAGE SUBPATH, never `./homework` — hazard H3. `apps/api` imports this
// module for a runtime value, so a relative extensionless specifier
// typechecks, lints, passes every test and then throws ERR_MODULE_NOT_FOUND
// the moment the API boots. See `content.ts`'s own note at length.
import { StudentHomeworkSchema } from '@ayman/contracts/homework';
// Same rule, same reason — the subpath, not `./video`.
import { PlayerVideoMirrorSchema } from '@ayman/contracts/video';

/* ────────────────────────────────────────────────────────────────────────
 * The completion rule.
 *
 * Auto-completion requires BOTH thresholds. Either one alone is trivially
 * defeated:
 *   • position only  → drag the scrubber to the end (Open edX's
 *     COMPLETION_VIDEO_COMPLETE_PERCENTAGE = 0.95 has exactly this hole)
 *   • watch-time only → leave the tab playing in the background and never
 *     look at it
 * Requiring both means the student must have reached the end AND spent a
 * real share of the runtime getting there — "a real share" measured at the
 * fastest speed the player offers, not at 1×.
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * The fastest speed the player offers (`SPEEDS` in `player-chrome.tsx`, held
 * to this by its test).
 *
 * It matters to the rule because `watchedSeconds` is WALL-CLOCK time: every
 * heartbeat is intersected with the server's own clock (see
 * `allowedHeartbeatSeconds`), so a student on 2× earns one second per second
 * while the video moves two. A watch threshold written in video seconds is
 * therefore unreachable above a certain speed — at 0.7 it was 60% at best on
 * 2×, and every lecture watched that way, start to finish, sat in «المتراكم»
 * forever. Students noticed before we did.
 */
export const MAX_PLAYBACK_RATE = 2;

/**
 * 0.9, not 0.95: the last minutes of a lecture are the goodbye, and on an
 * hour-long one 5% is three minutes of it. A student who closed the tab there
 * had watched the lecture.
 */
export const VIDEO_POSITION_THRESHOLD = 0.9;
/** 70% of the runtime at the fastest speed the player offers — see
 *  `MAX_PLAYBACK_RATE`. Still far above what dragging the scrubber earns. */
export const VIDEO_WATCHED_THRESHOLD = 0.7 / MAX_PLAYBACK_RATE;

/** The client posts one heartbeat per 10s of playback. */
export const HEARTBEAT_INTERVAL_MS = 10_000;

/**
 * Hard cap on what a single heartbeat may claim. 15 > 10 so a throttled
 * background tab can still report one late tick — and no more than one.
 */
export const MAX_HEARTBEAT_DELTA_SECONDS = 15;

/**
 * Slack added to the server-measured gap between heartbeats, absorbing
 * scheduling jitter and network latency. Deliberately tiny: it is the only
 * thing a flooder can actually harvest, and 15 requests/min × 2s = 30s is
 * strictly worse than the 60s an honest minute of playback yields.
 */
export const HEARTBEAT_CLOCK_GRACE_SECONDS = 2;

/** Text and attachment lessons complete after this much dwell on the page. */
export const DWELL_COMPLETE_MS = 5_000;

/**
 * How long a gap between heartbeats ends a viewing SITTING.
 *
 * `lesson_view_sessions` records one row per sitting, and this is the rule
 * that decides where one ends and the next begins: a heartbeat inside the gap
 * extends the open row, one outside it starts a new one.
 *
 * 30 minutes, chosen against what the two failure modes cost. Too short and a
 * student who pauses to make tea has their evening split into four entries
 * that each claim a separate start time. Too long and a morning and an evening
 * session merge into one row claiming they watched from 09:00 to 21:00 — which
 * is the worse error, because the timeline's whole promise is "when", and a
 * twelve-hour sitting is a visibly false statement rather than a slightly
 * fragmented true one.
 *
 * It lives here rather than in `apps/api` for the same reason the completion
 * thresholds do: one tested constant, shared by the server that enforces it
 * and by any client that wants to explain it.
 */
export const VIEW_SESSION_GAP_SECONDS = 30 * 60;

export interface VideoProgressSnapshot {
  durationSeconds: number;
  maxPositionSeconds: number;
  watchedSeconds: number;
}

/**
 * The authority. Called by the server on every heartbeat; the client may call
 * it only to mirror the expected outcome, and must reconcile to whatever the
 * server actually returned.
 */
export function isVideoAutoComplete(snapshot: VideoProgressSnapshot): boolean {
  // An unknown duration makes every ratio meaningless — and would make the
  // thresholds trivially satisfiable at 0. Such a lesson can only be finished
  // with the manual button.
  if (snapshot.durationSeconds <= 0) return false;

  const positionOk =
    snapshot.maxPositionSeconds >= VIDEO_POSITION_THRESHOLD * snapshot.durationSeconds;
  const watchedOk = snapshot.watchedSeconds >= VIDEO_WATCHED_THRESHOLD * snapshot.durationSeconds;

  return positionOk && watchedOk;
}

/**
 * 0..1 with at most 4 decimals, matching the `numeric(5,4)` column exactly so
 * what we write is what Postgres stores — no silent rounding surprises when
 * the value is read back and compared.
 */
export function videoCompletionFraction(snapshot: VideoProgressSnapshot): number {
  if (snapshot.durationSeconds <= 0) return 0;
  if (isVideoAutoComplete(snapshot)) return 1;

  const raw = snapshot.watchedSeconds / snapshot.durationSeconds;
  const clamped = Math.min(Math.max(raw, 0), 1);
  return Math.round(clamped * 10_000) / 10_000;
}

/**
 * How many seconds a heartbeat is allowed to add, given how much wall-clock
 * time the SERVER measured since the previous heartbeat on this row.
 *
 * This is what makes "the server accumulates" true rather than aspirational:
 * ten heartbeats fired inside the same second buy ten grace windows, not ten
 * deltas, and no sequence of requests can ever accumulate watch time faster
 * than time itself passes.
 */
export function allowedHeartbeatSeconds(claimedDelta: number, elapsedSeconds: number): number {
  const claimed = Math.min(Math.max(Math.floor(claimedDelta), 0), MAX_HEARTBEAT_DELTA_SECONDS);
  const wallClock = Math.max(Math.floor(elapsedSeconds), 0) + HEARTBEAT_CLOCK_GRACE_SECONDS;
  return Math.min(claimed, wallClock);
}

/* ────────────────────────────────────────────────────────────────────────
 * Wire contracts. One schema, two consumers: NestJS validates requests with
 * it through `createZodDto`, and `apiGet`/`apiPost` parse responses with it.
 * ──────────────────────────────────────────────────────────────────────── */

// `LessonKind`/`LessonKindSchema` are Plan 3's, declared and exported from
// `./content`. This module needs the same enum shape to build outline/player
// schemas but deliberately does NOT import `./content` (a relative import
// inside a contracts leaf module that apps/api imports as a value breaks
// Node's native ESM loader at real runtime — see `onboarding.dto.ts`'s
// comment for the full reasoning) and deliberately does NOT `export` this
// local copy (an unexported binding of the same name cannot collide with
// `./content`'s exported one when both flow through the root barrel).
const lessonKindSchema = z.enum(['video', 'quiz', 'attachment', 'text']);

/** Same rule, same reason: a local unexported copy of `./content`'s
 *  `LessonResourceKindSchema`. Importing it here would be the exact relative
 *  value-import the comment above forbids. The two are kept in step by
 *  `progress.spec.ts`, which asserts the member lists are identical — a drift
 *  between them fails a test rather than a production request. */
const lessonResourceKindSchema = z.enum(['presentation', 'video', 'document', 'link']);

export const LessonProgressStateSchema = z.enum([
  'not_started',
  'in_progress',
  'completed',
  'passed',
  'failed',
]);

/**
 * How a lesson came to be complete. `auto` earned both video thresholds,
 * `dwell` sat on a text/attachment lesson for 5s, `manual` pressed the
 * button. Keeping them apart is the only way to answer "is our content
 * actually being watched?" — a single boolean would blend the three forever.
 */
export const CompletionSourceSchema = z.enum(['auto', 'manual', 'dwell']);

export const LessonProgressSchema = z.object({
  lessonId: z.string(),
  state: LessonProgressStateSchema,
  completion: z.number().min(0).max(1),
  watchedSeconds: z.number().int().min(0),
  maxPositionSeconds: z.number().int().min(0),
  openCount: z.number().int().min(0),
  completedAt: z.iso.datetime().nullable(),
  completedVia: CompletionSourceSchema.nullable(),
});

/**
 * `.strict()` so `{ completed: true }`, `{ completion: 1 }` or `{ score: 100 }`
 * are 400s, not silently-stripped fields (Global Constraint 8). `delta` is
 * capped at the schema level too — the wall-clock clamp in the service is the
 * real control, this is just the cheapest possible rejection.
 */
export const HeartbeatRequestSchema = z
  .object({
    position: z.number().int().min(0).max(86_400),
    delta: z.number().int().min(0).max(MAX_HEARTBEAT_DELTA_SECONDS),
  })
  .strict();

/** Deliberately empty and strict: the manual button carries no payload. */
export const EmptyBodySchema = z.object({}).strict();

export const HeartbeatResponseSchema = z.object({
  progress: LessonProgressSchema,
  /** Server-decided, this request only. The client mirrors it; it never computes it. */
  justCompleted: z.boolean(),
  courseProgressPercent: z.number().min(0).max(100),
});

export const EnrollmentSchema = z.object({
  id: z.string(),
  courseId: z.string(),
  courseSlug: z.string(),
  // RECONCILED: must match Plan 3's canonical EnrollmentStatus exactly.
  status: z.enum(['active', 'suspended', 'expired', 'revoked', 'completed']),
  progressPercent: z.number().min(0).max(100),
  lastLessonId: z.string().nullable(),
  enrolledAt: z.iso.datetime(),
  completedAt: z.iso.datetime().nullable(),
  /**
   * Whether a LIVE `AccessGrant` stands behind this enrollment right now —
   * the question `status` looks like it answers and does not.
   *
   * Nothing ever writes `status: 'expired'`. A lapsed subscription is a
   * revoked or elapsed grant; the enrollment row stays `active`, which is
   * correct (the course is still the student's, and so is their progress) but
   * made every reader that treated «has a row» as «has access» send a lapsed
   * student away from the one page that sells them a renewal. See
   * `EnrollmentService.listOwn` for the loop that caused.
   *
   * `false` means: still theirs, cannot open a lesson, needs to pay. Show the
   * course; do NOT route them into it.
   */
  accessActive: z.boolean(),
});

/**
 * `POST /api/courses/:courseId/enroll`, as the course page's single
 * "نبدأ الكورس" button reads it.
 *
 * Only the two fields that button needs are declared: Zod strips the rest, so
 * the route's `access` object (an internal denial-reason union) never has to be
 * mirrored on the client. `resumeLessonId` is `null` only for a published
 * course with no published lessons — the button renders disabled rather than
 * navigating to a lesson that does not exist.
 */
export const EnrollResponseSchema = z.object({
  enrollmentId: z.string(),
  resumeLessonId: z.string().nullable(),
});

/* ── the player payloads ─────────────────────────────────────────────── */

/**
 * Server-computed, never inferred by the client. `state` is what the student
 * DID; `gate` is what they may do next — two different questions that a single
 * enum would conflate (a `failed` lesson is not cleared, but it is still
 * available to retry).
 */
export const GateStateSchema = z.enum(['cleared', 'available', 'locked']);
export type GateState = z.infer<typeof GateStateSchema>;

export const OutlineLessonSchema = z.object({
  id: z.string(),
  title: z.string(),
  kind: lessonKindSchema,
  position: z.number().int(),
  estimatedSeconds: z.number().int().nullable(),
  isFreePreview: z.boolean(),
  state: LessonProgressStateSchema,
  completion: z.number().min(0).max(1),
  /** The lock the UI draws. Cosmetic — the routes re-derive it per request. */
  gate: GateStateSchema,
  /** True for the course's final exam, which unlocks only when all else clears. */
  isExam: z.boolean(),
  /**
   * The curriculum month to NAME when this row is locked, or `null`.
   *
   * `gate: 'locked'` has two causes now — the final exam waiting on work, and a
   * month the subscription does not cover — and they need opposite dialogs.
   * `isExam` tells them apart; this is what the month one has to say in order
   * to be worth drawing at all («المحاضرة دي في «شهر ٣»»), and the thing its
   * CTA carries as `?month=`.
   *
   * Resolved SERVER-side, and `null` whenever exactly one OPEN month cannot be
   * named — the lecture is in none, in several, or in a month that is closed
   * for subscription. The same three-into-one collapse `buildCourseOutline`
   * makes for the library outline, for the same reason: picking one of several
   * would be picking which month to sell on the instructor's behalf.
   */
  month: z
    .object({ id: z.uuid(), title: z.string(), lessonCount: z.number().int().min(0) })
    .nullable(),
});

export const OutlineSectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  position: z.number().int(),
  /**
   * «صورة الوحدة» — `CourseSection.coverKey`, a storage key the web turns into
   * a `/media/` URL. `.default(null)` so a payload from an API still on the
   * previous build parses during a rolling deploy; the reader draws the
   * generated tile for `null` either way.
   */
  coverKey: z.string().nullable().default(null),
  lessons: z.array(OutlineLessonSchema),
});

export const CourseOutlineSchema = z.object({
  course: z.object({
    id: z.string(),
    slug: z.string(),
    title: z.string(),
    /**
     * الكتاب الورقي — same pair `EnrolledCourse` carries, `null` when this
     * course has no printed textbook to order. Lets `CourseOutlineSidebar`
     * offer its own «اطلب الكتاب» link while a student is actually watching
     * a lesson — arguably the moment they are most "inside" the course.
     */
    bookTitle: z.string().nullable(),
    bookPriceCents: z.number().int().nullable(),
    /**
     * The storage KEY, never a URL — same rule `EnrolledCourse.coverKey` and
     * `CatalogCourse.coverKey` follow. `CourseArt` turns it into a URL (or
     * falls back to the generated scene when it is `null`), for
     * `CourseDetailsCard`'s thumbnail — the one place inside the player that
     * needed it, so it was not on this DTO before.
     */
    coverKey: z.string().nullable(),
    /** Labels the coverless fallback and the details card's subject tag,
     *  exactly as `CatalogCourse.subjectNameAr` does everywhere else. */
    subjectNameAr: z.string(),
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
    /**
     * Draw the student's phone number beside their name over an uploaded
     * lecture — the instructor's per-course switch. The default only exists
     * so a web build that lands a minute before its API still parses.
     */
    watermarkPhone: z.boolean().default(false),
    /** Draw the student's NAME over the lecture — on unless the teacher turned it off. */
    watermarkName: z.boolean().default(true),
    /**
     * «جروب الدفعة» — this cohort's own WhatsApp group, or `null` when the
     * course has none (which is the default, and stays the default:
     * «أوقات برضه ممكن أنا ما أعملش جروب أصلاً»).
     *
     * Carried on the OUTLINE rather than on the lesson payload because both
     * surfaces that show it — the player's sidebar and `/library/[slug]` —
     * already fetch this, and because it is stable across lesson navigations
     * while the lesson body is not.
     *
     * NEVER on the public catalog DTO. A cohort group whose invite is readable
     * by anyone who can load the marketing page is not a cohort group; this
     * endpoint is behind an active enrolment, which is exactly the audience.
     */
    whatsappGroupUrl: z.string().nullable(),
  }),
  sections: z.array(OutlineSectionSchema),
  enrollmentId: z.string(),
  progressPercent: z.number().min(0).max(100),
  lastLessonId: z.string().nullable(),
  completedLessons: z.number().int().min(0),
  totalLessons: z.number().int().min(0),
  /**
   * Seconds, summed across this course's published, non-quiz lessons — the
   * same predicate `isLecture` in `CatalogService` applies to `lessonCount`,
   * so a quiz's estimate (always `0` in practice, but not guaranteed by the
   * schema) can never inflate a figure students read as "how long is this
   * course".
   *
   * Per lesson, this follows the SAME rule `CatalogCourse.totalSeconds`
   * uses: a video's real `LessonVideo.durationSeconds` wins over the
   * manually-set `Lesson.estimatedSeconds`, which falls back only for
   * lesson kinds with no duration of their own (text, or a video lesson
   * somehow missing its `LessonVideo` row). `estimatedSeconds` alone was
   * never populated for real video lessons, which is why «إجمالي الوقت»
   * used to read "٠ د" for a course that was actually over an hour long.
   *
   * Still its own field rather than reusing `CatalogCourse.totalSeconds`
   * directly: that one counts every lesson kind (right for a public course
   * card advertising runtime before enrolment), while this one excludes
   * quizzes for `CourseDetailsCard`'s «إجمالي الوقت» stat.
   */
  totalEstimatedSeconds: z.number().int().min(0),
  /**
   * Null when the course has no exam. The one lesson the outline may draw a
   * lock on — see `resolveGate`, which no longer gates anything else.
   */
  examLessonId: z.string().nullable(),
  /**
   * «شهور جديدة اتفتحت» — the OPEN months of this course the student does not
   * hold yet, for the card that sells them from inside the course.
   *
   * It is the only door there is. `proxy.ts` sends an enrolled student from
   * the course page to their library, and the month padlock only exists on a
   * lecture — so «شهر ٢» opened with no lecture in it yet had no padlock, no
   * page and no button anywhere a student holding «شهر ١» could reach. Every
   * one of them was locked out of buying it.
   *
   * `null` when there is nothing to offer: a course that does not sell by
   * month, a student whose term / year / «٣ شهور» already opens every month,
   * or one who owns every open month. `pending` says a claim for this course
   * is waiting in the review queue, which the checkout would refuse a second
   * of anyway. Defaulted so a web build that lands before its API still parses.
   */
  monthOffer: z
    .object({
      months: z
        .array(
          z.object({
            id: z.uuid(),
            title: z.string(),
            lessonCount: z.number().int().min(0),
            priceCents: z.number().int().min(0),
          }),
        )
        .min(1),
      pending: z.boolean(),
    })
    .nullable()
    .default(null),
});

export const PlayerResourceSchema = z.object({
  id: z.string(),
  kind: lessonResourceKindSchema,
  title: z.string(),
  description: z.string().nullable(),

  /** File resources (`presentation`, `document`) only. */
  filename: z.string().nullable(),
  mime: z.string().nullable(),
  sizeBytes: z.number().int().min(0).nullable(),

  /** A YouTube video only, never an uploaded one. The 11-char id — the embed
   *  URL is rebuilt client-side. */
  youtubeId: z
    .string()
    .regex(/^[A-Za-z0-9_-]{11}$/)
    .nullable(),

  /**
   * An UPLOADED video, once the encoder has finished: the same HLS ladder and
   * the same AES-128 key route the lecture's own video plays from, built from
   * the upload id and the configured origin, never read from a column.
   *
   * Never a `viewPath`: an uploaded video is not a file we stream or offer to
   * download — «مينفعش حد ينزّل الفيديو» applies to it exactly as it does to
   * the lecture.
   *
   * Defaulted so a web build that lands before its API still parses.
   */
  mirror: PlayerVideoMirrorSchema.nullable().default(null),
  /** The encoder's frame, beside the ladder. Only with `mirror`. */
  posterUrl: z.string().nullable().default(null),
  /**
   * Uploaded and still being encoded — «بيتجهّز». The card says so instead of
   * vanishing and reappearing an hour later.
   */
  processing: z.boolean().default(false),

  /** Link resources only. Always https — enforced at the DTO and by a CHECK. */
  linkUrl: z.string().startsWith('https://').nullable(),

  /**
   * Same-origin paths on OUR api, never a storage URL: `/media/*` is `@Public()`
   * and can never carry content gated on enrollment, so these routes re-derive
   * access per request before streaming a byte. A leaked storage key is not by
   * itself an access grant.
   *
   * Null for every `video` and for `link` — none of them is a file of ours to
   * stream.
   */
  viewPath: z.string().startsWith('/api/').nullable(),
  downloadPath: z.string().startsWith('/api/').nullable(),
});

export const PlayerVideoSchema = z.object({
  /**
   * Which pipeline this lecture came from, and therefore what the player is
   * allowed to fall back to.
   *
   * `upload` means the video exists NOWHERE ELSE. There is no YouTube page to
   * open, no embed to try, and offering one would be a link to a 404 — so the
   * component must not have a fallback path at all for these, and this field
   * is how it knows.
   */
  provider: z.enum(['youtube', 'upload']),
  /**
   * The 11-char id only — spec §7 P3. A URL here would reintroduce the SSRF
   * class.
   *
   * `null` for an uploaded lecture: there is no YouTube id, and the previous
   * shape (a required id) is exactly the sort of field a component reads
   * without checking. Making it nullable is what forces every consumer to
   * decide what it does for a video YouTube has never heard of.
   */
  youtubeId: z.string().regex(/^[A-Za-z0-9_-]{11}$/).nullable(),
  durationSeconds: z.number().int().min(0),
  posterUrl: z.string().nullable(),

  /**
   * «النسخة اللي عندنا» — our own copy, when one exists.
   *
   * Present means the player should load THIS and treat YouTube as the
   * fallback, which is the inverse of how this component behaved for its
   * first year. The reason is a population it could never have served: on a
   * ministry tablet YouTube is blocked at the network, so the nocookie embed,
   * the youtube.com embed and the «افتحه على يوتيوب» link are three doors
   * into one building that is shut.
   *
   * `null` for a video that has not been mirrored yet, that failed, or on any
   * deployment with no bucket configured — and every one of those is just the
   * player as it was, so nothing here is load-bearing for the students who
   * were always fine.
   */
  mirror: PlayerVideoMirrorSchema.nullable(),
});

export const LessonNeighbourSchema = z
  .object({ id: z.string(), title: z.string(), kind: lessonKindSchema })
  .nullable();

export const LessonPlayerSchema = z.object({
  lesson: z.object({
    id: z.string(),
    courseId: z.string(),
    courseSlug: z.string(),
    courseTitle: z.string(),
    sectionTitle: z.string(),
    title: z.string(),
    kind: lessonKindSchema,
    estimatedSeconds: z.number().int().nullable(),
    /**
     * A short summary of the lecture, written to be read AFTER watching it.
     *
     * `null` on every lecture that has none, which today is most of them.
     * `.catch(null)` rather than `.nullable()` alone: during a rolling deploy
     * this page can be served by an API container that predates the column,
     * and a missing field must degrade to "no summary" rather than fail the
     * parse and take the whole lesson page down with it.
     */
    description: z.string().nullable().catch(null),
  }),
  video: PlayerVideoSchema.nullable(),
  text: z.object({ bodyHtml: z.string() }).nullable(),
  /**
   * الواجب on this lecture, or `null` — which is most lectures.
   *
   * On the player payload rather than behind its own endpoint so the card is
   * there in the first paint: a second request would either shift the layout
   * as it lands, on the page a student has open longest, or block the whole
   * page on something most lectures do not have.
   *
   * `null` also covers a homework that exists but is still a DRAFT — the same
   * gate `quiz` above applies, and for the same reason: an exercise the
   * instructor is still typing must not be visible to anybody.
   */
  homework: StudentHomeworkSchema.nullable(),
  /**
   * A quiz attached to THIS lesson, published and ready to sit — regardless of
   * `lesson.kind`. `Quiz.lessonId` is 1:1 with any lesson kind, so a video
   * lecture can carry a short bonus quiz alongside its own completion rule.
   * Null when no quiz exists yet, or when one exists but is still a draft.
   */
  quiz: z
    .object({
      id: z.string(),
      /** Questions on the first paper — one per slot, a pool slot included.
       *  Optional so a web build that lands before its API still parses. */
      questionCount: z.number().int().min(0).optional(),
      /** The time limit; `null` = untimed. */
      durationSeconds: z.number().int().min(0).nullable().optional(),
      /** The pass mark, as a percentage. */
      passPercent: z.number().min(0).max(100).optional(),
    })
    .nullable(),
  resources: z.array(PlayerResourceSchema),
  progress: LessonProgressSchema,
  previous: LessonNeighbourSchema,
  next: LessonNeighbourSchema,
  /** False when the duration is unknown — the manual button is then the only path. */
  autoCompleteAvailable: z.boolean(),
});

/* ── the dashboard ───────────────────────────────────────────────────── */

export const ContinueWatchingSchema = z.object({
  courseId: z.string(),
  courseSlug: z.string(),
  courseTitle: z.string(),
  lessonId: z.string(),
  lessonTitle: z.string(),
  lessonKind: lessonKindSchema,
  progressPercent: z.number().min(0).max(100),
  /** 0 when the lesson is not a video or its duration is unknown. */
  remainingSeconds: z.number().int().min(0),
});

export const RecentScoreSchema = z.object({
  attemptId: z.string(),
  quizTitle: z.string(),
  courseSlug: z.string(),
  scorePercent: z.number().min(0).max(100),
  submittedAt: z.iso.datetime(),
});

export const EnrolledCourseSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  /**
   * The storage KEY, never a URL — the same rule `media_assets` and
   * `Course.coverKey` follow. The client turns it into one with `mediaUrl()`.
   *
   * The dashboard used to render its course cards as text on a flat panel
   * while the library, one click away, showed the same courses with their
   * cover art. Same courses, two different products.
   */
  coverKey: z.string().nullable(),
  /** Labels the coverless fallback, exactly as the library card does. */
  subjectNameAr: z.string(),
  /**
   * «جروب الدفعة» — the WhatsApp group for THIS course's cohort.
   *
   * Already rendered by `CourseGroupCard` in the lesson player and on the
   * library page; the dashboard is the one signed-in surface that could not
   * offer it, because this field was simply not on its payload. That left the
   * dashboard showing only the platform-wide broadcast CHANNEL — which nobody
   * can reply into — as if it were the group.
   *
   * `null` for most courses and that is the steady state, not a gap: «أوقات
   * برضه ممكن أنا ما أعملش جروب أصلاً». The card renders nothing rather than
   * falling back to the official group, which would put every course's students
   * in one room — the exact situation the per-course field exists to end.
   */
  whatsappGroupUrl: z.string().nullable(),
  /**
   * Is the course still published?
   *
   * `false` means the instructor has taken it down to edit it while this
   * student is enrolled. The dashboard used to drop such a course from the
   * payload entirely (`course: { status: 'published' }` in the `where`), which
   * made it disappear off «كورساتي» and out of the rail with no word — and
   * `/path`, which had no filter at all, went on offering it as a run of links
   * that every one 404'd. Two screens, two different wrong answers about the
   * same course.
   *
   * Both say «مقفول مؤقتاً» now, which is the same answer `PathCourseSchema`
   * gives and for the same reason: losing the thing AND the explanation is
   * worse than losing access to it for ten minutes.
   *
   * ⚠️ NOT an access decision — `LessonAccessService` re-derives the refusal on
   * every request. This only lets a screen explain one.
   */
  published: z.boolean(),
  progressPercent: z.number().min(0).max(100),
  completedLessons: z.number().int().min(0),
  totalLessons: z.number().int().min(0),
  /**
   * Where «نكمّل» resumes. Always `null` while the course is closed: it is
   * what `enrolledCourseHref` builds its link from, so leaving it set would
   * keep a resume button pointing into a lesson the routes refuse.
   */
  lastLessonId: z.string().nullable(),
  /**
   * When the student's paid subscription to THIS course runs out — the same
   * `purchase` `AccessGrant.validUntil` the admin finance screen reads.
   * `null` for a free course, an admin-granted one, or any course this
   * student was never charged for; a course closed under `requiresGrant`
   * with no grant at all is a different failure the player already reports.
   */
  subscriptionValidUntil: z.iso.datetime().nullable(),
  /**
   * The admin's «لسه هننزل قريبًا» wording for this course — same field the
   * public course page reads, `null` when unset. Only meaningful while
   * `totalLessons` is `0`; see `isComingSoon` in `catalog.ts`.
   */
  comingSoonNote: z.string().nullable(),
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
  /**
   * الكتاب الورقي — same pair `CatalogCourseSchema` carries, `null` when this
   * course has no printed textbook to order. Lets `EnrolledCourseCard` show
   * an «اطلب الكتاب» CTA of its own for a student who is already enrolled —
   * `BookOrderButton` used to be reachable only from the public course page,
   * which a returning student has no reason to visit again once enrolled.
   */
  bookTitle: z.string().nullable(),
  bookPriceCents: z.number().int().nullable(),
  /**
   * The course's cell in «قسم الكتب» — what `termBooksForCourse` matches the
   * catalogue's term books against, so «اطلب الكتاب» on the dashboard card can
   * offer «كتاب الترم الأول» / «كتاب الترم التاني» instead of the course's one
   * legacy book.
   *
   * OPTIONAL on purpose: a payload without them (an older API build during a
   * deploy, a test fixture) matches nothing, and nothing matching is exactly
   * the card's old behaviour — never a wrong book.
   */
  subjectId: z.string().optional(),
  year: z.number().int().optional(),
  forGeneral: z.boolean().optional(),
  forLanguages: z.boolean().optional(),
  /**
   * The admin took the book off this course (books off for the stack, or the
   * course's linked catalogue row inactive / «قسم الكتب بس») — the term-book
   * picker stays away. See `courseBookHidden` (api). Optional; absent = not hidden.
   */
  bookHidden: z.boolean().optional(),
  /**
   * «ميعاد المحاضرة» — the one line the instructor wrote for THIS course, as
   * they wrote it. `null` for every course nobody has written one for, which
   * is most of them.
   *
   * It is on the enrolled course rather than anywhere global because عربي and
   * لغات are two separate courses with two different nights, and a student is
   * enrolled in one of them — one platform-wide setting would print both times
   * to everybody, which is exactly the confusion the line exists to remove.
   *
   * ⚠️ Nothing PARSES this. It is not a date, it is not a timestamp and no
   * reminder can be scheduled off it — see `Course.scheduleNote` in
   * schema.prisma. `DashboardHero` prints it verbatim; a `null` contributes no
   * row at all, so a student with no scheduled course sees nothing extra
   * rather than an empty one.
   */
  scheduleNote: z.string().nullable(),
});

/**
 * One course whose exam is READY and untouched — every published lecture
 * cleared, the exam's own gate `available`, and no sitting recorded against
 * it yet (a `failed` sitting means an improvement attempt is owed, which is
 * `ExamsSection`'s job to surface, not this card's — see `DashboardService`
 * for the exact rule).
 */
export const PendingExamSchema = z.object({
  courseId: z.string(),
  courseSlug: z.string(),
  courseTitle: z.string(),
  lessonId: z.string(),
  lessonTitle: z.string(),
});
export type PendingExam = z.infer<typeof PendingExamSchema>;

/**
 * تكريم واحد على لوحة الشرف، من ناحية الطالب صاحبه.
 *
 * مفيش اسمه فيه: الحمولة دي بتاعته هو والكارت بيقول «اسمك»، فاسمه هنا
 * معلومة زيادة على حاجة بتتبعت على الشبكة من غير سبب.
 */
export const HonorStandingSchema = z.object({
  /** `YYYY-MM-DD` بتوقيت القاهرة — الزرار بيودّي على `/honor-board?round=` بيه. */
  day: z.string(),
  honoredAt: z.iso.datetime(),
  rank: z.number().int().min(1),
  /** «تانية بكالوريا — لغات»، أو فاضية. */
  courseLabel: z.string(),
  /** اللي المدرّس كتبه بنفسه على الكارت. */
  reason: z.string(),
  /** كام مرة اتكرّم — الكارت مابيقولهاش النهارده، والرقم هنا عشان الشاشة
   *  تعرف تقول «تاني مرة» من غير ريكويست تاني. */
  total: z.number().int().min(1),
});
export type HonorStanding = z.infer<typeof HonorStandingSchema>;

/**
 * «شهر جديد اتفتح» — كورس بيتباع بالشهور، والطالب دافع فيه، وفيه شهر مفتوح هو
 * مش ماسكه.
 *
 * ## الشرط اللي بيخلّي ده مش نفس `CourseOutline.monthOffer`
 *
 * الكارت اللي جوّه الكورس بيعرض على أي حد مش ماسك الشهر — بيشمل اللي مادفعش
 * حاجة أصلًا، وده صح هناك: هو الباب الوحيد للشراء من جوّه الكورس.
 *
 * ده لأ. الشريط اللي فوق الداشبورد بيتكلّم مع اللي **دفع**: اللي ماسك شهر
 * دلوقتي، أو اللي اشتراكه **خلص**. اللي عمره ما دفع مابيشوفهوش — الكاتالوج
 * وصفحة الكورس بيكلّموه، والجملة «شهر جديد اتفتح» مالهاش معنى لحد عمره ما
 * اشترك.
 *
 * ## تلات حالات، مش اتنين
 *
 * `monthSliceOf` بيرجّع `everything: false` و`monthIds` فاضية لـ«خلص» و«عمره ما
 * دفع» على السوا، فالعدّ لوحده مايفرّقش بينهم. اللي بيفرّق `slice.lapsed`:
 *
 * | الحالة | `monthIds` | `lapsed` | بيشوف؟ |
 * |---|---|---|---|
 * | ماسك «شهر ١» | فيها | — | ✅ «شهر ٢ اتفتح» |
 * | ترم / سنة / «٣ شهور» **لايف** | — | `everything` | ❌ ماسك كل حاجة أصلًا |
 * | الترم اتقفل عليه | فاضية | `revoked` | ✅ والكوبي بتقول «اشتراكك خلص» |
 * | اشتراك بتاريخ وخلص | فاضية | `expired` | ✅ نفس الكلام |
 * | لسه مابدأش | فاضية | `not_yet_valid` | ❌ دافع وبيستنى تاريخ البداية |
 * | عمره ما دفع | فاضية | `null` | ❌ الكاتالوج بيكلّمه |
 *
 * ⚠️ `revoked` **جوّه** الشرط، وده مش تسيب: «الترم خلص» على المنصة دي اسمه
 * `revoked` مش `expired`. `TermService.setOpen(false)` بيختم `revoked_at` على
 * كل grant بـ`scope: term` في الترم ده في نفس الترانزاكشن — الكوهورت كله مرة
 * واحدة. ومنح الشهور مايقدروش يخلصوا بتاريخ أصلًا: `access_grants_month_open_ended`
 * بيفرض `validUntil = null` عليهم، لأن «شهر ٢» محتوى اتشترى مش تلاتين يوم
 * اتأجروا، وقفلته الوحيدة `revokedAt`.
 *
 * فشرط على `expired` لوحده كان هيبان صح في التست وما يشتغلش ولا مرة على
 * الحقيقي.
 *
 * والتمن إن الريفاند بيشوف الشريط كمان. وده مقبول: اللي اترجّعت له فلوسه يقدر
 * يشترك من جديد فعلًا. `not_yet_valid` هو اللي برّه، لأنه دافع ومستنّي تاريخ —
 * «اشتراكك خلص» غلط في وشه.
 *
 * ⚠️ `slice.lapsed` أول سبب مش لايف بيقابله، والليستة بتوصل **الأجدد الأول**.
 * فاشتراك جديد لسه مابدأش بيغطّي على ترم قديم اتقفل، والشريط مايبانش — وده
 * المقصود: أحدث حاجة عنده هي إنه دافع وبيستنى.
 *
 * ## ليه الكورس جوّه الصف
 *
 * الطالب ممكن يكون في كورسين بالشهور، وكل واحد شهوره المفتوحة بتاعته. صف لكل
 * كورس، والعنوان جوّاه، عشان «شهر ٢ اتفتح» لوحدها على شاشة فيها كورسين ماتقولش
 * شهر ٢ بتاع مين.
 */
export const DashboardMonthOfferSchema = z.object({
  courseId: z.string(),
  courseSlug: z.string(),
  courseTitle: z.string(),
  months: z
    .array(
      z.object({
        id: z.uuid(),
        title: z.string(),
        lessonCount: z.number().int().min(0),
        priceCents: z.number().int().min(0),
        /**
         * The term this month is sold under («الترم التاني + المراجعات
         * النهائية»), so the band can group a split course's months by term
         * instead of one row of seven chips and one 1,200 total. `null` for a
         * month under no term. Optional so a web build newer than the API
         * parses during a deploy.
         */
        termId: z.string().nullish(),
        termTitle: z.string().nullish(),
      }),
    )
    .min(1),
  /** طلب اشتراك على الكورس ده مستنّي في المراجعة — الشيك أوت بيرفض التاني
   *  أصلًا، فالشريط بيقول الحالة بدل ما يوَدّي على باب مقفول. */
  pending: z.boolean(),
  /**
   * اشتراكه خلص، ومش ماسك ولا شهر لايف دلوقتي.
   *
   * الكوبي مش بتتغيّر شكل، بتتغيّر **معنى**: «شهر ٢ اتفتح» جملة صح لحد ماسك
   * شهر ١، وكذب لحد كل الكورس مقفول عليه — و`months` عنده بتبقى **كل** الشهور
   * المفتوحة، مش الجديد فيهم. فالشريط بيقول «اشتراكك خلص» في الحالة دي.
   *
   * `false` معناه ماسك شهر لايف على الأقل. شوف الجدول فوق.
   */
  lapsed: z.boolean(),
});
export type DashboardMonthOffer = z.infer<typeof DashboardMonthOfferSchema>;

export const DashboardSchema = z.object({
  /**
   * «الكورس ده خلص دوره في رحلتك» — archived courses this student was in; see
   * `RetiredCoursesSchema` in `path.ts`. On this payload rather than a call of
   * its own: «حسابي» is already at the edge of the per-second throttle.
   * Optional so a web build newer than the API parses during a deploy.
   */
  retiredCourses: z.array(z.object({ id: z.string(), slug: z.string(), title: z.string() })).optional(),
  continueWatching: ContinueWatchingSchema.nullable(),
  enrolledCourses: z.array(EnrolledCourseSchema),
  recentScores: z.array(RecentScoreSchema),
  /**
   * Summed `LessonProgress.watchedSeconds` across every enrolment — real
   * watch time, not an estimate from lesson counts. `dashboard-view.ts`'s
   * `summarise()` turns this into whole "ساعات التعلم" for display; the raw
   * seconds live here so the API stays the one source of the underlying
   * measurement.
   */
  totalWatchedSeconds: z.number().int().min(0),
  /**
   * Courses whose exam is sitting there ready and nobody has opened it yet —
   * see `PendingExamSchema` and `DashboardService.forUser` for the exact
   * qualifying rule. Empty far more often than not: most students either
   * have not finished a course yet or have already sat its exam.
   */
  pendingExams: z.array(PendingExamSchema),
  /**
   * «إنت على لوحة الشرف» — آخر تكريم بالإيد للطالب ده، أو `null`.
   *
   * اللوحة صفحة عامة مالوش سبب يفتحها، فمن غير السطر ده اسمه ممكن يفضل
   * منشور وهو مايعرفش. الإشعار بيقول مرة واحدة ساعة ما يحصل؛ ده الكارت اللي
   * بيفضل على الشاشة شوية بعدها.
   *
   * `.default(null)` مش شكليات: الداشبورد بتتـparse على الويب، وفي نص
   * الديبلوي الويب بيبقى جديد والـAPI لسه قديم — حقل مطلوب هنا كان بيرمي
   * على كل حمولة قديمة ويفضّي الصفحة كلها.
   *
   * الورقة المثبّتة (`honor_board_at`) مش هنا عن قصد: الطالب ده واخد
   * `quiz_graded` على نفس النتيجة، والكارت ده بيتكلّم عن اللي مفيش غيره
   * بيقوله.
   */
  /**
   * «شهر جديد اتفتح» — صف لكل كورس فيه شهر مفتوح الطالب مش ماسكه، وهو ماسك
   * فيه شهر. فاضية للأغلبية الساحقة؛ شوف `DashboardMonthOfferSchema`.
   *
   * `.default([])` لنفس سبب `honorBoard` تحت بالحرف: الويب بيـparse الحمولة،
   * وفي نص الديبلوي الويب بيبقى جديد والـAPI لسه قديم — حقل مطلوب هنا كان
   * بيرمي على كل حمولة قديمة ويفضّي الصفحة كلها.
   */
  monthOffers: z.array(DashboardMonthOfferSchema).default([]),
  honorBoard: HonorStandingSchema.nullable().default(null),
});

export type LessonProgressState = z.infer<typeof LessonProgressStateSchema>;
export type CompletionSource = z.infer<typeof CompletionSourceSchema>;
export type LessonProgressDto = z.infer<typeof LessonProgressSchema>;
export type HeartbeatRequest = z.infer<typeof HeartbeatRequestSchema>;
export type HeartbeatResponse = z.infer<typeof HeartbeatResponseSchema>;
export type EnrollmentDto = z.infer<typeof EnrollmentSchema>;
export type EnrollResponse = z.infer<typeof EnrollResponseSchema>;
export type OutlineLesson = z.infer<typeof OutlineLessonSchema>;
export type OutlineSection = z.infer<typeof OutlineSectionSchema>;
export type CourseOutline = z.infer<typeof CourseOutlineSchema>;
export type PlayerResource = z.infer<typeof PlayerResourceSchema>;
export type PlayerVideo = z.infer<typeof PlayerVideoSchema>;
export type LessonNeighbour = z.infer<typeof LessonNeighbourSchema>;
export type LessonPlayer = z.infer<typeof LessonPlayerSchema>;
export type ContinueWatching = z.infer<typeof ContinueWatchingSchema>;
export type RecentScore = z.infer<typeof RecentScoreSchema>;
export type EnrolledCourse = z.infer<typeof EnrolledCourseSchema>;
export type Dashboard = z.infer<typeof DashboardSchema>;
