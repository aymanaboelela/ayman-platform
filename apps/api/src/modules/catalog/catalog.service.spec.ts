// Prisma 7 doesn't auto-load .env, and this spec runs outside Nest's bootstrap
// (main.ts), so DATABASE_URL must be loaded explicitly before anything reads it.
import 'dotenv/config';
import { NotFoundException } from '@nestjs/common';
import { CatalogCourseDetailSchema, CatalogListSchema } from '@ayman/contracts/catalog';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CatalogService } from './catalog.service';

describe('CatalogService', () => {
  let prisma: PrismaService;
  let service: CatalogService;
  let userId: string;
  let publishedSlug: string;
  let draftSlug: string;
  let publishedCourseId: string;

  beforeAll(async () => {
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    }) as unknown as PrismaService;
    await prisma.$connect();
    service = new CatalogService(prisma);

    const suffix = Date.now().toString(36);
    const user = await prisma.user.create({
      data: { id: `cat-${suffix}`, name: 'أ', email: `cat-${suffix}@example.com`, role: 'admin' },
    });
    userId = user.id;
    const offering = await prisma.subjectOffering.findFirstOrThrow({ where: { year: 2 } });
    const base = {
      systemId: offering.systemId,
      year: 2,
      trackId: offering.trackId,
      subjectId: offering.subjectId,
      instructorId: user.id,
      title: 'البرمجة وعلوم الحاسب',
      description: 'وصف',
    };

    publishedSlug = `cat-pub-${suffix}`;
    draftSlug = `cat-draft-${suffix}`;

    const published = await prisma.course.create({
      data: { ...base, slug: publishedSlug, status: 'published', publishedAt: new Date() },
    });
    publishedCourseId = published.id;
    await prisma.course.create({ data: { ...base, slug: draftSlug } });

    const visible = await prisma.courseSection.create({
      data: { courseId: published.id, title: 'قسم منشور', position: 0, isPublished: true },
    });
    const hidden = await prisma.courseSection.create({
      data: { courseId: published.id, title: 'قسم مخفي', position: 1, isPublished: false },
    });

    const preview = await prisma.lesson.create({
      data: {
        courseId: published.id,
        sectionId: visible.id,
        title: 'مقدمة',
        kind: 'video',
        position: 0,
        isPublished: true,
        isFreePreview: true,
        estimatedSeconds: 300,
      },
    });
    await prisma.lessonVideo.create({
      data: {
        lessonId: preview.id,
        provider: 'youtube',
        externalId: 'dQw4w9WgXcQ',
        durationSeconds: 300,
      },
    });

    const paid = await prisma.lesson.create({
      data: {
        courseId: published.id,
        sectionId: visible.id,
        title: 'الدرس الأول',
        kind: 'video',
        position: 1,
        isPublished: true,
        isFreePreview: false,
        estimatedSeconds: 600,
      },
    });
    await prisma.lessonVideo.create({
      data: { lessonId: paid.id, provider: 'youtube', externalId: 'aBcDeFgHiJk', durationSeconds: 600 },
    });

    await prisma.lesson.create({
      data: {
        courseId: published.id,
        sectionId: visible.id,
        title: 'مسودة درس',
        kind: 'text',
        position: 2,
        isPublished: false,
      },
    });
    await prisma.lesson.create({
      data: {
        courseId: published.id,
        sectionId: hidden.id,
        title: 'درس في قسم مخفي',
        kind: 'text',
        position: 0,
        isPublished: true,
      },
    });
  });

  afterAll(async () => {
    await prisma.course.deleteMany({ where: { instructorId: userId } });
    await prisma.user.delete({ where: { id: userId } }).catch(() => undefined);
    await prisma.$disconnect();
  });

  it('matches the shared contract exactly', async () => {
    const list = await service.list();
    expect(() => CatalogListSchema.parse(list)).not.toThrow();
    const detail = await service.findBySlug(publishedSlug);
    expect(() => CatalogCourseDetailSchema.parse(detail)).not.toThrow();
  });

  it('never lists a draft course', async () => {
    const { courses } = await service.list();
    expect(courses.some((c) => c.slug === publishedSlug)).toBe(true);
    expect(courses.some((c) => c.slug === draftSlug)).toBe(false);
  });

  it('404s a draft by slug — a 403 would confirm it exists', async () => {
    await expect(service.findBySlug(draftSlug)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.findBySlug('does-not-exist')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('hides unpublished sections and unpublished lessons', async () => {
    const detail = await service.findBySlug(publishedSlug);
    expect(detail.sections).toHaveLength(1);
    expect(detail.sections[0]?.title).toBe('قسم منشور');
    const titles = detail.sections[0]?.lessons.map((l) => l.title) ?? [];
    expect(titles).toEqual(['مقدمة', 'الدرس الأول']);
  });

  // Was "exposes the video id ONLY for free-preview lessons". The free-preview
  // carve-out is gone: this route is `@Public()`, and publishing the id for
  // previews is how the public course page came to play video to visitors with
  // no account at all. The id is now reachable only through
  // `GET /api/lessons/:lessonId/player`, which requires a session AND an active
  // enrolment — see `catalog.service.ts` and the login-gated-content design.
  //
  // Asserted for the free-preview lesson SPECIFICALLY (`lessons[0]`), because
  // that is the one the old contract allowed through: a regression here would
  // reopen exactly the hole this closed, and would pass a test that only
  // checked the non-preview lesson.
  it('never exposes the video id, free preview included', async () => {
    const detail = await service.findBySlug(publishedSlug);
    const lessons = detail.sections[0]?.lessons ?? [];

    // ABSENT, not null. `toBeNull()` would still pass if the serializer started
    // emitting `videoExternalId: null` — and a field that exists on the wire is
    // one `?:` away from carrying a value again.
    expect(lessons[0]).not.toHaveProperty('videoExternalId');
    expect(lessons[1]).not.toHaveProperty('videoExternalId');
    // `lessons[0]` is the FREE-PREVIEW lesson and `lessons[1]` is not. Both are
    // asserted because the preview is the one the old contract let through: a
    // test that only checked the non-preview lesson would have passed against
    // the exact code this replaced.
    expect(lessons[0]?.isFreePreview).toBe(true);
    expect(lessons[1]?.isFreePreview).toBe(false);

    // The strongest form of the same assertion, independent of the field name:
    // neither real id planted in `beforeAll` appears anywhere in the payload,
    // however it might be nested or renamed.
    const raw = JSON.stringify(detail);
    expect(raw).not.toContain('dQw4w9WgXcQ');
    expect(raw).not.toContain('aBcDeFgHiJk');

    // Durations stay — a table-of-contents fact, not a key. They drive the
    // "المدة" chip, so dropping them would be a visible regression.
    expect(lessons[1]?.durationSeconds).toBe(600);
  });

  it('leaks no internal field in the serialized payload', async () => {
    const raw = JSON.stringify(await service.findBySlug(publishedSlug));
    for (const forbidden of [
      'priceCents',
      'instructorId',
      'status',
      'visibleFrom',
      'visibleTo',
      'unlocksAfterLessonId',
      'viewLimit',
      'contentGroupId',
      'completionPassGrade',
      'bodyHtml',
    ]) {
      expect(raw).not.toContain(forbidden);
    }
  });

  it('counts and sums only the lessons a visitor can actually see', async () => {
    const { courses } = await service.list();
    const course = courses.find((c) => c.slug === publishedSlug);
    expect(course?.lessonCount).toBe(2);
    expect(course?.totalSeconds).toBe(900);
  });

  it('orders by position with an id tie-break, never by insertion', async () => {
    const detail = await service.findBySlug(publishedSlug);
    const lessons = detail.sections[0]?.lessons ?? [];
    expect(lessons.map((l) => l.title)).toEqual(['مقدمة', 'الدرس الأول']);
  });

  describe('terms', () => {
    afterEach(async () => {
      await prisma.courseTerm.deleteMany({ where: { courseId: publishedCourseId } });
    });

    it('lists only OPEN, PRICED terms — a visitor cannot buy a closed or unpriced one', async () => {
      await prisma.courseTerm.create({
        data: { courseId: publishedCourseId, title: 'الترم الأول', position: 0, priceCents: 45000, isOpen: true },
      });
      await prisma.courseTerm.create({
        data: { courseId: publishedCourseId, title: 'ترم مقفول', position: 1, priceCents: 45000, isOpen: false },
      });
      await prisma.courseTerm.create({
        data: { courseId: publishedCourseId, title: 'ترم من غير سعر', position: 2, priceCents: null, isOpen: true },
      });

      const detail = await service.findBySlug(publishedSlug);
      expect(detail.terms).toEqual([{ id: expect.any(String), title: 'الترم الأول', priceCents: 45000, salePriceCents: null, subtitle: null, coverKey: null }]);
    });

    it('names a term that has not opened yet — and only one that comes AFTER a term on sale', async () => {
      // «الترم الاول» on sale, «الترم التاني» created and not opened: the shape
      // of the live year-2 course.
      await prisma.courseTerm.create({
        data: { courseId: publishedCourseId, title: 'الترم الاول', position: 0, priceCents: 45000, isOpen: true },
      });
      await prisma.courseTerm.create({
        data: { courseId: publishedCourseId, title: 'الترم التاني', position: 1, priceCents: null, isOpen: false },
      });

      const detail = await service.findBySlug(publishedSlug);
      expect(detail.terms.map((term) => term.title)).toEqual(['الترم الاول']);
      // A name and an id — never a price, never anything a claim could carry.
      expect(detail.upcomingTerms).toEqual([{ id: expect.any(String), title: 'الترم التاني' }]);
      expect(CatalogCourseDetailSchema.safeParse(detail).success).toBe(true);
    });

    it('does not call a term that was sold and then closed «upcoming»', async () => {
      // The first term has ended and been closed; the second is running.
      // «لسه ما اتفتحش» about the first would be a promise that already ended.
      await prisma.courseTerm.create({
        data: { courseId: publishedCourseId, title: 'الترم الاول', position: 0, priceCents: 45000, isOpen: false },
      });
      await prisma.courseTerm.create({
        data: { courseId: publishedCourseId, title: 'الترم التاني', position: 1, priceCents: 45000, isOpen: true },
      });

      const detail = await service.findBySlug(publishedSlug);
      expect(detail.terms.map((term) => term.title)).toEqual(['الترم التاني']);
      expect(detail.upcomingTerms).toEqual([]);
    });

    it('names no upcoming term on a course with none on sale, or with no terms at all', async () => {
      expect((await service.findBySlug(publishedSlug)).upcomingTerms).toEqual([]);

      await prisma.courseTerm.create({
        data: { courseId: publishedCourseId, title: 'الترم الاول', position: 0, priceCents: null, isOpen: false },
      });
      expect((await service.findBySlug(publishedSlug)).upcomingTerms).toEqual([]);
    });

    it('matches the shared contract with terms present', async () => {
      await prisma.courseTerm.create({
        data: { courseId: publishedCourseId, title: 'الترم الأول', position: 0, priceCents: 45000 },
      });
      const detail = await service.findBySlug(publishedSlug);
      expect(CatalogCourseDetailSchema.safeParse(detail).success).toBe(true);
    });
  });

  /*
   * «فيه شهور، ومفيش ولا واحد مفتوح» — the monthly plan is priced and not for
   * sale. The price must stay (every «is it free?» check reads it); the flag
   * is what tells the storefront there is nothing to buy.
   */
  describe('monthlyOnSale', () => {
    let original: { requiresGrant: boolean; monthlyPriceCents: number | null };
    beforeAll(async () => {
      original = await prisma.course.findUniqueOrThrow({
        where: { id: publishedCourseId },
        select: { requiresGrant: true, monthlyPriceCents: true },
      });
      await prisma.course.update({
        where: { id: publishedCourseId },
        data: { requiresGrant: true, monthlyPriceCents: 25000 },
      });
    });
    afterEach(async () => {
      await prisma.courseMonth.deleteMany({ where: { courseId: publishedCourseId } });
    });
    afterAll(async () => {
      await prisma.course.update({ where: { id: publishedCourseId }, data: original });
    });

    const listed = async () =>
      (await service.list()).courses.find((course) => course.id === publishedCourseId);

    it('is on sale with no months at all — the old thirty-day plan', async () => {
      expect((await service.findBySlug(publishedSlug)).monthlyOnSale).toBe(true);
      expect((await listed())?.monthlyOnSale).toBe(true);
    });

    it('is OFF sale when every month is closed — and the price is still there', async () => {
      await prisma.courseMonth.create({
        data: { courseId: publishedCourseId, monthIndex: 1, title: 'شهر ١', isOpen: false },
      });
      const detail = await service.findBySlug(publishedSlug);
      expect(detail.monthlyOnSale).toBe(false);
      expect(detail.monthlyPriceCents).toBe(25000);
      expect(detail.months).toEqual([]);
      expect((await listed())?.monthlyOnSale).toBe(false);
      expect(CatalogCourseDetailSchema.safeParse(detail).success).toBe(true);
    });

    it('is on sale again the moment one month opens', async () => {
      await prisma.courseMonth.create({
        data: { courseId: publishedCourseId, monthIndex: 1, title: 'شهر ١', isOpen: false },
      });
      await prisma.courseMonth.create({
        data: { courseId: publishedCourseId, monthIndex: 2, title: 'شهر ٢', isOpen: true },
      });
      expect((await service.findBySlug(publishedSlug)).monthlyOnSale).toBe(true);
      expect((await listed())?.monthlyOnSale).toBe(true);
    });
  });

  // Regression: `list()`'s own `select` and return mapping used to omit
  // `bookTitle`/`bookPriceCents` entirely — present on `findBySlug` (the
  // course page reads them fine) but silently `undefined` on `list()` (the
  // catalog rail, `/library`, and now the dashboard's `EnrolledCourseCard`
  // all read the LIST shape). A book-having course therefore looked
  // book-less everywhere except its own detail page, and `BookOrderButton`
  // would never have shown up wherever a caller only had the list row to
  // work from.
  describe('book', () => {
    afterEach(async () => {
      await prisma.course.update({
        where: { id: publishedCourseId },
        data: { bookTitle: null, bookPriceCents: null },
      });
    });

    it('carries bookTitle/bookPriceCents on the LIST endpoint, not only the detail one', async () => {
      await prisma.course.update({
        where: { id: publishedCourseId },
        data: { bookTitle: 'كتاب البرمجة', bookPriceCents: 25000 },
      });

      const { courses } = await service.list();
      const course = courses.find((c) => c.slug === publishedSlug);
      expect(course?.bookTitle).toBe('كتاب البرمجة');
      expect(course?.bookPriceCents).toBe(25000);

      const detail = await service.findBySlug(publishedSlug);
      expect(detail.bookTitle).toBe('كتاب البرمجة');
      expect(detail.bookPriceCents).toBe(25000);
    });

    it('reports null on the LIST endpoint for a course with no book configured', async () => {
      const { courses } = await service.list();
      const course = courses.find((c) => c.slug === publishedSlug);
      expect(course?.bookTitle).toBeNull();
      expect(course?.bookPriceCents).toBeNull();
    });

    it('still matches the shared LIST contract with a book configured', async () => {
      await prisma.course.update({
        where: { id: publishedCourseId },
        data: { bookTitle: 'كتاب البرمجة', bookPriceCents: 25000 },
      });
      const list = await service.list();
      expect(CatalogListSchema.safeParse(list).success).toBe(true);
    });

    // «توحيد» — the catalogue and the course page have to name ONE book at ONE
    // price. Every test below sets the legacy pair to a DIFFERENT title and a
    // DIFFERENT number from the linked `books` row on purpose: an assertion
    // where the two agree cannot tell which one the serializer actually read,
    // and "they happen to be equal in the fixture" is exactly how this bug
    // survived in the first place.
    describe('unification with the books catalogue', () => {
      const LEGACY = { bookTitle: 'حجز الكتاب هيتبعتلك لحد البيت', bookPriceCents: 25000 };

      afterEach(async () => {
        await prisma.book.deleteMany({ where: { courseId: publishedCourseId } });
      });

      const linkBook = (data: { isActive?: boolean; showOnCourse?: boolean }) =>
        prisma.book.create({
          data: {
            slug: `cat-book-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
            titleAr: 'كتاب البرمجة وعلوم الحاسب',
            priceCents: 30000,
            courseId: publishedCourseId,
            ...data,
          },
        });

      it('quotes the catalogue title and price, not the legacy columns', async () => {
        await prisma.course.update({ where: { id: publishedCourseId }, data: LEGACY });
        await linkBook({ isActive: true, showOnCourse: true });

        const detail = await service.findBySlug(publishedSlug);
        expect(detail.bookTitle).toBe('كتاب البرمجة وعلوم الحاسب');
        expect(detail.bookPriceCents).toBe(30000);

        // The card and the page read the same row. A rail that advertises 250
        // beside a page that says 300 is the same defect, one screen earlier.
        const { courses } = await service.list();
        const card = courses.find((c) => c.slug === publishedSlug);
        expect(card?.bookTitle).toBe('كتاب البرمجة وعلوم الحاسب');
        expect(card?.bookPriceCents).toBe(30000);
      });

      // The `books_backfill_inactive` state: a row exists for this course, but
      // it was created from CTA copy and a human has not promoted it yet.
      // Falling through to the legacy pair is what keeps «اطلب الكتاب» on the
      // page for those courses — dropping the fallback would delete a live
      // call to action rather than unify anything.
      it('falls back to the legacy columns while the catalogue row is inactive', async () => {
        await prisma.course.update({ where: { id: publishedCourseId }, data: LEGACY });
        await linkBook({ isActive: false, showOnCourse: true });

        const detail = await service.findBySlug(publishedSlug);
        expect(detail.bookTitle).toBe(LEGACY.bookTitle);
        expect(detail.bookPriceCents).toBe(LEGACY.bookPriceCents);
      });

      // ⚠️ THE test that separates the two flags, and the one that is easy to
      // get backwards.
      //
      // `showOnCourse: false` is the admin ANSWERING the placement question —
      // «الكتاب ده يتباع من قسم الكتب بس» — so the course page shows NOTHING.
      // It must NOT fall through to the legacy pair the way `isActive: false`
      // above does: that would answer "don't advertise it here" by advertising
      // it here, under the old CTA-copy title and at whatever price that column
      // was left at. The flag would be inert, and inert in the direction that
      // quotes the wrong number.
      //
      // The legacy pair is set on the course FIRST precisely so this test can
      // fail: with the columns null, `null` would prove nothing.
      it('shows no book at all when the live catalogue row is hidden from the course page', async () => {
        await prisma.course.update({ where: { id: publishedCourseId }, data: LEGACY });
        await linkBook({ isActive: true, showOnCourse: false });

        const detail = await service.findBySlug(publishedSlug);
        expect(detail.bookTitle).toBeNull();
        expect(detail.bookPriceCents).toBeNull();
      });

      // A course with NO legacy pair and no live catalogue row sells nothing —
      // `null`, which is what gates «اطلب الكتاب» everywhere it can appear.
      it('reports null when neither the catalogue nor the legacy columns have an answer', async () => {
        await linkBook({ isActive: false, showOnCourse: true });

        const detail = await service.findBySlug(publishedSlug);
        expect(detail.bookTitle).toBeNull();
        expect(detail.bookPriceCents).toBeNull();
      });

      // A book that exists ONLY in the catalogue — the course's own columns
      // were never filled in. This is the shape every new course should have
      // once the ramp ends, so it is the one that must not depend on the
      // fallback at all.
      it('quotes the catalogue for a course whose legacy columns were never filled', async () => {
        await linkBook({ isActive: true, showOnCourse: true });

        const detail = await service.findBySlug(publishedSlug);
        expect(detail.bookTitle).toBe('كتاب البرمجة وعلوم الحاسب');
        expect(detail.bookPriceCents).toBe(30000);
        expect(CatalogCourseDetailSchema.safeParse(detail).success).toBe(true);
      });
    });
  });
});
