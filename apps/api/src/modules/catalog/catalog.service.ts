import type { HonorBoard } from '@ayman/contracts/admin/exams';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EXAM_SHELF_TITLE } from '@ayman/contracts/quiz/scheduled';
import type {
  CatalogCourseDetail,
  CatalogList,
  CatalogStreamFilter,
} from '@ayman/contracts/catalog';
import { PrismaService } from '../../prisma/prisma.service';
import { toHonorBoardRounds } from './honor-board';
import { COURSE_BOOK_SELECT, courseBook } from '../books/course-book';
import { monthlyPlanOnSale } from '../payments/month-grants';
import { publicSale, publicTermSale } from '../payments/sale-price';

/**
 * "Published" is a THREE-level condition: the course, its section, and the
 * lesson each have to be published. Checking only the course is how a
 * half-finished chapter ends up on a public page.
 */
const PUBLISHED_LESSON = {
  isPublished: true,
  section: { isPublished: true },
} as const;

/**
 * `lessonCount` counts LECTURES, not rows.
 *
 * A quiz is the check that hangs off the lecture above it, not a thing a
 * student sits down to do — and counting it made a three-lecture course
 * advertise «٥ محاضرة» on the public card while the outline numbered its
 * quizzes «المحاضرة ٣» and «المحاضرة ٥». The same predicate is applied by
 * `CourseProgressService.recalculate`, so the card, the outline and the
 * percentage all describe one set.
 */
