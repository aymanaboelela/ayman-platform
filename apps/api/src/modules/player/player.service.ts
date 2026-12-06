import type { Readable } from 'node:stream';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type {
  CourseOutline,
  LessonKind,
  LessonPlayer,
  LessonProgressState,
  OutlineSection,
} from '@ayman/contracts';
// A runtime VALUE from a contracts leaf module — must come from the explicit
// subpath export, never the root barrel (hazard H3: Node's native ESM loader
// cannot resolve an extensionless barrel re-export at real runtime, even
// though tests/build stay green). Every other apps/api module follows this
// same rule for `@ayman/contracts/content`, `/catalog`, `/video`.
import { mirrorPlaylistUrl, mirrorPosterUrl, youTubeThumbnailUrl, VideoTrimSchema } from '@ayman/contracts/video';
import { VideoMirrorService } from '../video-mirror/video-mirror.service';
import { PrismaService } from '../../prisma/prisma.service';
import { HomeworkService } from '../homework/homework.service';
import { isFeatureEnabled } from '../../common/entitlements';
import { InjectMediaUrl, type MediaUrlResolver } from '../../common/media/media-url';
import { extname } from 'node:path';
import { MEDIA_STORAGE, type MediaStorage } from '../media/storage/media-storage';
import { ACTIVE_ENROLLMENT_STATUSES } from '../enrollment/enrollment.service';
import { LessonAccessService } from '../progress/lesson-access.service';
import { LessonGateService } from '../progress/lesson-gate.service';
import { toProgressDto, type ProgressRow } from '../progress/progress.mapper';
import { COURSE_BOOK_SELECT, courseBook } from '../books/course-book';
import { courseAccessScopes } from '../entitlement/grant-liveness';
import { monthSliceOf } from '../entitlement/month-access';

interface FlatLesson {
  id: string;
  title: string;
  kind: LessonKind;
}