const isLecture = (lesson: { kind: string }): boolean => lesson.kind !== 'quiz';

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Explicit `select`, never `include`. `include` returns every scalar on the
   * model, which means adding a column to `courses` silently adds it to the
   * public API — the exact mechanism by which internal fields leak.
   */
  /**
   * `stream` is a MEMBERSHIP test, not equality: a visitor filtering for عام
   * wants every course a عام student can take, and a course serving both is
   * one of them. `{ forGeneral: true }` says exactly that and needs no OR.
   */
  async list(stream?: CatalogStreamFilter): Promise<CatalogList> {
    const rows = await this.prisma.course.findMany({
      where: {
        status: 'published',
        ...(stream === 'general' && { forGeneral: true }),
        ...(stream === 'languages' && { forLanguages: true }),
      },
      orderBy: [{ position: 'asc' }, { publishedAt: 'desc' }, { id: 'asc' }],
      select: {
        id: true,
        slug: true,
        title: true,
        subtitle: true,
        year: true,
        coverKey: true,
        forGeneral: true,
        forLanguages: true,
        emphasis: true,
        emphasisNote: true,
        monthlyPriceCents: true,
        quarterlyPriceCents: true,
        yearlyPriceCents: true,
        // «عرض» — published only while live; see `publicSale`.
        saleMonthlyPriceCents: true,
        saleYearlyPriceCents: true,
        saleEndsAt: true,
        // Every month's open flag, for `monthlyOnSale` — at most twelve rows.
        months: { select: { isOpen: true } },
        // Sellable terms only — the card's «ترم أول + ترم تاني» line.
        terms: { where: { isOpen: true, priceCents: { not: null } }, select: { id: true } },
        bookTitle: true,
        contentComplete: true,
        bookPriceCents: true,
        publishedAt: true,
        updatedAt: true,
        // The catalogue row these two are SUPERSEDED by when it is live — see
        // `courseBook`. Selected on the list and not only on the detail read,
        // because the card and the course page have to quote one price: a rail
        // that advertises 250 and a page that charges 300 is the same bug as
        // the one `courseBook` exists to close, one screen earlier.
        book: { select: COURSE_BOOK_SELECT },
        system: { select: { slug: true, nameAr: true } },
        track: { select: { labelAr: true } },
        subject: { select: { nameAr: true } },
        lessons: {
          where: PUBLISHED_LESSON,
          select: {
            kind: true,
            estimatedSeconds: true,
            video: { select: { durationSeconds: true } },
          },
        },
      },
    });

    const courses = rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      subtitle: row.subtitle,
      systemSlug: row.system.slug,
      systemNameAr: row.system.nameAr,
      year: row.year,
      trackLabelAr: row.track?.labelAr ?? null,
      subjectNameAr: row.subject.nameAr,
      coverKey: row.coverKey,
      forGeneral: row.forGeneral,
      forLanguages: row.forLanguages,
      emphasis: row.emphasis,
      emphasisNote: row.emphasisNote,
      monthlyPriceCents: row.monthlyPriceCents,
      monthlyOnSale: monthlyPlanOnSale(row.monthlyPriceCents, {
        total: row.months.length,
        open: row.months.filter((month) => month.isOpen).length,
      }),
      quarterlyPriceCents: row.quarterlyPriceCents,
      yearlyPriceCents: row.yearlyPriceCents,
      ...publicSale(row),
      /* `bookId` is deliberately dropped: it is what `priceCourseBook` needs in
         order to attach an order line to a catalogue row, and nothing a public
         payload should carry. Destructured rather than spread so adding a field
         to `CourseBook` can never leak it onto the site. */
      bookTitle: courseBook(row).bookTitle,
      bookPriceCents: courseBook(row).bookPriceCents,
      contentComplete: row.contentComplete,
      lessonCount: row.lessons.filter(isLecture).length,
      termCount: row.terms.length,
      // The video's real duration wins; estimatedSeconds is the fallback for
      // text and attachment lessons that have no duration of their own.
      totalSeconds: row.lessons.reduce(
        (sum, lesson) => sum + (lesson.video?.durationSeconds ?? lesson.estimatedSeconds),
        0,
      ),
      // publishedAt is non-null for published courses — the
      // courses_published_has_timestamp CHECK guarantees it.
      publishedAt: (row.publishedAt as Date).toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));

    return { courses, total: courses.length };
  }

  /**
   * «الترم التاني — لسه ما اتفتحش»: the terms that exist and are not on sale
   * yet, by NAME only.
   *
   * A second read rather than a wider `terms` select in `findBySlug`, on
   * purpose: that select's `where` is what guarantees every row in the public
   * `terms` list is open and priced — the list a checkout offers — and it is
   * left exactly as it was. This answers a different question and returns
   * nothing a claim could name a price for.
   *
   * ## Which closed terms count
   *
   * Only the ones AFTER the last term that is on sale, in the instructor's own
   * order (`position`). «Not on sale» is two different states that the row
   * cannot tell apart — a term that has not opened yet, and one that was sold
   * and has since been closed — and a screen that says «لسه ما اتفتحش» about
   * the second would be promising something that already ended. A term later
   * than every open one can only be the first kind.
   *
   * So a course with no term on sale at all publishes none: at the start of
   * the year that hides «الترم الأول» for the days before it opens, which is
   * the cheap direction to be wrong in.
   */
  private async upcomingTerms(courseId: string): Promise<{ id: string; title: string }[]> {
    const terms = await this.prisma.courseTerm.findMany({
      where: { courseId },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      select: { id: true, title: true, position: true, isOpen: true, priceCents: true },
    });
    const onSale = (term: { isOpen: boolean; priceCents: number | null }) =>
      term.isOpen && term.priceCents !== null;
    const lastOnSale = terms.filter(onSale).at(-1);
    if (!lastOnSale) return [];
    return terms
      .filter((term) => !onSale(term) && term.position > lastOnSale.position)
      .map((term) => ({ id: term.id, title: term.title }));
  }

  async findBySlug(slug: string): Promise<CatalogCourseDetail> {
    const row = await this.prisma.course.findFirst({
      // Compiled into the query, not checked after the fetch. A draft is
      // NOT FOUND, not FORBIDDEN — 403 confirms the slug exists and turns the
      // catalog into an oracle for unreleased course names.
      where: { slug, status: 'published' },
      select: {
        id: true,
        slug: true,
        title: true,
        subtitle: true,
        description: true,
        year: true,
        coverKey: true,
        forGeneral: true,
        forLanguages: true,
        emphasis: true,
        emphasisNote: true,
        // The admin's «لسه هننزل قريبًا» wording. Returned unconditionally —
        // it is cheap, and the CLIENT decides whether to show it (or the
        // stock fallback) once it also knows `lessonCount`, computed below.
        comingSoonNote: true,
        contentComplete: true,
        monthlyPriceCents: true,
        quarterlyPriceCents: true,
        yearlyPriceCents: true,
        saleMonthlyPriceCents: true,
        saleYearlyPriceCents: true,
        saleEndsAt: true,
        bookTitle: true,
        bookPriceCents: true,
        publishedAt: true,
        updatedAt: true,
        // ⚠️ `id`/`slug` of the book are deliberately NOT selected. They would
        // let the page deep-link «اطلب الكتاب» straight into `/books/[slug]`,
        // which is the obvious next step — but `CatalogCourseSchema` has no
        // field to carry them, and this serializer is typed against that
        // allowlist on purpose (see its own note). Adding them here without the
        // contract would be dead weight on the query.
        book: { select: COURSE_BOOK_SELECT },
        system: { select: { slug: true, nameAr: true } },
        track: { select: { labelAr: true } },
        subject: { select: { nameAr: true } },
        // الترم الأول / الترم الثاني — only OPEN, PRICED ones are worth
        // telling a visitor about; a closed or unpriced term is not for sale
        // and offering it would be a checkout button that 400s on submit.
        terms: {
          where: { isOpen: true, priceCents: { not: null } },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
          select: { id: true, title: true, priceCents: true, salePriceCents: true, subtitle: true, coverKey: true },
        },
        // «الأشهر اللي يقدر يشترك فيها». OPEN ones only, same reasoning as
        // terms one line up: a closed month is not for sale and offering it
        // would be a card that 400s on submit.
        //
        // Unlike terms, NOT filtered on `priceCents` — a month is priced from
        // the COURSE's `monthlyPriceCents` (one price for any month), so
        // requiring a per-month price would hide every month on every course.
        // The serializer below is what refuses to publish a month on a course
        // with no monthly price at all.
        // ANY month, open or closed: «has months, none open» and «has no months»
        // are the same empty `months` below, and `monthlyOnSale` tells them apart.
        _count: { select: { months: true } },
        months: {
          where: { isOpen: true },
          orderBy: [{ monthIndex: 'asc' }],
          select: {
            id: true,
            monthIndex: true,
            title: true,
            priceCents: true,
            termId: true,
            coverKey: true,
            // Published LECTURES only — quizzes are the check on the content,
            // not the content, and «شهر ٢ — ٥ محاضرات» must count what
            // `CatalogService` already calls a lesson everywhere else.
            _count: { select: { lessons: { where: { lesson: { isPublished: true, kind: { not: 'quiz' } } } } } },
          },
        },
        sections: {
          // ⚠️ Excluded from the PUBLIC outline. A monthly exam's title is
          // «امتحان نص شهر سبتمبر» — a fact about this month's cohort, on a
          // marketing page nobody asked to change, that would also tell a
          // stranger the exam schedule.
          where: { isPublished: true, title: { not: EXAM_SHELF_TITLE } },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
          select: {
            id: true,
            title: true,
            summary: true,
            coverKey: true,
            lessons: {
              where: { isPublished: true },
              orderBy: [{ position: 'asc' }, { id: 'asc' }],
              select: {
                id: true,
                title: true,
                kind: true,
                estimatedSeconds: true,
                isFreePreview: true,
                forGeneral: true,
                forLanguages: true,
                // Which curriculum months open this lecture — see
                // `CatalogLessonSchema.monthIds` for why this is public.
                months: { select: { monthId: true } },
                // `durationSeconds` only. `externalId` is NOT selected — see
                // the serializer below and `CatalogLessonSchema`.
                video: { select: { durationSeconds: true } },
              },
            },
          },
        },
      },
    });

    if (!row) throw new NotFoundException();

    const upcomingTerms = await this.upcomingTerms(row.id);

    const lessons = row.sections.flatMap((section) => section.lessons);
    // Hoisted so the narrowing survives into the `months` map below — a
    // ternary on a property access does not narrow the property inside a
    // closure, and the fallback there is the course price, not a guess.
    const monthlyPriceCents = row.monthlyPriceCents;

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      subtitle: row.subtitle,
      description: row.description,
      systemSlug: row.system.slug,
      systemNameAr: row.system.nameAr,
      year: row.year,
      trackLabelAr: row.track?.labelAr ?? null,
      subjectNameAr: row.subject.nameAr,
      coverKey: row.coverKey,
      forGeneral: row.forGeneral,
      forLanguages: row.forLanguages,
      emphasis: row.emphasis,
      emphasisNote: row.emphasisNote,
      comingSoonNote: row.comingSoonNote,
      contentComplete: row.contentComplete,
      monthlyPriceCents: row.monthlyPriceCents,
      monthlyOnSale: monthlyPlanOnSale(row.monthlyPriceCents, { total: row._count.months, open: row.months.length }),
      quarterlyPriceCents: row.quarterlyPriceCents,
      yearlyPriceCents: row.yearlyPriceCents,
      ...publicSale(row),
      /* `bookId` is deliberately dropped: it is what `priceCourseBook` needs in
         order to attach an order line to a catalogue row, and nothing a public
         payload should carry. Destructured rather than spread so adding a field
         to `CourseBook` can never leak it onto the site. */
      bookTitle: courseBook(row).bookTitle,
      bookPriceCents: courseBook(row).bookPriceCents,
      /*
       * A month is only sellable when there is a price to sell it AT. The
       * course's own `monthlyPriceCents` is that price — the instructor's
       * decision was one price for any month — and `CourseMonth.priceCents` is
       * the reserved per-month override that nothing writes yet.
       *
       * With no monthly price the whole list collapses to empty, which is the
       * correct read and not a special case: the subscribe panel already hides
       * the «شهر» card entirely when `monthlyPriceCents` is null, so publishing
       * months beside it would draw a picker for a plan that is not on sale.
       */
      months:
        monthlyPriceCents === null
          ? []
          : row.months.map((month) => ({
              id: month.id,
              monthIndex: month.monthIndex,
              title: month.title,
              lessonCount: month._count.lessons,
              priceCents: month.priceCents ?? monthlyPriceCents,
              // Only a term the checkout can actually sell under is worth
              // grouping by; a month pointing at a closed term reads as
              // ungrouped rather than as a tab with nothing behind it.
              termId: row.terms.some((term) => term.id === month.termId) ? month.termId : null,
              coverKey: month.coverKey,
            })),
      terms: row.terms.map((term) => ({
        id: term.id,
        title: term.title,
        // Guaranteed non-null by the `priceCents: { not: null }` filter
        // above — the type system cannot see that, so this is asserted
        // rather than left nullable on a schema this specific query cannot
        // actually return null for.
        priceCents: term.priceCents as number,
        salePriceCents: publicTermSale(row, term),
        subtitle: term.subtitle,
        coverKey: term.coverKey,
      })),
      upcomingTerms,
      lessonCount: lessons.filter(isLecture).length,
      totalSeconds: lessons.reduce(
        (sum, lesson) => sum + (lesson.video?.durationSeconds ?? lesson.estimatedSeconds),
        0,
      ),
      publishedAt: (row.publishedAt as Date).toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      sections: row.sections.map((section) => ({
        id: section.id,
        title: section.title,
        summary: section.summary,
        coverKey: section.coverKey,
        lessons: section.lessons.map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          kind: lesson.kind,
          estimatedSeconds: lesson.estimatedSeconds,
          isFreePreview: lesson.isFreePreview,
          forGeneral: lesson.forGeneral,
          forLanguages: lesson.forLanguages,
          monthIds: lesson.months.map((row) => row.monthId),
          // ⚠️ No video id, for ANY lesson — free preview included.
          //
          // This route is `@Public()`. It used to publish `externalId` for
          // free-preview lessons, which is how the public course page came to
          // play a video to visitors with no account at all. Per
          // `2026-08-03-login-gated-content-design.md` §4.1 the id is now
          // reachable only through `GET /api/lessons/:lessonId/player` —
          // session AND active enrollment required.
          //
          // Duration stays: it is a table-of-contents fact, not a key.
          durationSeconds: lesson.video?.durationSeconds ?? null,
        })),
      })),
    };
  }

  /**
   * لوحة الشرف — the named students on the landing page.
   *
   * ## The score decides the place; the order only seats the ties
   *
   * A pinned paper's place is its dense rank by score in its course and round
   * (`denseRanks` in `./honor-board`): every 100 is الأول, the next mark down
   * is التاني. It used to be the position in this query's order, which made
   * thirty-six 100s places 1…36 and the 99s the 37th. The `orderBy` below —
   * `instructor_rating`, then the score, then who was pinned first — now only
   * decides which card prints first among those sharing a place.
   *
   * ## Only what an instructor put here
   *
   * `honor_board_at IS NOT NULL` is the entire membership rule. Nothing here
   * derives from the score, and that is deliberate: a board that filled itself
   * would publish a child's name and photograph on the public internet because
   * they did well on a quiz.
   *
   * ## No ids on the wire
   *
   * This is the only public payload on the platform that describes a named
   * minor. A user id or an attempt id on it would let a stranger enumerate
   * students straight from the landing page, so the projection carries a name,
   * a photo key, the exam and the mark, and stops.
   *
   * Twelve rows. The board has four visible places and the section is not a
   * leaderboard — a cap keeps a forgotten toggle from turning the landing page
   * into a class list.
   */
  async honorBoard(): Promise<HonorBoard> {
    /*
     * الصفوف اللي المدرّس حطّها بإيده — المصدر التاني للّوحة.
     *
     * ريكويست لوحده مش join: مفيش علاقة بين الجدولين أصلاً (ده بالظبط
     * سبب وجوده — تكريم من غير ورقة)، والدمج بيحصل في `toHonorBoardRounds`
     * على اليوم المصري.
     *
     * نفس سقف الـ400 اللي فوق ونفس السبب: الأرشيف بيقرا من نفس النتيجة،
     * و٢٤ دور × أربع خانات = ٩٦، والباقي مساحة لدور اتملا بكرم.
     */
    const pins = await this.prisma.honorBoardPin.findMany({
      orderBy: [{ honoredAt: 'desc' }, { rank: 'asc' }],
      take: 400,
      select: {
        honoredAt: true,
        rank: true,
        reason: true,
        photoKey: true,
        course: { select: { year: true, forGeneral: true, forLanguages: true } },
        // The mark on a card ranked from a month exam. Rank is NOT read from it.
        attempt: { select: { scaledScore: true, gradeOutOf: true } },
        user: {
          select: {
            image: true,
            studentProfile: {
              select: {
                fullName: true,
                honorPhotoKey: true,
                // الشارة لما مايكونش فيه كورس — «أولى بكالوريا — لغات».
                year: true,
                schoolStream: true,
              },
            },
          },
        },
      },
    });

    const rows = await this.prisma.quizAttempt.findMany({
      where: { honorBoardAt: { not: null }, state: 'submitted' },
      orderBy: [
        { instructorRating: 'desc' },
        { scaledScore: 'desc' },
        { honorBoardAt: 'asc' },
      ],
      /*
       * 24 read, 12 kept. A late sitting is filtered out BELOW rather than in
       * the WHERE, because «late» compares two COLUMNS — `started_at` against
       * its quiz's `late_after` — and Prisma's `where` cannot express a
       * column-to-column comparison. Over-fetching by one page and trimming
       * keeps the board full even when some pinned papers are filtered, and 24
       * rows is nothing.
       */
      /*
       * Was 24 — one page of the landing board. The archive reads the same
       * query, so the cap has to cover every round it will ever show: 24
       * rounds x 4 winners is 96, and 400 leaves room for a round the owner
       * pinned generously without making this a scan. Rounds are capped at 24
       * below, so an older board falls off the archive rather than off a card.
       */
      take: 400,
      select: {
        startedAt: true,
        scaledScore: true,
        gradeOutOf: true,
        user: {
          select: {
            image: true,
            // `honorPhotoKey` and not `image`: the avatar is the student's
            // own and this board is public. See the column's own note.
            studentProfile: { select: { fullName: true, honorPhotoKey: true } },
          },
        },
        honorBoardAt: true,
        quiz: {
          select: {
            lateAfter: true,
            lesson: {
              select: {
                title: true,
                // The card's course chip. `year` + the two stream flags rather
                // than slicing the course TITLE on its dash: the title is
                // owner-editable copy and a chip built from it would change
                // shape the first time he renames a course.
                course: { select: { year: true, forGeneral: true, forLanguages: true } },
              },
            },
          },
        },
      },
    });

    const eligible = rows
      /*
       * Belt and braces with `ManualGradingService.mark`, which already
       * refuses to pin a late sitting. This is the READ side of the same
       * rule, and it covers the one case the write cannot: a paper pinned
       * BEFORE `lateAfter` was set on its exam. The board is public and it
       * is about children — it is worth being sure twice.
       */
      .filter((row) => row.quiz.lateAfter === null || row.startedAt <= row.quiz.lateAfter)
      // Non-null by the WHERE above. Narrowed here rather than cast inside
      // `toHonorBoardRounds`, so that file never has to know about a state
      // this query has already excluded.
      .map((row) => ({ ...row, honorBoardAt: row.honorBoardAt as Date }));

    /*
     * `toHonorBoardRounds` ranks by score, not by position in `eligible`; the
     * `orderBy` above only seats the cards that share a place. See its header.
     */
    const periods = toHonorBoardRounds(eligible, pins);

    return { entries: periods[0]?.entries ?? [], periods };
  }

}