@Injectable()
export class PlayerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: LessonAccessService,
    private readonly gate: LessonGateService,
    @InjectMediaUrl() private readonly media: MediaUrlResolver,
    @Inject(MEDIA_STORAGE) private readonly storage: MediaStorage,
    // الواجب. Injected rather than re-queried here so the "is it published,
    // and where does this student's answer stand" rule lives in one place —
    // the same reason the gate and the entitlement check are services too.
    private readonly homework: HomeworkService,
    // Read-only here: the player asks it for the public origin and nothing
    // else. The worker that fills the bucket runs on its own cron in the same
    // service, and neither half knows about the other.
    private readonly mirror: VideoMirrorService,
  ) {}

  /**
   * The sidebar payload. Fetched once per course and reused across lesson
   * navigations, which is why it is a separate endpoint from the lesson body:
   * moving between lessons must not refetch the whole structure.
   */
  async outline(userId: string, courseSlug: string): Promise<CourseOutline> {
    const course = await this.prisma.course.findFirst({
      where: {
        slug: courseSlug,
        status: 'published',
        enrollments: { some: { userId, status: { in: [...ACTIVE_ENROLLMENT_STATUSES] } } },
      },
      select: {
        id: true,
        slug: true,
        title: true,
        examLessonId: true,
        contentComplete: true,
        watermarkPhone: true,
        watermarkName: true,
        // Gates `CourseOutlineSidebar`'s own «اطلب الكتاب» link. Same three
        // fields the catalog and the dashboard read, resolved by the same
        // `courseBook()` — the catalogue row when it is live, the legacy pair
        // while it is not. Three surfaces quoting one price is the whole point
        // of that helper existing.
        bookTitle: true,
        bookPriceCents: true,
        book: { select: COURSE_BOOK_SELECT },
        // `CourseDetailsCard`'s thumbnail and subject tag — the only reason
        // this endpoint reaches for either.
        coverKey: true,
        subject: { select: { nameAr: true } },
        // «جروب الدفعة». On the OUTLINE rather than on the lesson payload
        // because the outline is what both surfaces that show it already
        // fetch — the player's sidebar and `/library/[slug]` — and it is
        // stable across lesson navigations, which the lesson body is not.
        whatsappGroupUrl: true,
        // `monthOffer` — the price a month sells at, and the pair
        // `courseAccessScopes` needs to read which months are already held.
        monthlyPriceCents: true,
        subjectId: true,
        requiresGrant: true,
        enrollments: {
          where: { userId, status: { in: [...ACTIVE_ENROLLMENT_STATUSES] } },
          select: { id: true, progressPercent: true, lastLessonId: true },
          take: 1,
        },
        sections: {
          where: { isPublished: true },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
          select: {
            id: true,
            title: true,
            position: true,
            coverKey: true,
            lessons: {
              where: { isPublished: true },
              orderBy: [{ position: 'asc' }, { id: 'asc' }],
              select: {
                id: true,
                title: true,
                kind: true,
                position: true,
                estimatedSeconds: true,
                isFreePreview: true,
                // Which curriculum months open this lecture — joined below
                // against the course's OPEN months so a locked row can name
                // one. See `OutlineLessonSchema.month`.
                months: { select: { monthId: true } },
                // The video's real duration wins over the manually-set estimate —
                // see the `totalEstimatedSeconds` accumulator below. Same
                // `video: { select: { durationSeconds: true } }` shape
                // `CatalogService` uses for `CatalogCourse.totalSeconds`.
                video: { select: { durationSeconds: true } },
              },
            },
          },
        },
      },
    });

    const enrollment = course?.enrollments[0];
    if (!course || !enrollment) {
      throw new NotFoundException('course not found');
    }

    // One extra query rather than a per-lesson subquery: a course has tens of
    // lessons, and fetching the student's whole progress set at once keeps
    // this endpoint at two round trips regardless of course size.
    const progressRows = await this.prisma.lessonProgress.findMany({
      where: { enrollmentId: enrollment.id },
      select: { lessonId: true, state: true, completion: true },
    });
    const progressByLesson = new Map(progressRows.map((row) => [row.lessonId, row]));

    // The SAME resolver the access gate uses, so what the outline draws and
    // what the lesson route enforces cannot disagree. The lock the student
    // sees is a render of this; it is not where the decision is made.
    const gate = await this.gate.resolveCourse(enrollment.id, course.id, userId);

    /*
     * The months a padlock may NAME. OPEN ones only, and with the published
     * lecture count the dialog quotes as what the money buys — the same
     * `isLecture` predicate every other count on the platform uses.
     *
     * Skipped entirely on a course with no months, which is every course until
     * the instructor configures one, so this endpoint keeps the round-trip
     * count it has always had for them.
     */
    const openMonths = await this.prisma.courseMonth.findMany({
      where: { courseId: course.id, isOpen: true },
      orderBy: [{ monthIndex: 'asc' }],
      select: {
        id: true,
        title: true,
        priceCents: true,
        term: { select: { offerToEnrolled: true } },
        _count: {
          select: { lessons: { where: { lesson: { isPublished: true, kind: { not: 'quiz' } } } } },
        },
      },
    });
    const monthsById = new Map(
      openMonths.map((month) => [
        month.id,
        { id: month.id, title: month.title, lessonCount: month._count.lessons },
      ]),
    );

    let completedLessons = 0;
    let totalLessons = 0;
    // `isLecture` in `CatalogService`'s own words: a quiz is the check that
    // hangs off the lecture above it, not a thing with a runtime of its own.
    // Summed here rather than reusing `CatalogCourse.totalSeconds` directly —
    // see `CourseOutlineSchema.totalEstimatedSeconds` for why the two stay
    // apart — but the per-lesson figure itself follows the SAME rule
    // `CatalogService` uses: a video's real `durationSeconds` wins over the
    // manually-set `estimatedSeconds`, which is almost never populated (it
    // defaulted every real video lesson to 0, understating "إجمالي الوقت" —
    // the bug this line fixes). `estimatedSeconds` remains the only figure
    // for lesson kinds with no duration of their own (text, or a video lesson
    // somehow missing its `LessonVideo` row).
    let totalEstimatedSeconds = 0;

    const sections: OutlineSection[] = course.sections.map((section) => ({
      id: section.id,
      title: section.title,
      position: section.position,
      coverKey: section.coverKey,
      lessons: section.lessons.map((lesson) => {
        const progress = progressByLesson.get(lesson.id);
        const state = (progress?.state ?? 'not_started') as LessonProgressState;
        totalLessons += 1;
        if (state === 'completed' || state === 'passed') completedLessons += 1;
        if (lesson.kind !== 'quiz') {
          totalEstimatedSeconds += lesson.video?.durationSeconds ?? lesson.estimatedSeconds;
        }

        return {
          id: lesson.id,
          title: lesson.title,
          kind: lesson.kind as LessonKind,
          position: lesson.position,
          estimatedSeconds: lesson.estimatedSeconds,
          isFreePreview: lesson.isFreePreview,
          state,
          completion: Number(progress?.completion ?? 0),
          // A lesson missing from the gate map is one the gate did not see —
          // an unpublished section, say. `locked` is the safe default; the
          // outline query and the gate query filter identically, so this is a
          // race guard rather than an expected branch.
          gate: gate.get(lesson.id) ?? 'locked',
          isExam: lesson.id === course.examLessonId,
          // Exactly one, and one the course still offers — see
          // `OutlineLessonSchema.month` for why the other cases are all `null`.
          month:
            lesson.months.length === 1
              ? (monthsById.get(lesson.months[0]!.monthId) ?? null)
              : null,
        };
      }),
    }));

    return {
      course: {
        id: course.id,
        slug: course.slug,
        title: course.title,
        bookTitle: courseBook(course).bookTitle,
        bookPriceCents: courseBook(course).bookPriceCents,
        coverKey: course.coverKey,
        subjectNameAr: course.subject.nameAr,
        contentComplete: course.contentComplete,
        watermarkPhone: course.watermarkPhone,
        watermarkName: course.watermarkName,
        whatsappGroupUrl: course.whatsappGroupUrl,
      },
      sections,
      enrollmentId: enrollment.id,
      progressPercent: Number(enrollment.progressPercent),
      lastLessonId: enrollment.lastLessonId,
      completedLessons,
      totalLessons,
      totalEstimatedSeconds,
      examLessonId: course.examLessonId,
      monthOffer: await this.monthOffer(userId, course, openMonths),
    };
  }

  /**
   * The open months this student does not hold — see `CourseOutline.monthOffer`.
   *
   * Read with the SAME `courseAccessScopes` + `monthSliceOf` pair the padlock
   * and the checkout use, so the card can never offer a month the checkout
   * would refuse as «معاه خلاص», or hide one the padlock is still on. Two small
   * indexed reads, and none at all on a course that does not sell by month.
   */
  private async monthOffer(
    userId: string,
    course: { id: string; subjectId: string; requiresGrant: boolean; monthlyPriceCents: number | null },
    openMonths: readonly {
      id: string;
      title: string;
      priceCents: number | null;
      term: { offerToEnrolled: boolean } | null;
      _count: { lessons: number };
    }[],
  ): Promise<CourseOutline['monthOffer']> {
    const price = course.monthlyPriceCents;
    if (price === null || !course.requiresGrant || openMonths.length === 0) return null;

    const [grants, pending] = await Promise.all([
      this.prisma.accessGrant.findMany({
        where: { userId, OR: courseAccessScopes(course) },
        select: { id: true, scope: true, monthId: true, validFrom: true, validUntil: true, revokedAt: true },
      }),
      this.prisma.paymentSubmission.count({ where: { userId, courseId: course.id, status: 'pending' } }),
    ]);

    const slice = monthSliceOf(grants, new Date());
    if (slice.everything) return null;

    const months = openMonths
      // Same «يظهر للمشتركين» rule as the dashboard band, so the two agree.
      .filter((month) => !slice.monthIds.has(month.id) && month.term?.offerToEnrolled !== false)
      .map((month) => ({
        id: month.id,
        title: month.title,
        lessonCount: month._count.lessons,
        priceCents: month.priceCents ?? price,
      }));
    return months.length > 0 ? { months, pending: pending > 0 } : null;
  }

  /**
   * The lesson body plus its neighbours. Ownership comes from
   * `LessonAccessService` first, so the detailed query below never runs for a
   * caller who has no business seeing it.
   */
  async lesson(userId: string, lessonId: string): Promise<LessonPlayer> {
    const context = await this.access.require(userId, lessonId);

    const [lesson, ordered, progress, homework] = await Promise.all([
      this.prisma.lesson.findUniqueOrThrow({
        where: { id: context.lessonId },
        // Explicit select, never include — spec §7 P2. Nothing that is not
        // named here can ever reach a response — `quiz` below is now named,
        // which is what lets the tables hanging off this model actually
        // surface.
        select: {
          id: true,
          title: true,
          kind: true,
          courseId: true,
          estimatedSeconds: true,
          description: true,
          course: { select: { slug: true, title: true } },
          section: { select: { title: true } },
          video: {
            select: {
              externalId: true,
              // Which pipeline filled this row, and so what the player may
              // fall back to. An uploaded lecture has no YouTube page behind
              // it and must never be offered one.
              provider: true,
              durationSeconds: true,
              posterKey: true,
              // The mirror, so the player can prefer our own copy over
              // YouTube. Two columns and no join — see `mirror` below.
              mirrorStatus: true,
              mirrorHeight: true,
              // Which version of the ladder to ask for — see `mirrorPlaylistUrl`.
              ladderRev: true,
              // «قص الفيديو».
              trimStartSeconds: true,
              trimEndSeconds: true,
              trimCuts: true,
            },
          },
          text: { select: { bodyHtml: true } },
          // `Quiz.lessonId` is 1:1 with ANY lesson, not just `kind: 'quiz'` —
          // see `LessonPanel`'s admin-side comment. Selected here so a quiz
          // attached to e.g. a video lesson can be surfaced by the player too;
          // gated on `isPublished` below, same rule `lessonIsReady` uses.
          // The numbers the exam's doorway prints — «١٠ أسئلة · ١٥ دقيقة ·
          // النجاح من ٥٠٪». Slots on the FIRST paper only: the improvement
          // paper is a second sitting, not more questions.
          quiz: {
            select: {
              id: true,
              isPublished: true,
              durationSeconds: true,
              passPercent: true,
              _count: { select: { slots: { where: { paper: 'original' } } } },
            },
          },
          resources: {
            orderBy: [{ position: 'asc' }, { id: 'asc' }],
            select: {
              id: true,
              kind: true,
              title: true,
              description: true,
              filename: true,
              mime: true,
              sizeBytes: true,
              videoProvider: true,
              videoExternalId: true,
              linkUrl: true,
              // «رفع فيديو» — where the encoder is, so an uploaded material
              // plays from our ladder once `ready` and says «بيتجهّز» before.
              mirrorStatus: true,
              mirrorHeight: true,
            },
          },
        },
      }),
      this.orderedLessons(context.courseId),
      this.prisma.lessonProgress.findUnique({
        where: {
          enrollmentId_lessonId: {
            enrollmentId: context.enrollmentId,
            lessonId: context.lessonId,
          },
        },
        select: {
          lessonId: true,
          state: true,
          completion: true,
          watchedSeconds: true,
          maxPositionSeconds: true,
          openCount: true,
          completedAt: true,
          completedVia: true,
        },
      }),
      /*
       * الواجب, on the same payload as the lesson body.
       *
       * A second endpoint would mean the card either renders empty and fills
       * in — a layout shift on the page a student has open longest — or blocks
       * the whole page on a request most lectures do not even have an answer
       * for. `forStudent` returns `null` for a lecture with no PUBLISHED
       * homework, which is most of them, and the client renders nothing.
       *
       * Access was already settled by `require()` above; this call re-reads
       * nothing about entitlement, so the fourth query costs one index hit.
       *
       * وعلى ستاك الواجب مقفول فيه، الاستعلام ده مابيحصلش أصلًا و`homework`
       * بيبقى `null` — وهو نفس اللي بيحصل لمحاضرة من غير واجب، يعني الشاشة
       * عندها الفرع بتاعه خلاص ومافيش حاجة تتجيّت في الويب.
       */
      isFeatureEnabled('homework') ? this.homework.forStudent(userId, lessonId) : null,
    ]);

    const index = ordered.findIndex((entry) => entry.id === context.lessonId);
    const duration = lesson.video?.durationSeconds ?? 0;
    // `null` on any deployment without a bucket, which is what makes the
    // whole feature additive: no origin, no mirror, and the player is
    // exactly the component it was before.
    const base = this.mirror.publicUrl;

    return {
      lesson: {
        id: lesson.id,
        courseId: lesson.courseId,
        courseSlug: lesson.course.slug,
        courseTitle: lesson.course.title,
        sectionTitle: lesson.section.title,
        title: lesson.title,
        kind: lesson.kind as LessonKind,
        estimatedSeconds: lesson.estimatedSeconds,
        /*
         * The summary, written to be read AFTER the lecture — «قوله متشوفش
         * الوصف إلا لما يشوف الدرس كله». It is shipped to the page but the
         * page renders it collapsed; the instruction is about reading order,
         * not secrecy, and a student who has finished and wants to check
         * themselves against it should not have to load anything.
         */
        description: lesson.description,
      },
      video: lesson.video
        ? {
            // §7 P3: the 11-char id is what the database holds and what we
            // emit. The embed URL is reconstructed on the client from this id
            // — a stored URL would reintroduce the whole SSRF class.
            provider: lesson.video.provider === 'upload' ? ('upload' as const) : ('youtube' as const),
            // Null for an uploaded lecture — there is no YouTube id, and a
            // player that assumed one would build an embed URL for a video
            // that does not exist on YouTube.
            youtubeId: lesson.video.provider === 'youtube' ? lesson.video.externalId : null,
            durationSeconds: duration,
            posterUrl: lesson.video.posterKey
              ? this.media.resolve(lesson.video.posterKey)
              : lesson.video.provider === 'youtube'
                ? // No uploaded poster yet: fall back to YouTube's own
                  // thumbnail, built from the id we already hold rather than
                  // stored as a URL. `i.ytimg.com` is the one remote host the
                  // CSP's `img-src` allows for exactly this reason.
                  youTubeThumbnailUrl(lesson.video.externalId)
                : // An uploaded lecture has no thumbnail to borrow, so the
                  // encoder grabbed a frame and put it beside the ladder. Only
                  // once the ladder is `ready` — before that the object is not
                  // there and the poster would be a broken image on the
                  // course page.
                  base !== null && lesson.video.mirrorStatus === 'ready'
                  ? mirrorPosterUrl(base, lesson.video.externalId)
                  : null,
            /*
             * «النسخة اللي عندنا» — ours if we have it, YouTube otherwise.
             *
             * The URL is BUILT from the id and the configured public origin,
             * never read out of a column. That keeps the §7 P3 rule intact
             * for the mirror too: there is no stored string a compromised
             * admin row could turn into a URL pointing somewhere else, and
             * the origin students fetch from is whatever the deployment was
             * configured with, decided in one place.
             *
             * Gated on `ready` alone. A `mirroring` row has a prefix in the
             * bucket with segments in it and no master playlist yet, so a
             * player handed that URL would spin — the state exists precisely
             * so that this line can refuse it.
             */
            mirror:
              base !== null && lesson.video.mirrorStatus === 'ready' && lesson.video.mirrorHeight
                ? {
                    hlsUrl: mirrorPlaylistUrl(base, lesson.video.externalId, lesson.video.ladderRev),
                    maxHeight: lesson.video.mirrorHeight,
                    // «قص الفيديو» — applied by the player, on the original timeline.
                    trim:
                      lesson.video.trimStartSeconds === null &&
                      lesson.video.trimEndSeconds === null &&
                      lesson.video.trimCuts === null
                        ? null
                        : {
                            start: lesson.video.trimStartSeconds ?? 0,
                            end: lesson.video.trimEndSeconds,
                            cuts: VideoTrimSchema.shape.cuts.catch([]).parse(lesson.video.trimCuts),
                          },
                  }
                : null,
          }
        : null,
      text: lesson.text ? { bodyHtml: lesson.text.bodyHtml } : null,
      homework,
      // Draft quizzes stay invisible to students, same gate `lessonIsReady`
      // applies when deciding a `kind: 'quiz'` lesson is publishable.
      quiz: lesson.quiz?.isPublished
        ? {
            id: lesson.quiz.id,
            questionCount: lesson.quiz._count.slots,
            durationSeconds: lesson.quiz.durationSeconds,
            passPercent: Number(lesson.quiz.passPercent),
          }
        : null,
      resources: lesson.resources
        /*
         * An uploaded material the student cannot use yet is left out rather
         * than drawn broken: `uploading` may never finish (a closed tab), and
         * `failed`/`disabled` are the admin's to fix. `pending`/`mirroring`
         * stay — «بيتجهّز» tells the student it is coming.
         */
        .filter(
          (resource) =>
            resource.videoProvider !== 'upload' ||
            resource.mirrorStatus === 'ready' ||
            resource.mirrorStatus === 'pending' ||
            resource.mirrorStatus === 'mirroring',
        )
        .map((resource) => {
          const isFile = resource.kind === 'presentation' || resource.kind === 'document';
          const uploaded = resource.videoProvider === 'upload' ? resource.videoExternalId : null;
          // Built from the upload id and the configured origin, never read out
          // of a column — the same rule, and the same helpers, as the lecture.
          const mirror =
            uploaded !== null && base !== null && resource.mirrorStatus === 'ready' && resource.mirrorHeight !== null
              ? {
                  hlsUrl: mirrorPlaylistUrl(base, uploaded),
                  maxHeight: resource.mirrorHeight,
                  posterUrl: mirrorPosterUrl(base, uploaded),
                }
              : null;
          return {
            id: resource.id,
            kind: resource.kind,
            title: resource.title,
            description: resource.description,
            filename: resource.filename,
            mime: resource.mime,
            sizeBytes: resource.sizeBytes,
            youtubeId: resource.videoProvider === 'youtube' ? resource.videoExternalId : null,
            linkUrl: resource.linkUrl,
            // Never the storage URL. `/media/*` is @Public(), so anything gated
            // on enrollment has to come back through a route that re-checks it.
            // Null for every video and link — no file of ours to stream.
            viewPath: isFile ? `/api/lessons/${lesson.id}/resources/${resource.id}/view` : null,
            downloadPath: isFile
              ? `/api/lessons/${lesson.id}/resources/${resource.id}/download`
              : null,
            mirror: mirror === null ? null : { hlsUrl: mirror.hlsUrl, maxHeight: mirror.maxHeight, trim: null },
            posterUrl: mirror?.posterUrl ?? null,
            processing: uploaded !== null && mirror === null,
          };
        }),
      progress: progress
        ? toProgressDto(progress as ProgressRow)
        : {
            lessonId: lesson.id,
            state: 'not_started',
            completion: 0,
            watchedSeconds: 0,
            maxPositionSeconds: 0,
            openCount: 0,
            completedAt: null,
            completedVia: null,
          },
      previous: index > 0 ? (ordered[index - 1] ?? null) : null,
      next: index >= 0 && index < ordered.length - 1 ? (ordered[index + 1] ?? null) : null,
      /*
       * False when the duration is unknown: the thresholds are ratios, so a
       * zero duration would make them meaningless. The manual button carries
       * such a lesson instead.
       *
       * A QUIZ lesson is auto-completable too, and always was — the flag simply
       * never said so. `recordQuizResultTx` stamps `completedAt` with
       * `completedVia: 'auto'` when the attempt grades to a pass, which is the
       * same contract the video thresholds have. Reporting false here told the
       * player the opposite, so a quiz lesson drew «مدة الفيديو مش متسجّلة،
       * فدوس خلّصت الدرس لما تنتهي» — a sentence about a video, on an exam, next
       * to a button that let the student skip the exam entirely (see
       * `completeManually`, which now refuses).
       */
      autoCompleteAvailable: lesson.kind === 'quiz' || (lesson.kind === 'video' && duration > 0),
    };
  }

  /**
   * Every published lesson of a course in reading order — section position,
   * then lesson position, then id as a stable tie-break (never index-based
   * keys, never a CSV sequence column).
   */
  private async orderedLessons(courseId: string): Promise<FlatLesson[]> {
    const rows = await this.prisma.lesson.findMany({
      where: { courseId, isPublished: true, section: { isPublished: true } },
      orderBy: [{ section: { position: 'asc' } }, { position: 'asc' }, { id: 'asc' }],
      select: { id: true, title: true, kind: true },
    });
    return rows.map((row) => ({ id: row.id, title: row.title, kind: row.kind as LessonKind }));
  }

  /**
   * Streams a file resource, but only to a caller who is actually enrolled.
   * This is why resources are not linked directly: the authorization decision
   * has to happen per request, on our origin.
   *
   * The gate runs FIRST and storage is only touched after it returns — the
   * spec asserts `getStream` was never called on the rejecting path, because
   * "we checked, then read" and "we read, then checked" are indistinguishable
   * from the outside right up until the check has a bug.
   *
   * Video and link resources 404 here rather than redirecting to their target:
   * a redirect to a third-party URL from an authenticated route is an open
   * redirect wearing a download button.
   */
  /**
   * The same file for the instructor — «عاوز أضغط عليها أعرف أحمّلها».
   *
   * `resourceStream` above gates on `LessonAccessService.require`, which has
   * no staff bypass: an admin is not enrolled, so the material he uploaded
   * 404s for him. The gate here is the route's `lesson:write` instead, the
   * same permission that let him add the file.
   */
  async adminResourceStream(
    resourceId: string,
  ): Promise<{ stream: Readable; mime: string; filename: string; size: number }> {
    const resource = await this.prisma.lessonResource.findUnique({
      where: { id: resourceId },
      select: { storageKey: true, mime: true, filename: true, title: true },
    });
    // Saved under the title he typed, not the stored filename: rows uploaded
    // before `decodeOriginalName` carry a latin1-mangled Arabic name forever.
    const ext = resource?.filename ? extname(resource.filename) : '';
    const named = resource && {
      ...resource,
      filename: `${resource.title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'file'}${ext}`,
    };
    return this.openResourceFile(named);
  }

  private async openResourceFile(
    resource: { storageKey: string | null; mime: string | null; filename: string | null } | null,
  ): Promise<{ stream: Readable; mime: string; filename: string; size: number }> {
    if (
      !resource ||
      resource.storageKey === null ||
      resource.mime === null ||
      resource.filename === null
    ) {
      throw new NotFoundException('resource not found');
    }

    const info = await this.storage.stat(resource.storageKey);
    if (!info) throw new NotFoundException('resource not found');

    return {
      stream: await this.storage.getStream(resource.storageKey),
      mime: resource.mime,
      filename: resource.filename,
      size: info.size,
    };
  }

  async resourceStream(
    userId: string,
    lessonId: string,
    resourceId: string,
  ): Promise<{ stream: Readable; mime: string; filename: string; size: number }> {
    const context = await this.access.require(userId, lessonId);

    // `lessonId: context.lessonId` is what stops a resource id from ANOTHER
    // lesson resolving here — the gate authorized one lesson, and this query
    // is scoped to that same lesson rather than to the id in the URL.
    const resource = await this.prisma.lessonResource.findFirst({
      where: { id: resourceId, lessonId: context.lessonId },
      select: { kind: true, storageKey: true, mime: true, filename: true },
    });
    return this.openResourceFile(resource);
  }
}
