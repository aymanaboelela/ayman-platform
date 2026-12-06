// Prisma 7 doesn't auto-load .env, and this spec runs outside Nest's bootstrap
// (main.ts), so DATABASE_URL must be loaded explicitly before anything reads it.
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { copy } from '@ayman/contracts/copy';
import type { ExportBookOrdersQuery } from '@ayman/contracts/admin/book-orders';
import { PrismaClient } from '../../generated/prisma/client';
import type { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import type { MediaService } from '../media/media.service';
import type { SettingsService } from '../admin/settings/settings.service';
import { BooksService } from '../books/books.service';
import { NotificationsService } from '../notifications/notifications.service';
import { FinanceOverviewService } from '../expenses/finance-overview.service';
import { DEFAULT_BOOK_SHIPPING_RATES, bookShippingCentsFor } from '@ayman/contracts/books';
import { BookOrdersService } from './book-orders.service';

/* `bookPrintNotice` is on for this suite (it runs as his stack, where every
   key is on) except in the one case that closes it — a variable rather than a
   `jest.fn`, so a case that forgets to restore it fails the next one loudly.
   Every other key keeps the real module's answer. */
let printNoticeOn = true;
jest.mock('../../common/entitlements', () => {
  const actual = jest.requireActual('../../common/entitlements');
  return {
    ...actual,
    isFeatureEnabled: (key: string) =>
      key === 'bookPrintNotice' ? printNoticeOn : actual.isFeatureEnabled(key),
  };
});

/**
 * Pinned so these assertions do not move when someone edits the live delivery
 * rates in the shared dev database. These three are the real defaults.
 */
const SHIPPING_RATES = DEFAULT_BOOK_SHIPPING_RATES;

/**
 * The governorate every fixture address below ships to — القاهرة.
 *
 * ⚠️ PINNED, and it used to be `findFirstOrThrow()`. That was harmless while
 * delivery was one flat fee and became a coin-flip the moment it depended on
 * the address: «أول محافظة في الجدول» is whatever Postgres feels like
 * returning, so the expected total would have been 80, 100 or 150 EGP
 * depending on the plan — a suite that fails on a different machine for a
 * reason nothing in the diff explains.
 */
const FIXTURE_GOVERNORATE = '01';

/** What that address costs to deliver to — derived, never a second literal, so
 *  this file cannot disagree with the table it is testing. */
const SHIPPING_CENTS = bookShippingCentsFor(FIXTURE_GOVERNORATE, SHIPPING_RATES);

describe('BookOrdersService', () => {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  }) as unknown as PrismaService;
  const audit = new AuditService(prisma);
  // `uploadScreenshot` is the only method that reaches `MediaService`, and it
  // is not exercised below — `create`/`submitPayment` only check the KEY's
  // prefix string, never the storage behind it. Same reasoning as
  // `payments.service.spec.ts`'s own stub.
  const media = {} as unknown as MediaService;
  /*
   * The real `BooksService`, not a stub. Two of its three uses here are the
   * whole point of the cart path — a catalogue lookup that must read
   * `books.price_cents` and never the request, and a stock check — so stubbing
   * it would test the mock. Its own `SettingsService` dependency IS stubbed, at
   * the one method used: the delivery fee is a settings read, and pinning it to
   * a literal keeps these assertions from moving when someone edits the live
   * shipping price in the shared dev database.
   */
  const settings = {
    read: async () => ({ store: { shippingRates: SHIPPING_RATES } }),
  } as unknown as SettingsService;
  const books = new BooksService(prisma, audit, settings);
  /*
    A real `NotificationsService`, with no realtime fan-out behind it.

    Paying for an order now writes an alert for whoever ships parcels, in the
    same transaction — so the service cannot be built without one. The live
    delivery half is `@Optional()` (see the service's constructor): these cases
    assert what gets WRITTEN, and a Redis connection would be a second thing to
    keep alive for nothing.
  */
  const service = new BookOrdersService(
    prisma,
    audit,
    media,
    books,
    new NotificationsService(prisma),
  );

  let adminId = '';
  let studentId = '';
  let strangerId = '';
  /** A registered student whose `phoneNumber` is set — the whole point of the
   *  guest→student link in `create()`. Every other fixture user has none, so
   *  their orders stay guest orders however they are placed. */
  let linkedStudentId = '';
  let linkedPhone = '';
  let bookedCourseId = '';
  let noBookCourseId = '';
  let governorateCode = '';
  let bookA = '';
  let bookB = '';
  let soldOutBook = '';
  /** The one catalogue fixture with a stream of its own — every other book
   *  defaults to «الاتنين», which cannot distinguish "read off the book" from
   *  "fell back to the course". */
  let languagesBook = '';
  /** Its opposite, «عربي» only. Needed to prove a stream FILTER excludes
   *  anything: a default «الاتنين» book matches both filters by design, so a
   *  test built on one can never see the filter work. */
  let generalBook = '';

  beforeAll(async () => {
    await prisma.$connect();
    const stamp = Date.now();

    adminId = (
      await prisma.user.create({
        data: { id: `book-admin-${stamp}`, name: 'أدمن', email: `book-admin-${stamp}@t.test`, role: 'admin' },
      })
    ).id;
    studentId = (
      await prisma.user.create({
        data: { id: `book-student-${stamp}`, name: 'طالب', email: `book-student-${stamp}@t.test` },
      })
    ).id;
    strangerId = (
      await prisma.user.create({
        data: { id: `book-stranger-${stamp}`, name: 'غريب', email: `book-stranger-${stamp}@t.test` },
      })
    ).id;
    /* E.164, because that is the only form `users.phone_number` is ever
       written in and the link is an exact string equality. Derived from the
       clock so two runs against this shared database never collide on the
       UNIQUE index. */
    linkedPhone = `+2015${String(stamp).slice(-8)}`;
    linkedStudentId = (
      await prisma.user.create({
        data: {
          id: `book-linked-${stamp}`,
          name: 'طالب سجّل بعدين',
          email: `book-linked-${stamp}@t.test`,
          phoneNumber: linkedPhone,
        },
      })
    ).id;

    const system = await prisma.educationSystem.findFirstOrThrow({ where: { slug: 'bacalorya' } });
    const subject = await prisma.subject.findFirstOrThrow();
    /* By CODE, not `findFirstOrThrow()` — see `FIXTURE_GOVERNORATE`. The row is
       still read rather than assumed, so a taxonomy that lost القاهرة fails
       here with a clear message instead of as a foreign-key violation forty
       assertions later. */
    const governorate = await prisma.governorate.findUniqueOrThrow({
      where: { code: FIXTURE_GOVERNORATE },
    });
    governorateCode = governorate.code;

    bookedCourseId = (
      await prisma.course.create({
        data: {
          slug: `book-order-course-${stamp}`,
          title: 'كورس بيه كتاب',
          status: 'published',
          publishedAt: new Date(),
          systemId: system.id,
          subjectId: subject.id,
          year: 2,
          instructorId: adminId,
          bookTitle: 'كتاب الفيزياء',
          bookPriceCents: 25000,
          /* عربي only, deliberately not the «الاتنين» default: the export's
             stream column falls back to the COURSE for a line with no book,
             and a fixture that says «الاتنين» everywhere cannot tell the
             fallback from the book's own answer. */
          forGeneral: true,
          forLanguages: false,
        },
      })
    ).id;

    noBookCourseId = (
      await prisma.course.create({
        data: {
          slug: `no-book-course-${stamp}`,
          title: 'كورس من غير كتاب',
          status: 'published',
          publishedAt: new Date(),
          systemId: system.id,
          subjectId: subject.id,
          year: 2,
          instructorId: adminId,
        },
      })
    ).id;

    /* The catalogue fixtures. `bookA` and `bookB` are two ordinary titles at
       two different prices — enough to prove a multi-line total — and
       `soldOutBook` is the one case `priceCart` has to REFUSE rather than
       silently reduce. */
    bookA = (
      await prisma.book.create({
        data: {
          slug: `book-a-${stamp}`,
          titleAr: 'كتاب الترم الأول',
          subjectId: subject.id,
          year: 1,
          term: 'first',
          priceCents: 25_000,
        },
      })
    ).id;
    bookB = (
      await prisma.book.create({
        data: {
          slug: `book-b-${stamp}`,
          titleAr: 'كتاب الترم التاني',
          subjectId: subject.id,
          year: 2,
          term: 'second',
          priceCents: 18_000,
        },
      })
    ).id;
    soldOutBook = (
      await prisma.book.create({
        data: {
          slug: `book-sold-out-${stamp}`,
          titleAr: 'كتاب خلص',
          priceCents: 10_000,
          stock: 0,
        },
      })
    ).id;
    languagesBook = (
      await prisma.book.create({
        data: {
          slug: `book-languages-${stamp}`,
          titleAr: 'كتاب لغات',
          subjectId: subject.id,
          year: 1,
          term: 'first',
          priceCents: 30_000,
          forGeneral: false,
          forLanguages: true,
        },
      })
    ).id;
    generalBook = (
      await prisma.book.create({
        data: {
          slug: `book-general-${stamp}`,
          titleAr: 'كتاب عربي',
          subjectId: subject.id,
          year: 1,
          term: 'first',
          priceCents: 30_000,
          forGeneral: true,
          forLanguages: false,
        },
      })
    ).id;
  });

  /*
   * Every phone this spec books with — in BOTH spellings, and that is the part
   * that bites. A student order is normalised to E.164 on the way in; an order
   * `adminCreate` writes is stored exactly as the admin typed it. Listing one
   * form leaves the other behind, and one survivor is enough (see `beforeEach`).
   */
  const FIXTURE_PHONES = ['01012345678', '01555000111', '01555000222', '01555000444'].flatMap(
    (local) => [local, `+2${local}`],
  );

  beforeEach(async () => {
    await prisma.bookOrder.deleteMany({ where: { userId: { in: [studentId, strangerId, linkedStudentId] } } });
    // Guest orders carry `userId: null`, so the filter above never catches
    // them — clean up by course id instead, scoped to this spec's own fixture
    // courses so nothing in the shared dev database is touched.
    await prisma.bookOrder.deleteMany({
      where: { userId: null, courseId: { in: [bookedCourseId, noBookCourseId] } },
    });
    /* A CART order has no `courseId` at all, so neither filter above reaches
       it. Scoped to this spec's own books so nothing shared is touched. */
    await prisma.bookOrder.deleteMany({
      where: { items: { some: { bookId: { in: [bookA, bookB, soldOutBook, languagesBook, generalBook] } } } },
    });
    /*
     * And by PHONE — the one key that reaches an order neither filter above can.
     *
     * Two different ways a row escapes the id-scoped deletes:
     *
     * · `afterAll` deletes the users, books and courses the filters above name,
     *   so the instant a run ends, any order it left becomes unreachable by its
     *   own cleanup — the next run looks for books that no longer exist and
     *   matches nothing. Rows accumulate permanently, one failed run at a time.
     *   Found at 514 orders on `01012345678`, dating back three weeks.
     *
     * · `adminCreate` writes «عميل بالتليفون» with no `userId`, no `courseId`
     *   and a line whose book is not one of the fixtures — so all three filters
     *   miss it and it survives into the next test.
     *
     * Either way it is not a tidiness problem: `create()`'s duplicate guard
     * matches on PHONE across the whole table within `DUPLICATE_WINDOW_DAYS`,
     * deliberately wider than the reuse match so it catches the same human on a
     * new device. A leftover row on one of these numbers is a real prior order
     * as far as the service is concerned, and every duplicate case goes red —
     * while each of them passes on its own. That is the shape of every «مرة
     * بيعدّي ومرة لأ» report about this file.
     */
    await prisma.bookOrder.deleteMany({
      where: { phone: { in: FIXTURE_PHONES } },
    });
  });

  afterAll(async () => {
    await prisma.bookOrder.deleteMany({ where: { userId: { in: [studentId, strangerId, linkedStudentId] } } });
    await prisma.bookOrder.deleteMany({
      where: { userId: null, courseId: { in: [bookedCourseId, noBookCourseId] } },
    });
    /* A CART order has no `courseId` at all, so neither filter above reaches
       it. Scoped to this spec's own books so nothing shared is touched. */
    await prisma.bookOrder.deleteMany({
      where: { items: { some: { bookId: { in: [bookA, bookB, soldOutBook, languagesBook, generalBook] } } } },
    });
    // Never `deleteMany` on `audit_log` — INSERT-only at the database level.
    await prisma.book.deleteMany({ where: { id: { in: [bookA, bookB, soldOutBook, languagesBook, generalBook] } } });
    await prisma.course.deleteMany({ where: { id: { in: [bookedCourseId, noBookCourseId] } } });
    await prisma.user.deleteMany({ where: { id: { in: [studentId, strangerId, linkedStudentId, adminId] } } });
    await prisma.$disconnect();
  });

  const validScreenshotKey = () => `book-order-proof/${randomUUID()}.webp`;

  const address = () => ({
    courseId: bookedCourseId,
    fullName: 'أحمد محمد',
    phone: '01012345678',
    altPhone: '01098765432',
    governorateCode,
    city: 'القاهرة',
    addressStreet: 'شارع التحرير',
    addressBuilding: '12',
    addressNote: null,
  });

  /**
   * `address()` as the CHECKOUT sends it — `reuseOpenOrder` on.
   *
   * ⚠️ Every case in `duplicate orders` below uses this and nothing else does.
   * That is the point: the two duplicate protections belong to the student's
   * own checkout, and `create()` keeps its plain "always make a row" meaning
   * for admins, fixtures and every existing spec in this file.
   */
  const checkout = () => ({ ...address(), reuseOpenOrder: true });

  /** The same address with the basket half of the union instead of a course. */
  const cartAddress = () => {
    const { courseId: _courseId, ...rest } = address();
    return rest;
  };

  /**
   * ⚠️ Measured on production, 2026-09-14, and the reason this block exists:
   * **95 of 192 live orders were sitting at `address_only`** — an address given
   * and no payment ever made — across 44 phones with more than one order.
   * Almost every pair was the same books, the same amount, six minutes apart.
   *
   * They were not people ordering twice. The panel resumed an in-progress order
   * from `localStorage`, so a second browser, a private window or cleared site
   * data posted a brand-new row — and half the admin's queue became one
   * person's abandoned first attempt, which is why it stopped being reviewable.
   */
  describe('duplicate orders', () => {
    it('reuses the same student\'s own unpaid order instead of making a second', async () => {
      const first = await service.create(studentId, checkout());
      const second = await service.create(studentId, {
        ...checkout(),
        // The address may legitimately have changed — that is often exactly why
        // they started over — and it must land on the SAME row.
        addressStreet: 'شارع آخر',
      });

      expect(second.id).toBe(first.id);
      expect(second.addressStreet).toBe('شارع آخر');
      /*
       * ⚠️ Counted for THIS student, not for the phone.
       *
       * Every case in this file seeds from the same `address()` fixture, and
       * the database is not truncated between them — a `count` by phone alone
       * picks up every order any other test happened to create. It passed
       * locally and failed in CI, which is the whole reason to scope it.
       */
      expect(
        await prisma.bookOrder.count({ where: { userId: studentId, status: 'address_only' } }),
      ).toBe(1);
    });

    it('reuses a GUEST\'s unpaid order, matched on phone AND name', async () => {
      // A guest has no identity beyond what they typed, so both fields have to
      // agree before a row is rewritten.
      const first = await service.create(null, checkout());
      const again = await service.create(null, { ...checkout(), city: 'الجيزة' });

      expect(again.id).toBe(first.id);
      expect(again.city).toBe('الجيزة');
    });

    it('never merges two people who share one phone number', async () => {
      /*
       * ⚠️ The reason the reuse match is not the phone alone. One number is
       * routinely a PARENT's — two siblings ordering their own year's book on
       * mum's phone are two orders, and merging them ships one book for two
       * paid children.
       */
      const sister = await service.create(null, checkout());
      const brother = await service.create(null, { ...checkout(), fullName: 'سارة محمد' });

      // Two distinct rows is the whole claim — asserted on the ids rather than
      // on a count, for the same reason as above.
      expect(brother.id).not.toBe(sister.id);
      expect(brother.fullName).toBe('سارة محمد');
      expect(sister.fullName).toBe('أحمد محمد');
    });

    it('never rewrites an order that is already paid', async () => {
      // The danger of reusing by phone: silently editing the shipping address
      // of a parcel already on its way. Only `address_only` may be touched.
      const paid = await service.create(studentId, checkout());
      await prisma.bookOrder.update({
        where: { id: paid.id },
        data: { status: 'paid', paidAt: new Date(), addressStreet: 'العنوان المشحون' },
      });

      const next = await service.create(studentId, {
        ...checkout(),
        addressStreet: 'عنوان جديد',
        confirmDuplicate: true,
      });

      expect(next.id).not.toBe(paid.id);
      const untouched = await prisma.bookOrder.findUniqueOrThrow({ where: { id: paid.id } });
      expect(untouched.addressStreet).toBe('العنوان المشحون');
    });

    it('asks before a second FINISHED order for the same books', async () => {
      const first = await service.create(studentId, checkout());
      await prisma.bookOrder.update({
        where: { id: first.id },
        data: { status: 'paid', paidAt: new Date() },
      });

      /*
       * ⚠️ 409, not 400 — the request is valid and the answer is a question.
       * And the check looks at every non-open status rather than «paid»,
       * because this platform verifies no transfer: «مدفوع» is a claim made
       * with a screenshot.
       */
      await expect(service.create(studentId, checkout())).rejects.toThrow(ConflictException);

      const confirmed = await service.create(studentId, {
        ...checkout(),
        confirmDuplicate: true,
      });
      expect(confirmed.id).not.toBe(first.id);
    });

    /**
     * The regression behind the 2026-09-17 duplicates.
     *
     * معاذ and ayasaber each filled in an address, left it for over a week, then
     * came back, paid, and placed a SECOND order two and eight minutes later.
     * The question never fired: it windowed on the old order's `createdAt`, and
     * by then that was nine days old. The date that matters is when the student
     * last did something about the order.
     */
    it('asks about an old order that was PAID recently, not just a recent one', async () => {
      const stale = new Date(Date.now() - 9 * 24 * 60 * 60 * 1000);
      const first = await service.create(studentId, checkout());
      await prisma.bookOrder.update({
        where: { id: first.id },
        // Filled in nine days ago — outside any sane window — and paid a minute
        // ago, which is the fact that makes a second order a duplicate.
        data: { createdAt: stale, status: 'paid', paidAt: new Date() },
      });

      await expect(service.create(studentId, checkout())).rejects.toThrow(ConflictException);
    });

    /**
     * ⚠️ And a parcel still owed is worth asking about on ANY day — the student
     * asking for a second copy has not seen the first one yet, so the age of
     * the order says nothing about whether they meant it.
     */
    it('asks about an in-flight parcel however old the order is', async () => {
      const ancient = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
      const first = await service.create(studentId, checkout());
      await prisma.bookOrder.update({
        where: { id: first.id },
        data: { createdAt: ancient, paidAt: ancient, status: 'shipped', shippedAt: ancient },
      });

      await expect(service.create(studentId, checkout())).rejects.toThrow(ConflictException);
    });

    /**
     * The other side of it: a book the student ordered, paid for and RECEIVED a
     * long time ago is finished business. Asking again would turn a
     * duplicate-guard into a one-per-customer rule.
     */
    it('stays quiet about a delivered order that is long past the window', async () => {
      const ancient = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
      const first = await service.create(studentId, checkout());
      await prisma.bookOrder.update({
        where: { id: first.id },
        data: {
          createdAt: ancient,
          paidAt: ancient,
          status: 'delivered',
          shippedAt: ancient,
          deliveredAt: ancient,
        },
      });

      const again = await service.create(studentId, checkout());
      expect(again.id).not.toBe(first.id);
    });

    it('lets a different basket through without a question', async () => {
      // Ordering a SECOND, different book is not a duplicate of anything.
      const first = await service.create(studentId, checkout());
      await prisma.bookOrder.update({
        where: { id: first.id },
        data: { status: 'paid', paidAt: new Date() },
      });

      const other = await service.create(studentId, {
        ...cartAddress(),
        reuseOpenOrder: true,
        items: [{ bookId: bookA, quantity: 1 }],
      });
      expect(other.id).not.toBe(first.id);
    });
  });

  describe('create', () => {
    it('saves the address as address_only, BEFORE any payment', async () => {
      const order = await service.create(studentId, address());

      expect(order.status).toBe('address_only');
      expect(order.senderPhone).toBeNull();
      expect(order.paidAt).toBeNull();
      // The book's own price, derived server-side — not in the request above.
      expect(order.itemsCents).toBe(25000);
      // ⚠️ Delivery is charged on the course-book path too, which it was not
      // before the shop existed. Deliberate: it is the same parcel to the same
      // address, and one flow quietly shipping for free was the inconsistency,
      // not this. `book-order-panel.tsx` shows the same breakdown.
      expect(order.shippingCents).toBe(SHIPPING_CENTS);
      expect(order.amountCents).toBe(25000 + SHIPPING_CENTS);
      expect(order.bookTitle).toBe('كتاب الفيزياء');
      // Folded into a one-line basket, so everything downstream — the admin
      // editor, the export, the confirmation — has one shape to handle.
      expect(order.items).toEqual([
        {
          bookId: null,
          titleAr: 'كتاب الفيزياء',
          unitPriceCents: 25000,
          quantity: 1,
          /* Both `null` together — this course's book was never mirrored into
             the catalogue, so there is no `books` row to read the stream off.
             The export falls back to the COURSE for exactly this line; see
             `exportXlsx`. */
          forGeneral: null,
          forLanguages: null,
          // Same story as the two flags above, and for the same reason: no
          // catalogue row, so nothing knows this book's year either.
          year: null,
          term: null,
        },
      ]);

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.userId).toBe(studentId);
      expect(row.status).toBe('address_only');
      expect(row.courseId).toBe(bookedCourseId);
    });

    it('404s an unknown course', async () => {
      await expect(
        service.create(studentId, { ...address(), courseId: randomUUID() }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('refuses a course with no book configured', async () => {
      await expect(
        service.create(studentId, { ...address(), courseId: noBookCourseId }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a governorateCode that does not name a real governorate', async () => {
      await expect(
        service.create(studentId, { ...address(), governorateCode: 'ZZ' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    /*
     * ── the cart ────────────────────────────────────────────────────────────
     * The behaviour «واحد سنة أولى، واحد سنة ٢» asks for, and the shipping rule
     * that is the whole reason the fee is a column on the order.
     */
    it('prices a multi-book cart from the catalogue and charges shipping ONCE', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        items: [
          { bookId: bookA, quantity: 2 },
          { bookId: bookB, quantity: 1 },
        ],
      });

      expect(order.itemsCents).toBe(25_000 * 2 + 18_000);
      // The point of the whole feature: three books, one delivery fee.
      expect(order.shippingCents).toBe(SHIPPING_CENTS);
      expect(order.amountCents).toBe(25_000 * 2 + 18_000 + SHIPPING_CENTS);
      expect(order.courseId).toBeNull();
      expect(order.items).toHaveLength(2);
      expect(order.items.find((line) => line.bookId === bookA)?.quantity).toBe(2);
    });

    it('reads every price from the catalogue, never from the request', async () => {
      /* The contract has no price field on a cart line, so the only way to
         attempt this is to smuggle one past the type — which is exactly what a
         forged request would do. The stored line must still be 250 EGP. */
      const order = await service.create(studentId, {
        ...cartAddress(),
        items: [{ bookId: bookA, quantity: 1, unitPriceCents: 1 } as never],
      });

      expect(order.items[0].unitPriceCents).toBe(25_000);
      expect(order.amountCents).toBe(25_000 + SHIPPING_CENTS);
    });

    it('refuses a book that is out of stock rather than quietly reducing it', async () => {
      await expect(
        service.create(studentId, {
          ...cartAddress(),
          items: [{ bookId: soldOutBook, quantity: 1 }],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('refuses a book that has been taken off the shelf', async () => {
      await prisma.book.update({ where: { id: bookB }, data: { isActive: false } });
      try {
        await expect(
          service.create(studentId, { ...cartAddress(), items: [{ bookId: bookB, quantity: 1 }] }),
        ).rejects.toBeInstanceOf(BadRequestException);
      } finally {
        await prisma.book.update({ where: { id: bookB }, data: { isActive: true } });
      }
    });

    it('refuses a bookId that names nothing', async () => {
      await expect(
        service.create(studentId, { ...cartAddress(), items: [{ bookId: randomUUID(), quantity: 1 }] }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('keeps the stored total equal to items + shipping — the CHECK constraint', async () => {
      const order = await service.create(null, {
        ...cartAddress(),
        items: [{ bookId: bookA, quantity: 3 }],
      });

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.amountCents).toBe(row.itemsCents + row.shippingCents - row.discountCents);
    });

    it('allows a second order for the same course (a lost book is a real reason)', async () => {
      await service.create(studentId, address());
      const second = await service.create(studentId, address());
      expect(second.status).toBe('address_only');

      const count = await prisma.bookOrder.count({ where: { userId: studentId, courseId: bookedCourseId } });
      expect(count).toBe(2);
    });

    it('saves a GUEST order (userId: null) — ordering a book needs no account', async () => {
      const order = await service.create(null, address());

      expect(order.status).toBe('address_only');
      expect(order.fullName).toBe('أحمد محمد');

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.userId).toBeNull();
      expect(row.status).toBe('address_only');
    });
  });

  describe('adminCreate', () => {
    const adminAddress = (overrides: Partial<Parameters<typeof service.adminCreate>[1]> = {}) => ({
      courseId: bookedCourseId,
      fullName: 'عميل بالتليفون',
      phone: '01012345678',
      altPhone: '01098765432',
      governorateCode,
      city: 'القاهرة',
      addressStreet: 'شارع التحرير',
      addressBuilding: '12',
      addressNote: null,
      paid: false,
      senderPhone: null,
      screenshotKey: null,
      ...overrides,
    });

    it('creates an address_only order with no userId, when paid: false', async () => {
      const order = await service.adminCreate(adminId, adminAddress());

      expect(order.status).toBe('address_only');
      expect(order.senderPhone).toBeNull();
      expect(order.paidAt).toBeNull();
      // The book's own price, derived server-side, plus the one delivery fee.
      expect(order.amountCents).toBe(25000 + SHIPPING_CENTS);
      expect(order.bookTitle).toBe('كتاب الفيزياء');
      expect(order.fullName).toBe('عميل بالتليفون');

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.userId).toBeNull();
      expect(row.status).toBe('address_only');
      expect(row.screenshotKey).toBeNull();
    });

    it('creates a paid order with paidAt/amountCents set, when paid: true', async () => {
      const order = await service.adminCreate(
        adminId,
        adminAddress({
          paid: true,
          senderPhone: '01011112222',
          screenshotKey: validScreenshotKey(),
        }),
      );

      expect(order.status).toBe('paid');
      expect(order.paidAt).not.toBeNull();
      expect(order.senderPhone).toBe('01011112222');
      expect(order.amountCents).toBe(25000 + SHIPPING_CENTS);

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.userId).toBeNull();
      expect(row.status).toBe('paid');
      expect(row.paidAt).not.toBeNull();
      expect(row.screenshotKey).not.toBeNull();
    });

    it('creates a paid order with no screenshot/senderPhone — an admin recording a payment with nothing to attach', async () => {
      const order = await service.adminCreate(adminId, adminAddress({ paid: true }));

      expect(order.status).toBe('paid');
      expect(order.paidAt).not.toBeNull();
      expect(order.senderPhone).toBeNull();

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.screenshotKey).toBeNull();
    });

    it('ignores senderPhone/screenshotKey when paid: false', async () => {
      const order = await service.adminCreate(
        adminId,
        adminAddress({ paid: false, senderPhone: '01011112222', screenshotKey: validScreenshotKey() }),
      );

      expect(order.status).toBe('address_only');
      expect(order.senderPhone).toBeNull();
      expect(order.paidAt).toBeNull();

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.screenshotKey).toBeNull();
    });

    it('404s an unknown course', async () => {
      await expect(
        service.adminCreate(adminId, adminAddress({ courseId: randomUUID() })),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('refuses a course with no book configured', async () => {
      await expect(
        service.adminCreate(adminId, adminAddress({ courseId: noBookCourseId })),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a governorateCode that does not name a real governorate', async () => {
      await expect(
        service.adminCreate(adminId, adminAddress({ governorateCode: 'ZZ' })),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a screenshotKey not issued by POST /book-orders/screenshot', async () => {
      await expect(
        service.adminCreate(
          adminId,
          adminAddress({ paid: true, screenshotKey: 'payment-proof/not-a-book-order.webp' }),
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('shows up in the admin paid list, indistinguishable in shape from a real paid order', async () => {
      const order = await service.adminCreate(adminId, adminAddress({ paid: true }));

      const paid = await service.adminList({ status: 'paid', page: 1, perPage: 50, q: '' });
      const row = paid.rows.find((r) => r.id === order.id);

      expect(row).toBeDefined();
      expect(row?.userId).toBeNull();
      expect(row?.fullName).toBe('عميل بالتليفون');
      expect(row?.amountCents).toBe(25000 + SHIPPING_CENTS);
      expect(row?.bookTitle).toBe('كتاب الفيزياء');
    });

    it('shows up in the admin address_only list, same as an abandoned public order', async () => {
      const order = await service.adminCreate(adminId, adminAddress({ paid: false }));

      const addressOnly = await service.adminList({ status: 'address_only', page: 1, perPage: 50, q: '' });
      const ids = addressOnly.rows.map((row) => row.id);
      expect(ids).toContain(order.id);
    });

    it('shows up in the Excel export, same shape as a real customer row', async () => {
      await service.adminCreate(adminId, adminAddress({ paid: true, fullName: 'عميل التصدير' }));

      const buffer = await service.exportXlsx({ status: 'paid', from: null, to: null });
      const ExcelJS = await import('exceljs');
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);
      const sheet = workbook.worksheets[0]!;

      const bodyRows: string[][] = [];
      for (let i = 2; i <= sheet.rowCount; i += 1) {
        bodyRows.push((sheet.getRow(i).values as unknown[]).map(String));
      }
      const found = bodyRows.some((row) => row.includes('عميل التصدير'));
      expect(found).toBe(true);
    });

    it('is shippable through the same markShipped path as a real customer order', async () => {
      const order = await service.adminCreate(adminId, adminAddress({ paid: true }));

      const result = await service.markShipped(adminId, order.id);
      expect(result.status).toBe('shipped');

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.status).toBe('shipped');
      expect(row.shippedAt).not.toBeNull();
    });
  });

  /**
   * «أعدل الطلب» — the screen Ayman asked for by name: change the basket, the
   * price, the delivery fee, add a note. The invariant every case here is
   * really testing is that the stored total never gets to disagree with the
   * lines it is made of.
   */
  describe('adminPatch', () => {
    it('replaces the basket and recomputes the total', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        items: [{ bookId: bookA, quantity: 1 }],
      });

      const edited = await service.adminPatch(adminId, order.id, {
        items: [
          { bookId: bookB, titleAr: 'كتاب الترم التاني', unitPriceCents: 18_000, quantity: 2 },
        ],
      });

      expect(edited.items).toHaveLength(1);
      expect(edited.itemsCents).toBe(36_000);
      // Untouched by the edit — the fee is per order, not per line.
      expect(edited.shippingCents).toBe(SHIPPING_CENTS);
      expect(edited.amountCents).toBe(36_000 + SHIPPING_CENTS);
    });

    it('accepts a price the admin typed — «هيدفع كام» is a real negotiation', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        items: [{ bookId: bookA, quantity: 1 }],
      });

      const edited = await service.adminPatch(adminId, order.id, {
        items: [{ bookId: bookA, titleAr: 'كتاب الترم الأول', unitPriceCents: 20_000, quantity: 1 }],
      });

      expect(edited.items[0].unitPriceCents).toBe(20_000);
      expect(edited.amountCents).toBe(20_000 + SHIPPING_CENTS);
    });

    it('adds a line the catalogue does not carry, with no bookId', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        items: [{ bookId: bookA, quantity: 1 }],
      });

      const edited = await service.adminPatch(adminId, order.id, {
        items: [
          { bookId: bookA, titleAr: 'كتاب الترم الأول', unitPriceCents: 25_000, quantity: 1 },
          { bookId: null, titleAr: 'ملزمة مراجعة', unitPriceCents: 5_000, quantity: 1 },
        ],
      });

      expect(edited.items).toHaveLength(2);
      expect(edited.amountCents).toBe(30_000 + SHIPPING_CENTS);
    });

    it('waives the delivery fee when shipping is set to 0', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        items: [{ bookId: bookA, quantity: 1 }],
      });

      const edited = await service.adminPatch(adminId, order.id, { shippingCents: 0 });

      expect(edited.shippingCents).toBe(0);
      expect(edited.amountCents).toBe(25_000);
    });

    it('applies a discount and keeps the stored total consistent', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        items: [{ bookId: bookA, quantity: 1 }],
      });

      const edited = await service.adminPatch(adminId, order.id, { discountCents: 2_000 });

      expect(edited.discountCents).toBe(2_000);
      expect(edited.amountCents).toBe(25_000 + SHIPPING_CENTS - 2_000);

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.amountCents).toBe(row.itemsCents + row.shippingCents - row.discountCents);
    });

    it('clamps a discount larger than the order rather than failing the CHECK', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        items: [{ bookId: bookA, quantity: 1 }],
      });

      const edited = await service.adminPatch(adminId, order.id, { discountCents: 999_999 });

      expect(edited.discountCents).toBe(25_000 + SHIPPING_CENTS);
      expect(edited.amountCents).toBe(0);
    });

    it('stores an admin note without touching the customer’s own note', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        addressNote: 'الدور التالت',
        items: [{ bookId: bookA, quantity: 1 }],
      });

      await service.adminPatch(adminId, order.id, { adminNote: 'كلمته، هيستلم الأسبوع الجاي' });

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.adminNote).toBe('كلمته، هيستلم الأسبوع الجاي');
      expect(row.addressNote).toBe('الدور التالت');
    });

    it('leaves the basket alone when the patch only corrects the address', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        items: [
          { bookId: bookA, quantity: 2 },
          { bookId: bookB, quantity: 1 },
        ],
      });

      const edited = await service.adminPatch(adminId, order.id, { city: 'الجيزة' });

      expect(edited.items).toHaveLength(2);
      expect(edited.amountCents).toBe(order.amountCents);
    });

    /*
     * `book_order_items` has a UNIQUE index on `(order_id, book_id)`, so two
     * lines naming one book cannot be written — the write would be a P2002,
     * i.e. a 500 with a constraint name in it. `AdminBookOrderLinesSchema`
     * rejects the payload before it ever reaches here; this asserts the
     * DATABASE end of that pair still holds, because the schema refinement is
     * one edit away from being removed and the index is what makes it matter.
     */
    it('cannot write two lines for the same book — the unique index holds', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        items: [{ bookId: bookA, quantity: 1 }],
      });

      await expect(
        service.adminPatch(adminId, order.id, {
          items: [
            { bookId: bookA, titleAr: 'كتاب الترم الأول', unitPriceCents: 25_000, quantity: 1 },
            { bookId: bookA, titleAr: 'كتاب الترم الأول', unitPriceCents: 25_000, quantity: 1 },
          ],
        }),
      ).rejects.toThrow();
    });

    /* The same index deliberately does NOT constrain catalogue-less lines —
       Postgres treats NULLs as distinct — because several «كتاب خاص» rows on
       one order are legitimate. */
    it('allows several custom lines with no bookId on one order', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        items: [{ bookId: bookA, quantity: 1 }],
      });

      const edited = await service.adminPatch(adminId, order.id, {
        items: [
          { bookId: null, titleAr: 'ملزمة أولى', unitPriceCents: 5_000, quantity: 1 },
          { bookId: null, titleAr: 'ملزمة تانية', unitPriceCents: 7_000, quantity: 1 },
        ],
      });

      expect(edited.items).toHaveLength(2);
      expect(edited.itemsCents).toBe(12_000);
    });

    it('404s an order that does not exist', async () => {
      await expect(
        service.adminPatch(adminId, randomUUID(), { city: 'الجيزة' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects a governorateCode that does not name a real governorate', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        items: [{ bookId: bookA, quantity: 1 }],
      });

      await expect(
        service.adminPatch(adminId, order.id, { governorateCode: 'ZZ' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('submitPayment', () => {
    it('moves address_only to paid, and stamps paidAt', async () => {
      const order = await service.create(studentId, address());

      const paid = await service.submitPayment(studentId, order.id, {
        senderPhone: '01011112222',
        screenshotKey: validScreenshotKey(),
      });

      expect(paid.status).toBe('paid');
      expect(paid.senderPhone).toBe('01011112222');
      expect(paid.paidAt).not.toBeNull();

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.status).toBe('paid');
      expect(row.screenshotKey).not.toBeNull();
    });

    it('rejects a screenshotKey not issued by POST /book-orders/screenshot', async () => {
      const order = await service.create(studentId, address());

      await expect(
        service.submitPayment(studentId, order.id, {
          senderPhone: '01011112222',
          screenshotKey: 'payment-proof/not-a-book-order.webp',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('404s an order belonging to another student', async () => {
      const order = await service.create(studentId, address());

      await expect(
        service.submitPayment(strangerId, order.id, {
          senderPhone: '01011112222',
          screenshotKey: validScreenshotKey(),
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('refuses paying an order twice', async () => {
      const order = await service.create(studentId, address());
      await service.submitPayment(studentId, order.id, {
        senderPhone: '01011112222',
        screenshotKey: validScreenshotKey(),
      });

      await expect(
        service.submitPayment(studentId, order.id, {
          senderPhone: '01011112222',
          screenshotKey: validScreenshotKey(),
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('pays a GUEST order end to end — the order id is the only credential', async () => {
      const order = await service.create(null, address());

      const paid = await service.submitPayment(null, order.id, {
        senderPhone: '01011112222',
        screenshotKey: validScreenshotKey(),
      });

      expect(paid.status).toBe('paid');
      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.userId).toBeNull();
      expect(row.status).toBe('paid');
    });

    it('404s a signed-in caller trying to pay a GUEST order by guessing its id', async () => {
      const order = await service.create(null, address());

      await expect(
        service.submitPayment(studentId, order.id, {
          senderPhone: '01011112222',
          screenshotKey: validScreenshotKey(),
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    /**
     * ⚠️ The half that protects an ACCOUNT, and the one that is tempting to
     * give away.
     *
     * An order placed from a session carries that student's full name, both
     * phone numbers and their home address, and none of it is reachable by
     * holding the id. The pressure to loosen this comes from the guest link:
     * the moment anything writes `userId` onto a guest's row, the browser that
     * placed the order 404s on its own read, and the quick fix is to let the
     * anonymous branch match on the id alone — which would also open every
     * account-placed order. The link is made at READ time instead precisely so
     * this test can keep passing. See `ownershipWhere`.
     */
    it('404s an account-placed order for an anonymous request holding its id', async () => {
      const order = await service.create(studentId, address());

      await expect(
        service.submitPayment(null, order.id, {
          senderPhone: '01011112222',
          screenshotKey: validScreenshotKey(),
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('getById', () => {
    it('reads back a GUEST order by id alone', async () => {
      const order = await service.create(null, address());
      const found = await service.getById(null, order.id);
      expect(found.id).toBe(order.id);
      expect(found.status).toBe('address_only');
    });

    it('404s a GUEST order id read with a signed-in userId', async () => {
      const order = await service.create(null, address());
      await expect(service.getById(studentId, order.id)).rejects.toBeInstanceOf(NotFoundException);
    });

    /** The read half of the rule `submitPayment` asserts above: the id opens an
     *  UNCLAIMED order and nothing else. */
    it('404s an account-placed order for an anonymous caller who holds its id', async () => {
      const order = await service.create(studentId, address());
      await expect(service.getById(null, order.id)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('reads back a signed-in student\'s own order', async () => {
      const order = await service.create(studentId, address());
      const found = await service.getById(studentId, order.id);
      expect(found.id).toBe(order.id);
    });
  });

  describe('paid vs incomplete separation', () => {
    it('adminList splits address_only from paid via the status filter', async () => {
      const incomplete = await service.create(studentId, address());
      const toPay = await service.create(strangerId, address());
      await service.submitPayment(strangerId, toPay.id, {
        senderPhone: '01011112222',
        screenshotKey: validScreenshotKey(),
      });

      const addressOnly = await service.adminList({ status: 'address_only', page: 1, perPage: 50, q: '' });
      const ids = addressOnly.rows.map((row) => row.id);
      expect(ids).toContain(incomplete.id);
      expect(ids).not.toContain(toPay.id);

      const paid = await service.adminList({ status: 'paid', page: 1, perPage: 50, q: '' });
      const paidIds = paid.rows.map((row) => row.id);
      expect(paidIds).toContain(toPay.id);
      expect(paidIds).not.toContain(incomplete.id);

      // Every field the shipping desk needs is on the row.
      const paidRow = paid.rows.find((row) => row.id === toPay.id);
      expect(paidRow?.fullName).toBe('أحمد محمد');
      expect(paidRow?.hasScreenshot).toBe(true);
      expect(paidRow?.bookTitle).toBe('كتاب الفيزياء');
    });

    it('adminList shows a GUEST order with null account fields, own fullName/phone intact', async () => {
      const guestOrder = await service.create(null, address());

      const addressOnly = await service.adminList({ status: 'address_only', page: 1, perPage: 50, q: '' });
      const row = addressOnly.rows.find((r) => r.id === guestOrder.id);

      expect(row).toBeDefined();
      expect(row?.userId).toBeNull();
      expect(row?.studentName).toBeNull();
      expect(row?.studentEmail).toBeNull();
      expect(row?.studentPhone).toBeNull();
      // The order's OWN submitted fields are unaffected by the missing account.
      expect(row?.fullName).toBe('أحمد محمد');
      expect(row?.phone).toBe('01012345678');
    });
  });

  /**
   * «عشان أعرف أوصل» — the search box over the shipping queue.
   *
   * Same shared-database discipline as every other case in this file: the
   * local Postgres is a real cohort of several thousand rows, so nothing here
   * asserts a result COUNT. Each case searches for a token it invented itself
   * and asserts that its own order is in the result and that a control order —
   * created in the same test, differing only in the field being searched — is
   * not.
   */
  describe('adminList search', () => {
    it('finds an order by part of the shipping name', async () => {
      const wanted = await service.create(studentId, {
        ...address(),
        fullName: 'معتز الغريب قاسم',
      });
      const other = await service.create(strangerId, { ...address(), fullName: 'هاجر سمير' });

      const found = await service.adminList({
        status: 'address_only',
        page: 1,
        perPage: 50,
        q: 'الغريب',
      });
      const ids = found.rows.map((row) => row.id);

      expect(ids).toContain(wanted.id);
      expect(ids).not.toContain(other.id);
    });

    /**
     * The case the whole `phoneSearchDigits` helper exists for. The DTO
     * normalises a submitted number to E.164, so the column holds
     * `+201555000111` — and the admin, reading a number off a WhatsApp
     * message, types it back the way Egyptians write it, with the trunk zero
     * and no country code. A plain `contains` on the typed string finds
     * nothing at all here.
     */
    it('finds an order by a phone typed with the leading zero against a stored +20 number', async () => {
      const wanted = await service.create(studentId, {
        ...address(),
        phone: '+201555000111',
      });

      const byLocal = await service.adminList({
        status: 'address_only',
        page: 1,
        perPage: 50,
        q: '01555000111',
      });
      expect(byLocal.rows.map((row) => row.id)).toContain(wanted.id);

      // …and the tail of the number alone, which is how half of them are read
      // out on the phone.
      const byTail = await service.adminList({
        status: 'address_only',
        page: 1,
        perPage: 50,
        q: '555000111',
      });
      expect(byTail.rows.map((row) => row.id)).toContain(wanted.id);
    });

    /** Arabic-Indic digits — what an Egyptian keyboard actually produces. */
    it('finds an order by a phone typed in Arabic-Indic digits', async () => {
      const wanted = await service.create(studentId, {
        ...address(),
        phone: '01555000222',
      });

      const found = await service.adminList({
        status: 'address_only',
        page: 1,
        perPage: 50,
        q: '٠١٥٥٥٠٠٠٢٢٢',
      });
      expect(found.rows.map((row) => row.id)).toContain(wanted.id);
    });

    /** «حول من» — the second number, and the Vodafone Cash sender's. A parent
     *  transferring for their child is the case both fields exist for. */
    it('finds an order by the ALTERNATE number, not just the first one', async () => {
      const wanted = await service.create(studentId, {
        ...address(),
        altPhone: '01555000333',
      });

      const found = await service.adminList({
        status: 'address_only',
        page: 1,
        perPage: 50,
        q: '01555000333',
      });
      expect(found.rows.map((row) => row.id)).toContain(wanted.id);
    });

    it('finds an order by المكان — the city and the street line', async () => {
      const wanted = await service.create(studentId, {
        ...address(),
        city: 'المطرية-دقهلية',
        addressStreet: 'شارع محمد فريد وتنيس',
      });
      const other = await service.create(strangerId, address());

      const byCity = await service.adminList({
        status: 'address_only',
        page: 1,
        perPage: 50,
        q: 'المطرية-دقهلية',
      });
      expect(byCity.rows.map((row) => row.id)).toContain(wanted.id);
      expect(byCity.rows.map((row) => row.id)).not.toContain(other.id);

      const byStreet = await service.adminList({
        status: 'address_only',
        page: 1,
        perPage: 50,
        q: 'محمد فريد وتنيس',
      });
      expect(byStreet.rows.map((row) => row.id)).toContain(wanted.id);
    });

    /** The tab still filters. A search is a narrowing of the open tab, not a
     *  way out of it — the screen says so, and the «دوّر في الكل» link is what
     *  crosses tabs. */
    it('still obeys the status tab it was searched from', async () => {
      const incomplete = await service.create(studentId, {
        ...address(),
        fullName: 'مطلوب في تبويب تاني',
      });

      const wrongTab = await service.adminList({
        status: 'paid',
        page: 1,
        perPage: 50,
        q: 'مطلوب في تبويب تاني',
      });
      expect(wrongTab.rows.map((row) => row.id)).not.toContain(incomplete.id);

      const rightTab = await service.adminList({
        status: 'address_only',
        page: 1,
        perPage: 50,
        q: 'مطلوب في تبويب تاني',
      });
      expect(rightTab.rows.map((row) => row.id)).toContain(incomplete.id);
    });

    /**
     * Below three digits the phone leg is dropped entirely. One or two digits
     * appear inside nearly every number in the table, so keeping it would make
     * the first two keystrokes of a phone search return the whole queue —
     * the opposite of what the box is for.
     *
     * ⚠️ Placed as a GUEST (`create(null, …)`), and that is load-bearing rather
     * than incidental. `adminSearchWhere` also spans the linked ACCOUNT's name
     * and e-mail, and every fixture account in this file is minted with an
     * address derived from the clock (`book-student-${stamp}@t.test`). A stamp
     * containing «44» — roughly a coin toss per run — made this order match
     * through the user leg, and the test failed announcing that the phone guard
     * was broken when the phone guard had nothing to do with it. Observed on
     * CI 2026-09-04.
     *
     * A guest order has no account to match through, so the only leg that could
     * possibly return this row is the one under test. Nothing else here
     * contains «44»: not the name, the city, the street, the governorate, nor
     * the book's title.
     */
    it('ignores a one- or two-digit query on the phone columns', async () => {
      const order = await service.create(null, {
        ...address(),
        fullName: 'بدون حروف مطابقة',
        city: 'بورسعيد',
        addressStreet: 'شارع بدون رقم',
        addressBuilding: null,
        phone: '01555000444',
      });

      const found = await service.adminList({
        status: 'address_only',
        page: 1,
        perPage: 50,
        q: '44',
      });
      expect(found.rows.map((row) => row.id)).not.toContain(order.id);
    });

    it('finds an order by the title of a book in it', async () => {
      const wanted = await service.create(studentId, {
        ...cartAddress(),
        items: [{ bookId: bookA, quantity: 1 }],
      });

      const found = await service.adminList({
        status: 'address_only',
        page: 1,
        perPage: 50,
        q: 'كتاب الترم الأول',
      });
      expect(found.rows.map((row) => row.id)).toContain(wanted.id);
    });

    /**
     * An empty box is not a filter — a query of nothing but spaces has to come
     * back as the whole tab, not as zero rows. Asserted on `rowCount` (the
     * TOTAL) rather than on the returned page, because the tab is thousands of
     * orders long on this database and the order just created sorts last.
     */
    it('returns the unfiltered tab for an empty or whitespace query', async () => {
      await service.create(studentId, address());

      const unfiltered = await service.adminList({ status: 'address_only', page: 1, perPage: 50, q: '' });
      const blank = await service.adminList({ status: 'address_only', page: 1, perPage: 50, q: '   ' });

      expect(unfiltered.rowCount).toBeGreaterThan(0);
      expect(blank.rowCount).toBe(unfiltered.rowCount);
    });
  });

  describe('adminRevenueSummary', () => {
    /**
     * Same shared-database discipline as `payments/finance.service.spec.ts`:
     * this is a real, already-populated local Postgres, so the assertion is
     * a BEFORE/AFTER delta across one more known payment, never an assumed
     * absolute total.
     */
    it('counts a newly PAID order into both revenueTotalCents and paidCount', async () => {
      const before = await service.adminRevenueSummary();

      const order = await service.create(studentId, address());
      await service.submitPayment(studentId, order.id, {
        senderPhone: '01011112222',
        screenshotKey: validScreenshotKey(),
      });

      const after = await service.adminRevenueSummary();
      expect(after.paidCount).toBe(before.paidCount + 1);
      expect(after.revenueTotalCents).toBe(before.revenueTotalCents + order.amountCents);
    });

    it('never counts an address_only order — no payment happened yet', async () => {
      const before = await service.adminRevenueSummary();
      await service.create(studentId, address());
      const after = await service.adminRevenueSummary();
      expect(after.paidCount).toBe(before.paidCount);
      expect(after.revenueTotalCents).toBe(before.revenueTotalCents);
    });

    /*
     * ── the two surfaces must agree ──────────────────────────────────────
     *
     * `/admin/books`' tile and `/admin/finance`'s «إجمالي إيرادات الكتب» tile
     * carry the IDENTICAL Arabic label and were computed by two different
     * queries: this service counted ('paid','shipped','delivered') with
     * `deletedAt: null`, while `FinanceOverviewService` counted
     * ('paid','shipped') with no `deletedAt` clause at all. So the same label
     * showed two different EGP, off by every delivered order in one direction
     * and every soft-deleted one in the other.
     *
     * Both now read `BOOK_REVENUE_WHERE`. These two cases are what stops them
     * drifting apart again: they assert the DELTA this service reports and the
     * delta the overview reports are the same number, through the two
     * transitions that used to split them.
     */
    it('agrees with the finance overview when an order is marked delivered', async () => {
      const overview = new FinanceOverviewService(prisma);

      const order = await paidOrder();
      await service.markShipped(adminId, order.id);

      const booksBefore = await service.adminRevenueSummary();
      const financeBefore = await overview.overview();

      await service.markDelivered(adminId, order.id);

      const booksAfter = await service.adminRevenueSummary();
      const financeAfter = await overview.overview();

      // Delivering changes nothing about the money on EITHER surface — it is
      // `shipped` one step later, not a different kind of sale. Before the fix
      // the finance side lost the whole order here, so the owner's revenue
      // fell every time he confirmed an arrival.
      expect(booksAfter.revenueTotalCents).toBe(booksBefore.revenueTotalCents);
      expect(financeAfter.bookRevenueCents).toBe(financeBefore.bookRevenueCents);
    });

    /*
     * ── «مجاني» ────────────────────────────────────────────────────────────
     *
     * The one case where revenue and cost of sales MUST disagree, and the
     * reason `book-revenue.ts` carries two predicates instead of one. Getting
     * it backwards — excluding a giveaway from BOTH — would make handing out
     * free books look costless, which is the opposite of true.
     *
     * The book is created here rather than reused from the fixtures because
     * none of those carries a `unitCostCents`, and a cost of «مش معروف» would
     * make the assertion below pass without proving anything.
     */
    it('keeps a FREE order out of revenue while still counting what it cost', async () => {
      const overview = new FinanceOverviewService(prisma);
      const UNIT_COST = 9_000;

      const book = await prisma.book.create({
        data: {
          slug: `book-free-${Date.now()}`,
          titleAr: 'كتاب اتوهب',
          priceCents: 25_000,
          unitCostCents: UNIT_COST,
          isActive: true,
        },
        select: { id: true },
      });

      const revenueBefore = await service.adminRevenueSummary();
      const financeBefore = await overview.overview();

      const order = await service.adminCreate(adminId, {
        courseId: undefined,
        items: [
          { bookId: book.id, titleAr: 'كتاب اتوهب', unitPriceCents: 25_000, quantity: 1 },
        ],
        shippingCents: 6_500,
        discountCents: 0,
        adminNote: null,
        fullName: 'طالب اتوهبله كتاب',
        phone: '01012345678',
        altPhone: '01098765432',
        governorateCode,
        city: 'القاهرة',
        addressStreet: 'شارع التحرير',
        addressBuilding: null,
        addressNote: null,
        paid: true,
        isFree: true,
        senderPhone: null,
        screenshotKey: null,
      });

      // Nothing was collected, and `book_orders_free_collects_nothing` is what
      // guarantees it rather than convention.
      expect(order.amountCents).toBe(0);

      const revenueAfter = await service.adminRevenueSummary();
      const financeAfter = await overview.overview();

      // Revenue does not move — not by zero, but by not counting the order at
      // all. `paidCount` likewise: nobody paid for this one.
      expect(revenueAfter.revenueTotalCents).toBe(revenueBefore.revenueTotalCents);
      expect(revenueAfter.paidCount).toBe(revenueBefore.paidCount);
      expect(financeAfter.bookRevenueCents).toBe(financeBefore.bookRevenueCents);

      // But the copy was still printed. Cost of sales rises by exactly the
      // frozen unit cost, and «مكسب الكتب» falls by the same — «أنا لما أعمله
      // مجاني يبقى أنا دفعت حق التصوير».
      expect(financeAfter.bookCostOfSalesCents).toBe(
        financeBefore.bookCostOfSalesCents + UNIT_COST,
      );
      expect(financeAfter.bookProfitCents).toBe(financeBefore.bookProfitCents - UNIT_COST);
    });

    it('agrees with the finance overview when an order is soft-deleted', async () => {
      const overview = new FinanceOverviewService(prisma);

      const order = await paidOrder();

      const booksBefore = await service.adminRevenueSummary();
      const financeBefore = await overview.overview();

      await service.softDelete(adminId, order.id, 'طلب مكرر');

      const booksAfter = await service.adminRevenueSummary();
      const financeAfter = await overview.overview();

      // Both surfaces drop it, by exactly the same amount. Before the fix the
      // finance side kept it: an order the owner had deleted, with a written
      // reason, went on being counted in «إجمالي الإيرادات» and «صافي الربح»
      // with nothing on screen to trace the money back to.
      expect(booksBefore.revenueTotalCents - booksAfter.revenueTotalCents).toBe(order.amountCents);
      expect(financeBefore.bookRevenueCents - financeAfter.bookRevenueCents).toBe(
        order.amountCents,
      );
    });
  });

  describe('markShipped', () => {
    it('stamps shippedAt and moves status to shipped', async () => {
      const order = await service.create(studentId, address());
      await service.submitPayment(studentId, order.id, {
        senderPhone: '01011112222',
        screenshotKey: validScreenshotKey(),
      });

      const result = await service.markShipped(adminId, order.id);
      expect(result.status).toBe('shipped');

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.status).toBe('shipped');
      expect(row.shippedAt).not.toBeNull();
      expect(row.shippedByUserId).toBe(adminId);
    });

    it('refuses shipping an order that was never paid', async () => {
      const order = await service.create(studentId, address());
      await expect(service.markShipped(adminId, order.id)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('refuses shipping an order twice', async () => {
      const order = await service.create(studentId, address());
      await service.submitPayment(studentId, order.id, {
        senderPhone: '01011112222',
        screenshotKey: validScreenshotKey(),
      });
      await service.markShipped(adminId, order.id);

      await expect(service.markShipped(adminId, order.id)).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  /**
   * ═══════════════════════════════════════════════════════════════════════
   * «راح للمطبعة» — المحطة اللي بين «مدفوعة» و«اتشحنت».
   * ═══════════════════════════════════════════════════════════════════════
   *
   * The flow being protected: «أنزّل PDF، أحدّد على الناس كلهم، أضغط الطباعة.
   * ولما أتأكد إنه هيشحن فعلاً أضغط الشحن.» Two hand-offs, hours apart, that
   * used to collapse into one click.
   */
  describe('markPrinting', () => {
    /*
     * ⚠️ A FRESH PHONE per order, and it is not cosmetic.
     *
     * `create` refuses a second finished order for the same books from the same
     * number inside seven days (`DUPLICATE_RECENT_BOOK_ORDER`) — a real
     * protection, measured against real double-payments. A block like this one,
     * which needs a handful of independent paid orders, is exactly the shape
     * that trips it: every case after the first would 409 on a guard that has
     * nothing to do with what is being tested.
     */
    let phoneSeq = 0;
    const paidOrder = async () => {
      phoneSeq += 1;
      const order = await service.create(studentId, {
        ...address(),
        phone: `0102${String(phoneSeq).padStart(7, '0')}`,
      });
      await service.submitPayment(studentId, order.id, {
        senderPhone: '01011112222',
        screenshotKey: validScreenshotKey(),
      });
      return order;
    };

    /* The chat half of the print notice goes through `OutreachService`, which
       this suite does not build — stubbed to record who was told what. Both
       methods, because the «مرتجع» case below swaps in its own `sendManual`
       stub and later cases still reach `postAdminMessage`. */
    let posted: { userId: string; body: string }[] = [];
    beforeEach(() => {
      posted = [];
      (service as unknown as { outreach: unknown }).outreach = {
        postAdminMessage: async (userId: string, body: string) => {
          posted.push({ userId, body });
        },
        sendManual: async () => ({ conversationId: '', messageId: '' }),
      };
    });

    const printNotices = (orderId: string) =>
      prisma.notification.findMany({
        where: { kind: 'book_order_printing', payload: { path: ['orderId'], equals: orderId } },
      });

    describe('«في الطباعة» — the student is told', () => {
      it('writes one notification and one chat message, and stamps the guard', async () => {
        const order = await paidOrder();
        await service.markPrinting(adminId, order.id);

        const written = await printNotices(order.id);
        expect(written).toHaveLength(1);
        expect(written[0]!.userId).toBe(studentId);

        expect(posted).toHaveLength(1);
        expect(posted[0]!.userId).toBe(studentId);
        expect(posted[0]!.body).toContain('في الطباعة');
        expect(posted[0]!.body).toContain('«طلبات الكتب»');

        const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
        expect(row.printNoticeSentAt).not.toBeNull();
      });

      /* The status check already refuses a second click; this is the path that
         gets PAST it — an order rejected and restored to `paid`, then printed
         again. The guard column is what keeps it to one notice. */
      it('never tells the same order twice, even back through paid', async () => {
        const order = await paidOrder();
        await service.markPrinting(adminId, order.id);
        await prisma.bookOrder.update({
          where: { id: order.id },
          data: { status: 'paid', printedAt: null, printedByUserId: null },
        });

        await service.markPrinting(adminId, order.id);

        expect(await printNotices(order.id)).toHaveLength(1);
        expect(posted).toHaveLength(1);
        const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
        expect(row.status).toBe('printing');
      });

      it('reaches a guest order through the phone it carries', async () => {
        /* Its own account and number: the shared `linkedPhone` already carries
           orders from other blocks, and the duplicate guard would 409 this. */
        const stamp = Date.now();
        const phone = `+2012${String(stamp).slice(-8)}`;
        const owner = await prisma.user.create({
          data: {
            id: `book-print-guest-${stamp}`,
            name: 'طالب الطباعة',
            email: `book-print-guest-${stamp}@t.test`,
            phoneNumber: phone,
          },
        });
        const order = await service.create(null, { ...address(), phone });
        await service.submitPayment(null, order.id, {
          senderPhone: '01011112222',
          screenshotKey: validScreenshotKey(),
        });
        await service.markPrinting(adminId, order.id);

        const written = await printNotices(order.id);
        expect(written.map((row) => row.userId)).toEqual([owner.id]);
        expect(posted.map((entry) => entry.userId)).toEqual([owner.id]);

        // Notifications cascade with the user; the guest order is book-scoped
        // and goes with `afterAll`'s cart cleanup.
        await prisma.user.delete({ where: { id: owner.id } });
      });

      it('tells a whole bulk run, once each', async () => {
        const first = await paidOrder();
        const second = await paidOrder();
        await service.markPrintingMany(adminId, [first.id, second.id, first.id]);

        expect(await printNotices(first.id)).toHaveLength(1);
        expect(await printNotices(second.id)).toHaveLength(1);
        expect(posted).toHaveLength(2);
      });

      /* A teacher stack by default: the button does what it always did. */
      it('tells nobody with bookPrintNotice off, and leaves the guard unset', async () => {
        printNoticeOn = false;
        try {
          const order = await paidOrder();
          const result = await service.markPrinting(adminId, order.id);
          expect(result.status).toBe('printing');

          expect(await printNotices(order.id)).toHaveLength(0);
          expect(posted).toHaveLength(0);
          const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
          expect(row.printNoticeSentAt).toBeNull();
        } finally {
          printNoticeOn = true;
        }
      });

      /* The print run really happened; a chat outage must not undo it or turn
         the click into an error. */
      it('keeps the order at the printer when the chat message fails', async () => {
        (service as unknown as { outreach: unknown }).outreach = {
          postAdminMessage: async () => {
            throw new Error('thread unavailable');
          },
        };
        const order = await paidOrder();
        const result = await service.markPrinting(adminId, order.id);
        expect(result.status).toBe('printing');
        expect(await printNotices(order.id)).toHaveLength(1);
      });
    });

    it('stamps printedAt, records who sent it, and moves status to printing', async () => {
      const order = await paidOrder();

      const result = await service.markPrinting(adminId, order.id);
      expect(result.status).toBe('printing');

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.status).toBe('printing');
      expect(row.printedAt).not.toBeNull();
      expect(row.printedByUserId).toBe(adminId);
      /* ⚠️ NOT shipped. The parcel has not left; only the paper has. Setting
         `shippedAt` here would put the two hand-offs back into one fact, which
         is the whole thing this state exists to separate. */
      expect(row.shippedAt).toBeNull();
    });

    it('refuses an order that was never paid', async () => {
      const order = await service.create(studentId, address());
      await expect(service.markPrinting(adminId, order.id)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('refuses the same order twice', async () => {
      const order = await paidOrder();
      await service.markPrinting(adminId, order.id);
      await expect(service.markPrinting(adminId, order.id)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    /* Sending a parcel that has already left back to the printer is not a
       correction, it is two different facts about one row. */
    it('refuses an order that has already shipped', async () => {
      const order = await paidOrder();
      await service.markShipped(adminId, order.id);
      await expect(service.markPrinting(adminId, order.id)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('ships from printing, and keeps the print stamp', async () => {
      const order = await paidOrder();
      await service.markPrinting(adminId, order.id);

      const shipped = await service.markShipped(adminId, order.id);
      expect(shipped.status).toBe('shipped');

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.status).toBe('shipped');
      /* «راح للمطبعة إمتى» has to survive the next transition — it is the
         question asked on the day a run comes back short. */
      expect(row.printedAt).not.toBeNull();
    });

    /**
     * ⚠️ `paid` still ships DIRECTLY. The printer is a step the work takes, not
     * a gate the state machine imposes: a single reprint handed over the
     * counter never sees a run, and forcing a fake «راح للمطبعة» to unlock
     * «اتشحن» would put a lie in the audit trail to satisfy a sequence.
     */
    it('does not make the printer a required stop', async () => {
      const order = await paidOrder();

      const shipped = await service.markShipped(adminId, order.id);
      expect(shipped.status).toBe('shipped');

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      /* And it does not INVENT one — `null` here reads correctly as «ما راحش
         للمطبعة», the same way a delivered order with no `shippedAt` reads as
         «اتسلّم باليد». */
      expect(row.printedAt).toBeNull();
    });

    it('delivers straight from printing — he hands some of these over himself', async () => {
      const order = await paidOrder();
      await service.markPrinting(adminId, order.id);

      const delivered = await service.markDelivered(adminId, order.id);
      expect(delivered.status).toBe('delivered');
    });

    describe('in bulk', () => {
      it('sends a whole run and reports each row', async () => {
        const first = await paidOrder();
        const second = await paidOrder();

        const result = await service.markPrintingMany(adminId, [first.id, second.id]);
        expect(result.succeeded).toBe(2);
        expect(result.skipped).toBe(0);
        expect(result.rows.every((row) => row.outcome === 'printing')).toBe(true);
      });

      /* Re-selecting a row is a mistake, not a fault — «بتلخبط أنا شحنت ولا
         لأ» is the actual failure being designed against, so the batch NAMES
         what it skipped instead of failing wholesale. */
      it('skips a row that already went, and says which one', async () => {
        const already = await paidOrder();
        const fresh = await paidOrder();
        await service.markPrinting(adminId, already.id);

        const result = await service.markPrintingMany(adminId, [already.id, fresh.id]);
        expect(result.succeeded).toBe(1);
        expect(result.skipped).toBe(1);
        const skipped = result.rows.find((row) => row.outcome === 'skipped');
        expect(skipped?.id).toBe(already.id);
        expect(skipped?.fullName).not.toBe('');
      });

      it('«مرتجع»: only a shipped parcel comes back, and it can go out again', async () => {
        /* The thread message goes through `OutreachService`, which this suite
           does not build — stubbed to record what was said. */
        const said: string[] = [];
        (service as unknown as { outreach: unknown }).outreach = {
          sendManual: async (_tx: unknown, input: { body: string }) => {
            said.push(input.body);
            return { conversationId: '', messageId: '' };
          },
        };
        const order = await paidOrder();
        await expect(service.markReturned(adminId, order.id, null)).rejects.toBeInstanceOf(BadRequestException);

        await service.markShipped(adminId, order.id);
        const returned = await service.markReturned(adminId, order.id, 'الرقم مقفول');
        expect(returned.status).toBe('returned');
        const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
        expect(row).toMatchObject({ returnReason: 'الرقم مقفول', returnedByUserId: adminId, courierSentAt: null });
        expect(said[0]).toContain('الرقم مقفول');

        // Out again — and the return stamp stays, like every stamp before it.
        expect((await service.markShipped(adminId, order.id)).status).toBe('shipped');
        const after = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
        expect(after.returnedAt).not.toBeNull();
      });

      /* ⚠️ No bulk-SHIP case here, deliberately. `markShippedMany` posts the
         student's notice through `OutreachService`, which this suite does not
         build — see the service construction at the top. That a `printing` row
         is shippable is asserted one level up, on `markShipped`, where the
         transition actually lives; asserting it again through a dependency the
         suite stubs to `undefined` would test the stub. */
    });
  });

  /**
   * ═══════════════════════════════════════════════════════════════════════
   * الشحن على حسب المحافظة — «قاهرة وجيزة ٨٠، وجه بحري ١٠٠، صعيد ١٥٠».
   * ═══════════════════════════════════════════════════════════════════════
   *
   * `book-shipping.spec.ts` pins the table itself. This pins the thing that
   * actually costs money: that `create` reads the fee off THIS order's address
   * and freezes it onto the row, rather than off a flat setting or off the
   * request.
   */
  describe('shipping is priced from the address', () => {
    /** أسوان — the far zone, two zones away from the fixture's القاهرة. */
    const FAR_GOVERNORATE = '28';

    /** Same reason as `markPrinting`'s: the duplicate guard would 409 every
     *  case after the first, on a rule none of these are about. */
    let phoneSeq = 0;
    const freshPhone = () => {
      phoneSeq += 1;
      return `0103${String(phoneSeq).padStart(7, '0')}`;
    };

    it('charges the far-zone fee for a far-zone address', async () => {
      const order = await service.create(studentId, {
        ...address(),
        phone: freshPhone(),
        governorateCode: FAR_GOVERNORATE,
      });

      expect(order.shippingCents).toBe(SHIPPING_RATES.far);
      expect(order.amountCents).toBe(25_000 + SHIPPING_RATES.far);
    });

    it('charges the near-zone fee for القاهرة, on the same books', async () => {
      const order = await service.create(studentId, { ...address(), phone: freshPhone() });
      expect(order.shippingCents).toBe(SHIPPING_RATES.cairo_giza);
    });

    /**
     * «لو حد طلب أكتر من كتاب هيبقى نفس الشحن، متزودش شحن.»
     *
     * The rule most likely to be broken by making the fee depend on the
     * address: what changed is WHICH number is added, never how many times.
     */
    it('still charges delivery once, however many books are in the basket', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        phone: freshPhone(),
        governorateCode: FAR_GOVERNORATE,
        items: [
          { bookId: bookA, quantity: 2 },
          { bookId: bookB, quantity: 1 },
        ],
      });

      expect(order.shippingCents).toBe(SHIPPING_RATES.far);
    });

    /**
     * ⚠️ Correcting the governorate RE-QUOTES the delivery.
     *
     * An order moved from القاهرة to أسوان and left at ٨٠ ج is an address edit
     * that quietly eats the difference on exactly the parcels that cost most.
     */
    it('re-quotes when an admin corrects the governorate', async () => {
      const order = await service.create(studentId, { ...address(), phone: freshPhone() });
      expect(order.shippingCents).toBe(SHIPPING_RATES.cairo_giza);

      const edited = await service.adminPatch(adminId, order.id, {
        governorateCode: FAR_GOVERNORATE,
      });
      expect(edited.shippingCents).toBe(SHIPPING_RATES.far);
    });

    /* A number the admin typed is a negotiation, and a lookup must never
       overwrite a decision. */
    it('never overwrites a fee the admin typed', async () => {
      const order = await service.create(studentId, { ...address(), phone: freshPhone() });

      const edited = await service.adminPatch(adminId, order.id, {
        governorateCode: FAR_GOVERNORATE,
        shippingCents: 0,
      });
      expect(edited.shippingCents).toBe(0);
    });
  });

  /**
   * ═══════════════════════════════════════════════════════════════════════
   * الأرقام فوق الشاشة — «كام نسخة، كام كتاب، كام طالب، كام عربي، كام لغات».
   * ═══════════════════════════════════════════════════════════════════════
   *
   * Scoped with `q` to a name nothing else in the shared dev database carries.
   * The alternative is asserting against the whole table, which on a database
   * other suites are writing to is a number that is right once.
   */
  describe('adminOverview', () => {
    const TAG = `نظرة-${Date.now()}`;
    let phoneSeq = 0;
    const freshPhone = () => {
      phoneSeq += 1;
      return `0104${String(phoneSeq).padStart(7, '0')}`;
    };

    it('counts orders, PEOPLE, books and copies — and the four are different numbers', async () => {
      const shared = freshPhone();
      /* Two orders from ONE number, plus one from another: three orders, two
         people. Counting rows would say three students; counting `userId`
         would say one, because most of this table is guests. */
      await service.create(studentId, {
        ...cartAddress(),
        fullName: TAG,
        phone: shared,
        items: [{ bookId: bookA, quantity: 2 }],
      });
      await service.create(studentId, {
        ...cartAddress(),
        fullName: TAG,
        phone: shared,
        items: [{ bookId: bookB, quantity: 1 }],
      });
      await service.create(studentId, {
        ...cartAddress(),
        fullName: TAG,
        phone: freshPhone(),
        items: [
          { bookId: bookA, quantity: 1 },
          { bookId: bookB, quantity: 1 },
        ],
      });

      const overview = await service.adminOverview({
        q: TAG,
        page: 1,
        perPage: 50,
        sort: 'oldest',
      } as never);

      expect(overview.orders).toBe(3);
      /* «كام طالب» — two, on three orders. This is the assertion that fails if
         anybody ever "simplifies" it to a row count. */
      expect(overview.students).toBe(2);
      /* Four LINES across three orders… */
      expect(overview.books).toBe(4);
      /* …and five COPIES, because one line asked for two. «كام كتاب» is what to
         print; «كام نسخة» is what to pack, and they differ the moment anybody
         orders two. */
      expect(overview.copies).toBe(5);
    });

    it('counts a book that serves BOTH streams in both — they are two questions, not a split', async () => {
      await service.create(studentId, {
        ...cartAddress(),
        fullName: `${TAG}-ستريم`,
        phone: freshPhone(),
        items: [{ bookId: bookA, quantity: 1 }],
      });

      const overview = await service.adminOverview({
        q: `${TAG}-ستريم`,
        page: 1,
        perPage: 50,
        sort: 'oldest',
      } as never);

      /* `bookA` is the fixture catalogue book, which serves both — so it is one
         copy that answers «كام عربي؟» and «كام لغات؟» with 1 each. Dropping it
         from both to make the two sum to `copies` is the only arrangement that
         is wrong twice. */
      expect(overview.copies).toBe(1);
      expect(overview.streams.general).toBe(1);
      expect(overview.streams.languages).toBe(1);
    });

    it('describes the TAB and not the page', async () => {
      /* `perPage` is ignored — the header answers a question about the filtered
         set, and counting the rendered page is the bug «حدّد اللي في المدى»
         already shipped once (fifty ticked on a tab of fifty-two). */
      const wide = await service.adminOverview({
        q: TAG,
        page: 1,
        perPage: 50,
        sort: 'oldest',
      } as never);
      const narrow = await service.adminOverview({
        q: TAG,
        page: 1,
        perPage: 10,
        sort: 'oldest',
      } as never);

      expect(narrow.orders).toBe(wide.orders);
      expect(narrow.copies).toBe(wide.copies);
    });
  });

  describe('exportXlsx', () => {
    it('produces a workbook containing exactly the rows for the requested status', async () => {
      const paidOrder = await service.create(studentId, address());
      await service.submitPayment(studentId, paidOrder.id, {
        senderPhone: '01011112222',
        screenshotKey: validScreenshotKey(),
      });
      await service.create(strangerId, address()); // stays address_only

      const buffer = await service.exportXlsx({ status: 'paid', from: null, to: null });
      expect(buffer.length).toBeGreaterThan(0);

      const ExcelJS = await import('exceljs');
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);
      const sheet = workbook.worksheets[0]!;

      // Header row + exactly the paid rows for this test's own students —
      // other tests/processes may have left other paid rows in the shared
      // dev database, so this asserts a floor, not an exact count.
      expect(sheet.rowCount).toBeGreaterThanOrEqual(2);

      /* The header is no longer row 1: a summary block sits above it —
         «عدد العربي كام واللغات كام» is what he checks BEFORE printing. Found
         by content rather than by index so adding a summary line does not
         break this test again. */
      const headerIndex = (() => {
        for (let i = 1; i <= sheet.rowCount; i += 1) {
          const values = (sheet.getRow(i).values as unknown[]).map(String);
          if (values.includes('اسم الكتاب')) return i;
        }
        return -1;
      })();
      expect(headerIndex).toBeGreaterThan(1);

      const header = (sheet.getRow(headerIndex).values as unknown[]).map(String);
      /* «عربي», not «عام» — the header disagreed with the values printed under
         it (`copy.stream.general`) from the day the column was written. */
      expect(header).toContain('عربي / لغات');
      expect(header).toContain('الموبايل');
      expect(header).toContain('#');

      /* ⚠️ NO MONEY. This file goes to a print shop and a courier, and neither
         is owed what a student paid — «وأنا بصدّر متحطش السعر». */
      for (const priced of ['سعر النسخة (جنيه)', 'الشحن (جنيه)', 'إجمالي الطلب (جنيه)']) {
        expect(header).not.toContain(priced);
      }

      /* The summary above it states both numbers, because they differ the
         moment anybody orders two of a title: one is what to print, the other
         is what to pack. */
      const summary = (sheet.getRow(1).values as unknown[]).map(String).join(' ');
      expect(summary).toContain('ملخص');

      const bodyRows: string[][] = [];
      for (let i = headerIndex + 1; i <= sheet.rowCount; i += 1) {
        bodyRows.push((sheet.getRow(i).values as unknown[]).map(String));
      }
      const fullNames = bodyRows.map((row) => row.find((cell) => cell === 'أحمد محمد')).filter(Boolean);
      expect(fullNames.length).toBeGreaterThan(0);
    });
  });

  /**
   * «جالب إن واحد ناقص» — the file and the screen disagreeing about how many
   * orders there are.
   *
   * Two causes, and both are here: the export ignored the filters the admin
   * could SEE were on (so the file was a different, larger set than the list),
   * and an order carrying no lines fell out of the loop that builds the rows
   * without leaving a trace. Each case below scopes itself with `q` — the
   * shared dev database holds thousands of real paid orders, and an assertion
   * on a total across all of them is an assertion on other people's data.
   */
  describe('packingList', () => {
    /* «كتب العنوان وفضل ٢٠ يوم مدفعش، ويوم ما يدفع يتحط التاريخ» — the paper
       carries the day it was PAID, and «من يوم كام لـ يوم كام» picks it by
       that day too. */
    it('dates every line by payment, not by the day the address was saved', async () => {
      const stamp = `دفع-${Date.now()}`;
      const order = await paidOrder(studentId, {
        courseId: undefined,
        items: [{ bookId: bookA, quantity: 1 }],
        fullName: stamp,
      });
      const paidAt = new Date('2026-10-05T12:00:00.000Z');
      await prisma.bookOrder.update({
        where: { id: order.id },
        data: { createdAt: new Date('2026-09-15T12:00:00.000Z'), paidAt },
      });

      const list = await service.packingList({ status: 'paid', from: null, to: null, q: stamp });
      const [line] = list.groups.flatMap((group) => group.lines);
      expect(line?.orderDate).toBe('2026-10-05');
      expect(list.labels[0]?.orderDate).toBe('2026-10-05');

      const sameDay = await service.packingList({ status: 'paid', from: '2026-10-05', to: '2026-10-05', q: stamp });
      expect(sameDay.orders).toBe(1);
      const dayStarted = await service.packingList({ status: 'paid', from: '2026-09-15', to: '2026-09-15', q: stamp });
      expect(dayStarted.orders).toBe(0);
    }, 20_000);

    it('applies the screen’s stream filter, so the file is the list', async () => {
      const stamp = `تصدير-${Date.now()}`;
      await paidOrder(studentId, {
        courseId: undefined,
        items: [{ bookId: languagesBook, quantity: 1 }],
        fullName: `${stamp} لغات`,
      });
      await paidOrder(strangerId, {
        courseId: undefined,
        /* «عربي» ONLY — `bookA` defaults to «الاتنين», which matches the
           languages filter by design and would make this assertion pass on a
           broken filter. */
        items: [{ bookId: generalBook, quantity: 1 }],
        fullName: `${stamp} عربي`,
      });

      const all = await service.packingList({ status: 'paid', from: null, to: null, q: stamp });
      expect(all.orders).toBe(2);

      const languagesOnly = await service.packingList({
        status: 'paid',
        from: null,
        to: null,
        q: stamp,
        stream: 'languages',
      });
      expect(languagesOnly.orders).toBe(1);
      expect(languagesOnly.groups.flatMap((group) => group.lines).map((line) => line.fullName)).toEqual([
        `${stamp} لغات`,
      ]);
      /* The shared dev database is a real cohort — thousands of orders — and
         `q` spans a `contains` across the address columns and the joined
         account. Two of those scans plus two orders does not fit in the 5s
         default on this machine. */
    }, 20_000);

    it('counts ORDERS separately from books, so the two numbers can be compared', async () => {
      const stamp = `عداد-${Date.now()}`;
      await paidOrder(studentId, {
        courseId: undefined,
        items: [
          { bookId: bookA, quantity: 2 },
          { bookId: languagesBook, quantity: 1 },
        ],
        fullName: stamp,
      });

      const list = await service.packingList({ status: 'paid', from: null, to: null, q: stamp });
      // ONE order on the screen, TWO rows in the file, THREE books to pack —
      // the three numbers the admin was previously left to reconcile by hand.
      expect(list.orders).toBe(1);
      expect(list.books).toBe(2);
      expect(list.copies).toBe(3);
    }, 20_000);

    it('holds exactly the orders the LIST says the tab holds', async () => {
      /*
       * The invariant the whole complaint reduces to: «الناس دي دفعت». Every
       * order the screen counts is an order the file carries, and the ids are
       * the same ids — not a count that happens to agree, which is what «(50)»
       * beside a badge reading «52» looked like from the outside.
       */
      const stamp = `مطابقة-${Date.now()}`;
      await paidOrder(studentId, {
        courseId: undefined,
        items: [{ bookId: bookA, quantity: 1 }],
        fullName: `${stamp} واحد`,
      });
      await paidOrder(strangerId, {
        courseId: undefined,
        items: [
          { bookId: bookA, quantity: 1 },
          { bookId: languagesBook, quantity: 3 },
        ],
        fullName: `${stamp} اتنين`,
      });
      // Never paid — on its own tab, and on neither of these two numbers.
      await service.create(linkedStudentId, {
        ...cartAddress(),
        items: [{ bookId: bookA, quantity: 1 }],
        fullName: `${stamp} تلاتة`,
      });

      const list = await service.adminList({ status: 'paid', page: 1, perPage: 50, q: stamp });
      const sheet = await service.packingList({ status: 'paid', from: null, to: null, q: stamp });

      expect(sheet.orders).toBe(list.rowCount);
      expect([...sheet.orderIds].sort()).toEqual(list.rows.map((row) => row.id).sort());
      // …and the file still carries a LINE per book, which is the difference
      // the summary block now names instead of leaving to be discovered.
      expect(sheet.books).toBe(3);
      expect(sheet.copies).toBe(5);
    }, 20_000);

    it('builds ONE card per order, whatever the order holds', async () => {
      /*
       * A label goes on a BOX. The sheet above deliberately prints a row per
       * book — a desk sorting by title needs that — and the cards must not,
       * because three labels for a three-book order is two labels for two
       * boxes that do not exist.
       */
      const stamp = `كروت-${Date.now()}`;
      await paidOrder(studentId, {
        courseId: undefined,
        items: [{ bookId: bookA, quantity: 1 }],
        fullName: `${stamp} واحد`,
      });
      await paidOrder(strangerId, {
        courseId: undefined,
        items: [
          { bookId: bookA, quantity: 1 },
          { bookId: languagesBook, quantity: 3 },
        ],
        fullName: `${stamp} اتنين`,
      });

      const sheet = await service.packingList({ status: 'paid', from: null, to: null, q: stamp });

      // Two orders, three LINES on the sheet, two CARDS.
      expect(sheet.orders).toBe(2);
      expect(sheet.books).toBe(3);
      expect(sheet.labels).toHaveLength(2);
      // The cards and the sheet describe the same parcels, in the same order —
      // «طرد ٢ من ٥٣» on a card has to mean the same box as row 2 upstairs.
      expect(sheet.labels.map((label) => label.orderId)).toEqual(sheet.orderIds);
      expect(sheet.labels.map((label) => label.seq)).toEqual([1, 2]);

      const multi = sheet.labels.find((label) => label.fullName === `${stamp} اتنين`);
      // The COUNT on the card is copies in that one box, not books and not the
      // run's total — it is what the courier counts against what they are
      // handed. 1 + 3.
      expect(multi?.copies).toBe(4);
      expect(multi?.items).toHaveLength(2);
      expect(multi?.ref).toMatch(/^BK-[0-9A-F]{6}$/);
      /* The card prints the EDITION, not the titles, and a parcel that really
         holds two of them says two — picking either would be wrong on the box
         that most needs to be right.

         `bookA` sets neither flag, so it carries the schema's `@default(true)`
         on both and reads «عربي ولغات»; `languagesBook` sets them explicitly
         and reads «لغات». Deduplicated, and ordered عربي → لغات → both, so two
         cards never disagree about which comes first. */
      expect(multi?.streams).toEqual(['لغات', 'عربي ولغات']);
      /* …and each BOOK carries its own edition, because the card now prints a
         chip per book — «أولى عربي» and «تانية لغات» in one box are two
         different things to pick off two different piles. */
      expect(multi?.items.map((item) => item.stream).sort()).toEqual(['عربي ولغات', 'لغات'].sort());
      for (const item of multi?.items ?? []) expect(item).toHaveProperty('year');
    }, 20_000);

    it('still gives a card to an order whose lines were all removed', async () => {
      const stamp = `كرت-بدون-سطور-${Date.now()}`;
      const order = await paidOrder(studentId, {
        courseId: undefined,
        items: [{ bookId: bookA, quantity: 1 }],
        fullName: stamp,
      });
      await prisma.bookOrderItem.deleteMany({ where: { orderId: order.id } });

      const sheet = await service.packingList({ status: 'paid', from: null, to: null, q: stamp });

      // A real address with somebody waiting behind it. A box with no label is
      // worse than a box with an odd one.
      expect(sheet.labels).toHaveLength(1);
      expect(sheet.labels[0]?.copies).toBe(1);
    }, 20_000);

    it('still prints an order whose lines were all removed', async () => {
      const stamp = `بدون-سطور-${Date.now()}`;
      const order = await paidOrder(studentId, {
        courseId: undefined,
        items: [{ bookId: bookA, quantity: 1 }],
        fullName: stamp,
      });
      await prisma.bookOrderItem.deleteMany({ where: { orderId: order.id } });

      const list = await service.packingList({ status: 'paid', from: null, to: null, q: stamp });
      expect(list.orders).toBe(1);
      // The address is real and somebody is waiting for it: it gets a row,
      // named so the desk can see what to fix, never a silent disappearance.
      expect(list.groups.flatMap((group) => group.lines).map((line) => line.fullName)).toEqual([stamp]);
    }, 20_000);
  });
  /*
   * ═════════════════════════════════════════════════════════════════════════
   * دورة حياة الطلب — «وصل»، «اترفض»، «اتشال»، «رجع».
   *
   * Every one of these transitions is a fact somebody acts on: a student
   * waiting for a book, an admin deciding an order will not happen, a row
   * disappearing from the shipping queue. So each case here asserts the STORED
   * row and, where a student is owed one, the notification — never just the
   * value the method handed back, which is the part that cannot be wrong.
   * ═════════════════════════════════════════════════════════════════════════
   */


  /**
   * The export's own «عربي / لغات» column, by position.
   *
   * ExcelJS hands back a 1-indexed row (slot 0 is always empty), and the sheet
   * is declared seq, bookTitle, quantity, courseTitle, year, term, stream — so
   * the stream is slot 7. Asserted by CELL and not with `includes`, because
   * «عربي ولغات» contains «لغات» and a substring match would pass on the wrong
   * answer.
   */
  const STREAM_COLUMN = 7;

  /** Every body row of one export, as raw cell values. */
  const exportRows = async (
    status: ExportBookOrdersQuery['status'],
  ): Promise<unknown[][]> => {
    const buffer = await service.exportXlsx({ status, from: null, to: null });
    const ExcelJS = await import('exceljs');
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.worksheets[0]!;

    const rows: unknown[][] = [];
    for (let i = 2; i <= sheet.rowCount; i += 1) rows.push(sheet.getRow(i).values as unknown[]);
    return rows;
  };

  /** An order sitting at `paid` — the state most of the transitions below
   *  start from, and the one the shipping queue is made of. */
  const paidOrder = async (
    userId: string | null = studentId,
    overrides: Partial<Parameters<typeof service.create>[1]> = {},
  ) => {
    const order = await service.create(userId, { ...address(), ...overrides });
    await service.submitPayment(userId, order.id, {
      senderPhone: '01011112222',
      screenshotKey: validScreenshotKey(),
    });
    return order;
  };

  /** Notifications are matched on the ORDER ID inside the payload, never on
   *  «the newest row»: this database is a real cohort and other suites write
   *  notifications of their own while this one runs. */
  /*
   * ⚠️ `userId` is in the filter for SPEED, and leaving it out is what made
   * five tests in this file time out rather than fail.
   *
   * `notifications` is indexed on `(user_id, created_at)` and
   * `(user_id, read_at)` — nothing on `kind`, and nothing on the JSON payload.
   * So a lookup by kind + `payload->>'orderId'` is a sequential scan of the
   * whole table. On the dev database that is 14.1M rows across 4.6 GB, timed
   * at 13.8 s against Jest's 5 s ceiling. On CI's empty database it is
   * instant, which is why this only ever failed on a real machine.
   *
   * Scoping to this spec's own accounts costs nothing in meaning: a book-order
   * notification is always written against the order's owner, and these are
   * the only owners this file creates. The guest case still asserts zero —
   * correctly, because a wrongly-written row would have to name one of them.
   */
  const notificationsFor = (
    kind: 'book_order_shipped' | 'book_order_delivered' | 'book_order_rejected',
    orderId: string,
  ) =>
    prisma.notification.findMany({
      where: {
        kind,
        userId: { in: [studentId, strangerId, linkedStudentId] },
        payload: { path: ['orderId'], equals: orderId },
      },
    });

  describe('markShipped notifies the student', () => {
    /**
     * ⚠️ REVERSED on 2026-09-04. `markShipped` used to say, in its own
     * docblock and in the model comment beside `shippedAt`, that the silence
     * was deliberate. The product owner changed the decision: the student is
     * told when the parcel leaves and again when it arrives.
     */
    it('writes a book_order_shipped notification for the student who owns the order', async () => {
      const order = await paidOrder();
      await service.markShipped(adminId, order.id);

      const written = await notificationsFor('book_order_shipped', order.id);
      expect(written).toHaveLength(1);
      expect(written[0]!.userId).toBe(studentId);
    });

    /** Most rows in this table are guests — there is no account to write a
     *  notification row against, and that is what guest checkout means, not a
     *  case to work around. */
    it('stays silent on a guest order — there is no account to tell', async () => {
      const order = await paidOrder(null);
      await service.markShipped(adminId, order.id);

      expect(await notificationsFor('book_order_shipped', order.id)).toHaveLength(0);
      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.status).toBe('shipped');
    });
  });

  describe('markDelivered', () => {
    it('moves a shipped order to delivered and records who said so', async () => {
      const order = await paidOrder();
      await service.markShipped(adminId, order.id);

      const result = await service.markDelivered(adminId, order.id);
      expect(result.status).toBe('delivered');

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.status).toBe('delivered');
      expect(row.deliveredAt).not.toBeNull();
      expect(row.deliveredByUserId).toBe(adminId);
    });

    /** «بسلّم كتب بإيدي» — a book handed over at the centre was never given to
     *  a courier, and forcing «اتشحن» first would put a shipment that did not
     *  happen in the audit trail. */
    it('accepts a PAID order that was never shipped, and does not invent a shippedAt', async () => {
      const order = await paidOrder();

      const result = await service.markDelivered(adminId, order.id);
      expect(result.status).toBe('delivered');

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.status).toBe('delivered');
      expect(row.shippedAt).toBeNull();
    });

    it('tells the student the book arrived', async () => {
      const order = await paidOrder();
      await service.markDelivered(adminId, order.id);

      const written = await notificationsFor('book_order_delivered', order.id);
      expect(written).toHaveLength(1);
      expect(written[0]!.userId).toBe(studentId);
    });

    it('writes nothing for a guest order', async () => {
      const order = await paidOrder(null);
      await service.markDelivered(adminId, order.id);

      expect(await notificationsFor('book_order_delivered', order.id)).toHaveLength(0);
    });

    it('refuses an order that has not been paid for', async () => {
      const order = await service.create(studentId, address());
      await expect(service.markDelivered(adminId, order.id)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('refuses marking the same order delivered twice', async () => {
      const order = await paidOrder();
      await service.markDelivered(adminId, order.id);

      await expect(service.markDelivered(adminId, order.id)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('refuses an order that was rejected', async () => {
      const order = await paidOrder();
      await service.reject(adminId, order.id, 'التحويل ما وصلش');

      await expect(service.markDelivered(adminId, order.id)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('refuses a deleted order until it is restored', async () => {
      const order = await paidOrder();
      await service.softDelete(adminId, order.id, 'طلب مكرر');

      await expect(service.markDelivered(adminId, order.id)).rejects.toBeInstanceOf(BadRequestException);

      await service.restore(adminId, order.id);
      const result = await service.markDelivered(adminId, order.id);
      expect(result.status).toBe('delivered');
    });

    /** Each refusal is its own sentence — «مدفعش», «اتسجّل قبل كده» and
     *  «مرفوض» are three different next actions for the admin. */
    it('says something different for each refusal', async () => {
      const unpaid = await service.create(studentId, address());
      const twice = await paidOrder();
      await service.markDelivered(adminId, twice.id);
      const refused = await paidOrder();
      await service.reject(adminId, refused.id, 'العنوان مش واضح');

      const messages = await Promise.all(
        [unpaid.id, twice.id, refused.id].map((id) =>
          service.markDelivered(adminId, id).then(
            () => '',
            (error: Error) => error.message,
          ),
        ),
      );

      expect(new Set(messages).size).toBe(3);
    });

    it('404s an order that does not exist', async () => {
      await expect(service.markDelivered(adminId, randomUUID())).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('reject', () => {
    it('turns a paid order down, keeps the reason, and tells the student', async () => {
      const order = await paidOrder();

      const result = await service.reject(adminId, order.id, 'التحويل ما وصلش');
      expect(result.status).toBe('rejected');
      expect(result.rejectionReason).toBe('التحويل ما وصلش');

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.status).toBe('rejected');
      expect(row.rejectedAt).not.toBeNull();
      expect(row.rejectedByUserId).toBe(adminId);
      expect(row.rejectionReason).toBe('التحويل ما وصلش');

      const written = await notificationsFor('book_order_rejected', order.id);
      expect(written).toHaveLength(1);
      // Verbatim, the same rule `payment_rejected` follows: a reason the
      // platform paraphrases is one the student argues with instead of acting on.
      expect((written[0]!.payload as { reason: string }).reason).toBe('التحويل ما وصلش');
    });

    it('rejects an order that never got past the address form', async () => {
      const order = await service.create(studentId, address());

      const result = await service.reject(adminId, order.id, 'الرقم مش بيرد');
      expect(result.status).toBe('rejected');
    });

    /** A parcel that came back, or a transfer that turned out to be somebody
     *  else's — discovered after the fact more often than before it. */
    it('rejects an order that already shipped or arrived', async () => {
      const order = await paidOrder();
      await service.markShipped(adminId, order.id);
      await service.markDelivered(adminId, order.id);

      const result = await service.reject(adminId, order.id, 'رجع تاني');
      expect(result.status).toBe('rejected');

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      // The arrival still happened; rejecting it does not unhappen it.
      expect(row.deliveredAt).not.toBeNull();
    });

    it('refuses rejecting the same order twice', async () => {
      const order = await paidOrder();
      await service.reject(adminId, order.id, 'التحويل ما وصلش');

      await expect(service.reject(adminId, order.id, 'تاني')).rejects.toBeInstanceOf(BadRequestException);
    });

    it('refuses a deleted order', async () => {
      const order = await paidOrder();
      await service.softDelete(adminId, order.id, 'طلب مكرر');

      await expect(service.reject(adminId, order.id, 'التحويل ما وصلش')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('writes nothing for a guest order, and still records the rejection', async () => {
      const order = await paidOrder(null);
      await service.reject(adminId, order.id, 'العنوان مش موجود');

      expect(await notificationsFor('book_order_rejected', order.id)).toHaveLength(0);
      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.status).toBe('rejected');
    });

    /** Rejecting is NOT deleting: the row stays in the list, on its own tab,
     *  and stays visible to the student. */
    it('leaves the row in the admin list under its own status', async () => {
      const order = await paidOrder();
      await service.reject(adminId, order.id, 'التحويل ما وصلش');

      const rejected = await service.adminList({ status: 'rejected', page: 1, perPage: 50, q: '' });
      expect(rejected.rows.map((row) => row.id)).toContain(order.id);

      const mine = await service.listMine(studentId);
      const own = mine.find((row) => row.id === order.id);
      expect(own?.status).toBe('rejected');
      expect(own?.rejectionReason).toBe('التحويل ما وصلش');
    });

    it('404s an order that does not exist', async () => {
      await expect(service.reject(adminId, randomUUID(), 'أي سبب')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  /**
   * «الفلوس وصلت» — the door out of «بدأ ومكملش الدفع».
   *
   * Until this existed the tab was a dead end: only the STUDENT could move a
   * row out of `address_only`, by coming back to the public flow with a
   * screenshot. Money that arrived on WhatsApp or in cash had nowhere to be
   * recorded, and `markPrinting`/`markShipped`/`markShippedMany` all take
   * `paid` rows by name — so the parcel could not be sent at all.
   *
   * The assertions that matter are therefore not "a column changed" but "the
   * parcel can now be shipped" and "the money reads correctly afterwards".
   */
  describe('adminMarkPaid', () => {
    /** An order stopped at step one, which is every row on that tab. */
    const unpaidOrder = (userId: string | null = studentId) => service.create(userId, address());

    it('settles an unpaid order as MONEY, and it can then be shipped like any other', async () => {
      const order = await unpaidOrder();
      expect(order.status).toBe('address_only');
      const quoted = order.amountCents;
      expect(quoted).toBeGreaterThan(0);

      const result = await service.adminMarkPaid(adminId, order.id, {
        isFree: false,
        senderPhone: '01011112222',
        screenshotKey: validScreenshotKey(),
      });

      expect(result).toMatchObject({ status: 'paid', isFree: false, amountCents: quoted });

      const row = await prisma.bookOrder.findUnique({
        where: { id: order.id },
        select: { status: true, paidAt: true, isFree: true, amountCents: true, senderPhone: true, screenshotKey: true },
      });
      expect(row).toMatchObject({
        status: 'paid',
        isFree: false,
        // The quote is untouched — settling records what arrived, it does not
        // reprice the order.
        amountCents: quoted,
        senderPhone: '01011112222',
      });
      expect(row?.paidAt).not.toBeNull();
      expect(row?.screenshotKey).not.toBeNull();

      // The point of the whole feature.
      await expect(service.markShipped(adminId, order.id)).resolves.toMatchObject({
        status: 'shipped',
      });
    });

    it('records the settlement with nothing attached — cash has no screenshot', async () => {
      // The reason both transfer fields are optional. Demanding a screenshot
      // for money handed over in person is what pushes an admin back to
      // deleting the row and re-typing it through «أضف طلب كتاب».
      const order = await unpaidOrder();
      await service.adminMarkPaid(adminId, order.id, {
        isFree: false,
        senderPhone: null,
        screenshotKey: null,
      });

      const row = await prisma.bookOrder.findUnique({
        where: { id: order.id },
        select: { status: true, senderPhone: true, screenshotKey: true },
      });
      expect(row).toMatchObject({ status: 'paid', senderPhone: null, screenshotKey: null });
    });

    it('«مجاني» waives the basket by DISCOUNTING it, and leaves revenue', async () => {
      const order = await unpaidOrder();
      const quoted = order.amountCents;
      expect(quoted).toBeGreaterThan(0);

      const before = await service.adminRevenueSummary();
      const result = await service.adminMarkPaid(adminId, order.id, {
        isFree: true,
        senderPhone: null,
        screenshotKey: null,
      });

      expect(result).toMatchObject({ status: 'paid', isFree: true, amountCents: 0 });

      const row = await prisma.bookOrder.findUnique({
        where: { id: order.id },
        select: { isFree: true, status: true, amountCents: true, itemsCents: true, shippingCents: true, discountCents: true },
      });
      // The row still says what the book was WORTH — the prices are intact and
      // the discount is what cancels them. A zeroed `itemsCents` would lose
      // «250 ج اتوهبت» and with it the cost-of-sales story.
      expect(row!.itemsCents).toBeGreaterThan(0);
      expect(row!.discountCents).toBe(row!.itemsCents + row!.shippingCents);
      expect(row!.amountCents).toBe(0);
      expect(row).toMatchObject({ isFree: true, status: 'paid' });

      // It never collected anything, so no money moves — what must NOT happen
      // is the giveaway being counted among the paid orders.
      const after = await service.adminRevenueSummary();
      expect(after.revenueTotalCents).toBe(before.revenueTotalCents);
      expect(after.paidCount).toBe(before.paidCount);
    });

    it('a waived order is shippable — a giveaway is still a parcel', async () => {
      const order = await unpaidOrder();
      await service.adminMarkPaid(adminId, order.id, {
        isFree: true,
        senderPhone: null,
        screenshotKey: null,
      });
      await expect(service.markShipped(adminId, order.id)).resolves.toMatchObject({
        status: 'shipped',
      });
    });

    it('refuses an order that was already settled', async () => {
      /* Settled by THIS route rather than by `paidOrder()`, deliberately: the
         helper goes through `submitPayment`, which fans a notification out to
         every admin and is slow enough on a real cohort to time a 5-second test
         out. The refusal is about the STATE, and both doors reach the same one. */
      const order = await unpaidOrder();
      await service.adminMarkPaid(adminId, order.id, { isFree: false, senderPhone: null, screenshotKey: null });
      await expect(
        service.adminMarkPaid(adminId, order.id, { isFree: false, senderPhone: null, screenshotKey: null }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('refuses a rejected order — restoring it is its own decision', async () => {
      const order = await unpaidOrder();
      await service.reject(adminId, order.id, 'التحويل ما وصلش');
      await expect(
        service.adminMarkPaid(adminId, order.id, { isFree: false, senderPhone: null, screenshotKey: null }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('refuses a deleted order until it is restored', async () => {
      const order = await unpaidOrder();
      await service.softDelete(adminId, order.id, 'طلب مكرر');
      await expect(
        service.adminMarkPaid(adminId, order.id, { isFree: false, senderPhone: null, screenshotKey: null }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('refuses a screenshot key that was not issued by the upload route', async () => {
      // The same guard `submitPayment` and `adminCreate` both run: without it
      // this route would attach somebody else's picture as proof.
      const order = await unpaidOrder();
      await expect(
        service.adminMarkPaid(adminId, order.id, {
          isFree: false,
          senderPhone: null,
          screenshotKey: `course-covers/${randomUUID()}.webp`,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('404s an order that does not exist', async () => {
      await expect(
        service.adminMarkPaid(adminId, randomUUID(), { isFree: false, senderPhone: null, screenshotKey: null }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('markFree', () => {
    /* `adminAddress` above is scoped to the `adminCreate` describe, so this
       block carries its own — one zero-priced line, which is exactly the shape
       these rows have in the real table. */
    const zeroOrder = (titleAr: string) => ({
      courseId: undefined,
      items: [{ bookId: null, titleAr, unitPriceCents: 0, quantity: 1 }],
      shippingCents: 0,
      discountCents: 0,
      adminNote: null,
      fullName: 'عميل بالتليفون',
      phone: '01012345678',
      altPhone: '01098765432',
      governorateCode,
      city: 'القاهرة',
      addressStreet: 'شارع التحرير',
      addressBuilding: null,
      addressNote: null,
      paid: true,
      isFree: false,
      senderPhone: null,
      screenshotKey: null,
    });
    /*
     * The guard is the whole point. This endpoint exists to RE-LABEL rows that
     * predate the «مجاني» switch — orders typed at zero because that was the
     * only way to record a giveaway. It must never become a second, unguarded
     * way to move money: turning a paid order free would drop its revenue with
     * no before-value recorded anywhere.
     */
    it('labels a zero-total order, and the finance overview stops counting it', async () => {
      const overview = new FinanceOverviewService(prisma);
      const order = await service.adminCreate(adminId, zeroOrder('كتاب اتوهب زمان'));
      expect(order.amountCents).toBe(0);

      const before = await service.adminRevenueSummary();
      const result = await service.markFree(adminId, order.id);

      expect(result.isFree).toBe(true);
      const after = await service.adminRevenueSummary();
      // It contributed zero either way, so the MONEY cannot move — what moves
      // is the count, which was calling a giveaway a paid order.
      expect(after.revenueTotalCents).toBe(before.revenueTotalCents);
      expect(after.paidCount).toBe(before.paidCount - 1);
      expect((await overview.overview()).bookRevenueCents).toBeGreaterThanOrEqual(0);
    });

    it('refuses an order that actually collected money', async () => {
      // The one thing that would make this a money endpoint. It is not.
      const order = await paidOrder();
      expect(order.amountCents).toBeGreaterThan(0);
      await expect(service.markFree(adminId, order.id)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('is idempotent — pressing it twice is not an error', async () => {
      const order = await service.adminCreate(adminId, zeroOrder('كتاب تاني'));
      await service.markFree(adminId, order.id);
      await expect(service.markFree(adminId, order.id)).resolves.toEqual({
        id: order.id,
        isFree: true,
      });
    });

    it('refuses a deleted order until it is restored', async () => {
      const order = await service.adminCreate(adminId, zeroOrder('كتاب متشال'));
      await service.softDelete(adminId, order.id, 'طلب مكرر');
      await expect(service.markFree(adminId, order.id)).rejects.toBeInstanceOf(BadRequestException);
    });

    /*
     * «يروح للمدفوع عشان يتشحنله» — the bug this half of the method exists for.
     *
     * Labelling used to write the flag and leave `status` at `address_only`,
     * and both ship routes take only `paid` rows, so a giveaway was the one
     * order shape with no way out of the list. The assertion that matters is
     * the last line: not that a column changed, but that the parcel can now
     * actually be sent.
     */
    it('settles an address-only order so it can be shipped like any other', async () => {
      const order = await service.adminCreate(adminId, {
        ...zeroOrder('كتاب هدية'),
        paid: false,
      });
      expect(order.status).toBe('address_only');

      await service.markFree(adminId, order.id);

      const row = await prisma.bookOrder.findUnique({
        where: { id: order.id },
        select: { isFree: true, status: true, paidAt: true },
      });
      expect(row).toMatchObject({ isFree: true, status: 'paid' });
      expect(row?.paidAt).not.toBeNull();

      await expect(service.markShipped(adminId, order.id)).resolves.toMatchObject({
        status: 'shipped',
      });
    });

    it('does not rewind an order that already shipped', async () => {
      // Re-labelling what an order collected must not restate where the parcel
      // got to — only `address_only` moves.
      const order = await service.adminCreate(adminId, zeroOrder('كتاب اتشحن'));
      await service.markShipped(adminId, order.id);

      await service.markFree(adminId, order.id);

      const row = await prisma.bookOrder.findUnique({
        where: { id: order.id },
        select: { isFree: true, status: true },
      });
      expect(row).toMatchObject({ isFree: true, status: 'shipped' });
    });

    it('adminCreate lands a free order in the shipping queue, whatever `paid` said', async () => {
      const order = await service.adminCreate(adminId, {
        ...zeroOrder('كتاب مجاني من الأول'),
        paid: false,
        isFree: true,
      });

      const row = await prisma.bookOrder.findUnique({
        where: { id: order.id },
        select: { isFree: true, status: true, paidAt: true },
      });
      expect(row).toMatchObject({ isFree: true, status: 'paid' });
      expect(row?.paidAt).not.toBeNull();
    });
  });

  describe('softDelete / restore', () => {
    it('hides the row WITHOUT touching the status it was deleted from', async () => {
      const order = await paidOrder();

      const result = await service.softDelete(adminId, order.id, 'طلب مكرر');
      expect(result.deletionReason).toBe('طلب مكرر');

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.deletedAt).not.toBeNull();
      expect(row.deletedByUserId).toBe(adminId);
      expect(row.deletionReason).toBe('طلب مكرر');
      // The whole reason deletion is not a status.
      expect(row.status).toBe('paid');
    });

    /**
     * The case that makes soft delete worth the columns: every read has to
     * drop the row IN THE SAME COMMIT, or a deleted order keeps counting
     * somewhere nobody thinks to look — a revenue tile, a sidebar badge, a
     * spreadsheet handed to a courier.
     */
    it('drops the order out of the admin list, the revenue tile, the student history and the export', async () => {
      const order = await paidOrder(studentId, { fullName: 'حسام المحذوف' });

      const beforeRevenue = await service.adminRevenueSummary();
      const beforePaid = await service.adminList({ status: 'paid', page: 1, perPage: 50, q: 'حسام المحذوف' });
      expect(beforePaid.rows.map((row) => row.id)).toContain(order.id);
      expect((await service.listMine(studentId)).map((row) => row.id)).toContain(order.id);

      await service.softDelete(adminId, order.id, 'اتلغى في التليفون');

      const afterPaid = await service.adminList({ status: 'paid', page: 1, perPage: 50, q: 'حسام المحذوف' });
      expect(afterPaid.rows.map((row) => row.id)).not.toContain(order.id);
      // The unfiltered tab too — no status is «مش محذوف», not «كل حاجة».
      const afterAll = await service.adminList({ page: 1, perPage: 50, q: 'حسام المحذوف' });
      expect(afterAll.rows.map((row) => row.id)).not.toContain(order.id);

      const afterRevenue = await service.adminRevenueSummary();
      expect(afterRevenue.paidCount).toBe(beforeRevenue.paidCount - 1);
      expect(afterRevenue.revenueTotalCents).toBe(beforeRevenue.revenueTotalCents - order.amountCents);

      expect((await service.listMine(studentId)).map((row) => row.id)).not.toContain(order.id);

      const exported = await exportRows('paid');
      expect(exported.some((row) => row.includes('حسام المحذوف'))).toBe(false);
    });

    /** The `deleted` filter is a VIEW, not a status: the row comes back
     *  carrying the status it was deleted FROM, which is the point of it. */
    it('shows the row ONLY under status=deleted, still carrying its old status', async () => {
      const order = await paidOrder();
      await service.softDelete(adminId, order.id, 'طلب مكرر');

      const deleted = await service.adminList({ status: 'deleted', page: 1, perPage: 50, q: '' });
      const row = deleted.rows.find((entry) => entry.id === order.id);

      expect(row).toBeDefined();
      expect(row?.status).toBe('paid');
      expect(row?.deletedAt).not.toBeNull();
      expect(row?.deletionReason).toBe('طلب مكرر');
    });

    it('exports the deleted tab, and only it', async () => {
      const order = await paidOrder(studentId, { fullName: 'سطر اتشال' });
      await service.softDelete(adminId, order.id, 'طلب مكرر');

      expect((await exportRows('deleted')).some((row) => row.includes('سطر اتشال'))).toBe(true);
      expect((await exportRows('paid')).some((row) => row.includes('سطر اتشال'))).toBe(false);
    });

    it('puts everything back on restore', async () => {
      const order = await paidOrder(studentId, { fullName: 'حسام الراجع' });
      await service.softDelete(adminId, order.id, 'غلط');

      const result = await service.restore(adminId, order.id);
      expect(result.status).toBe('paid');

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.deletedAt).toBeNull();
      expect(row.deletedByUserId).toBeNull();
      expect(row.deletionReason).toBeNull();

      const paid = await service.adminList({ status: 'paid', page: 1, perPage: 50, q: 'حسام الراجع' });
      expect(paid.rows.map((entry) => entry.id)).toContain(order.id);
      expect((await service.listMine(studentId)).map((entry) => entry.id)).toContain(order.id);
    });

    it('refuses deleting the same order twice — the second reason would replace the first', async () => {
      const order = await paidOrder();
      await service.softDelete(adminId, order.id, 'طلب مكرر');

      await expect(service.softDelete(adminId, order.id, 'تاني')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('refuses restoring an order that was never deleted', async () => {
      const order = await paidOrder();
      await expect(service.restore(adminId, order.id)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('deletes an order from ANY status, rejected included', async () => {
      const order = await paidOrder();
      await service.reject(adminId, order.id, 'التحويل ما وصلش');

      await service.softDelete(adminId, order.id, 'مش عايز أشوفه');

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.status).toBe('rejected');
      expect(row.deletedAt).not.toBeNull();
    });

    it('a deleted order is gone from the public read and the payment step too', async () => {
      const order = await service.create(null, address());
      await service.softDelete(adminId, order.id, 'طلب تجريبي');

      await expect(service.getById(null, order.id)).rejects.toBeInstanceOf(NotFoundException);
      await expect(
        service.submitPayment(null, order.id, {
          senderPhone: '01011112222',
          screenshotKey: validScreenshotKey(),
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('404s an order that does not exist', async () => {
      await expect(service.softDelete(adminId, randomUUID(), 'أي سبب')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(service.restore(adminId, randomUUID())).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  /**
   * «فيه ناس اشترت فعلاً، شوف هل دول متسجلين» — the guest→student link.
   *
   * ⚠️ It is made at READ time, and the row is NEVER claimed. Writing `userId`
   * onto a guest order is the obvious implementation and it takes something
   * away from the person it is for: `getById` treats the id as the credential
   * for an unclaimed row, so stamping an account on it 404s the browser that
   * placed the order — mid-purchase, and only for people who are registered.
   * Every test below is written to fail if somebody makes `create` claim it.
   */
  describe('a guest order reaches the student whose phone it carries', () => {
    it('stays a GUEST row — create never writes an account onto it', async () => {
      const order = await service.create(null, { ...address(), phone: linkedPhone });

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.userId).toBeNull();
    });

    it('shows up in that student’s own history anyway', async () => {
      const order = await service.create(null, { ...address(), phone: linkedPhone });

      expect((await service.listMine(linkedStudentId)).map((entry) => entry.id)).toContain(order.id);
    });

    /** The whole point of not claiming it: the browser that placed the order
     *  keeps the access it had, with no session. */
    it('still lets the browser that placed it read it back and pay for it', async () => {
      const order = await service.create(null, { ...address(), phone: linkedPhone });

      const read = await service.getById(null, order.id);
      expect(read.id).toBe(order.id);

      const paid = await service.submitPayment(null, order.id, {
        senderPhone: '01011112222',
        screenshotKey: validScreenshotKey(),
      });
      expect(paid.status).toBe('paid');
    });

    /** The alternate number is routinely a PARENT's — matching on it would put
     *  one sibling's order in another's history. */
    it('never matches on the ALTERNATE number', async () => {
      const order = await service.create(null, { ...address(), altPhone: linkedPhone });

      expect((await service.listMine(linkedStudentId)).map((entry) => entry.id)).not.toContain(
        order.id,
      );
    });

    it('leaves a number that matches nobody out of everybody’s history', async () => {
      const order = await service.create(null, { ...address(), phone: '+201500000001' });

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.userId).toBeNull();
      expect((await service.listMine(linkedStudentId)).map((entry) => entry.id)).not.toContain(
        order.id,
      );
    });

    it('never overrides the session — a signed-in caller keeps their own id', async () => {
      const order = await service.create(strangerId, { ...address(), phone: linkedPhone });

      const row = await prisma.bookOrder.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.userId).toBe(strangerId);
      // …and it does NOT leak into the phone owner's history: an order somebody
      // else placed from their own account is theirs, whatever number is on it.
      expect((await service.listMine(linkedStudentId)).map((entry) => entry.id)).not.toContain(
        order.id,
      );
    });

    /** The notification side of the same resolution — «لو ضغطت وصل هيجيله
     *  إشعار» has to be true for an order placed without a session too. */
    it('notifies the phone’s owner when a GUEST order is shipped', async () => {
      const order = await service.create(null, { ...address(), phone: linkedPhone });
      await service.submitPayment(null, order.id, {
        senderPhone: '01011112222',
        screenshotKey: validScreenshotKey(),
      });

      await service.markShipped(adminId, order.id);

      const rows = await prisma.notification.findMany({
        where: { userId: linkedStudentId, kind: 'book_order_shipped' },
      });
      expect(rows).toHaveLength(1);
    });
  });

  /**
   * «أعرف إن الراجل ده طلب كتاب قبل كده ولا لأ» — counted on the phone number,
   * because guest checkout means one person is several unlinked rows.
   */
  describe('previousOrdersFromPhone', () => {
    /** Its own number per case: `address()`'s default is shared by half this
     *  file, and this is the one assertion that counts rows rather than
     *  looking for its own. */
    const repeatPhone = '+201500777001';
    const lonePhone = '+201500777002';

    it('is 0 for a number with no other live orders, and counts the OTHERS for a repeat customer', async () => {
      const only = await service.create(studentId, { ...address(), phone: lonePhone });
      const first = await service.create(studentId, { ...address(), phone: repeatPhone });
      const second = await service.create(studentId, { ...address(), phone: repeatPhone });
      const third = await service.create(studentId, { ...address(), phone: repeatPhone });

      const list = await service.adminList({ status: 'address_only', page: 1, perPage: 200, q: '500777' });
      const byId = new Map(list.rows.map((row) => [row.id, row.previousOrdersFromPhone]));

      expect(byId.get(only.id)).toBe(0);
      // Three rows sharing a number: each one sees the OTHER two.
      expect(byId.get(first.id)).toBe(2);
      expect(byId.get(second.id)).toBe(2);
      expect(byId.get(third.id)).toBe(2);
      // «هو اللي قبله اتثبت ولا لأ؟» — the same two, by status.
      expect(list.rows.find((row) => row.id === first.id)?.previousOrderStatuses).toEqual([
        { status: 'address_only', count: 2 },
      ]);
      expect(list.rows.find((row) => row.id === only.id)?.previousOrderStatuses).toEqual([]);
    });

    /** «طلب قبل كده» is a claim about a real history, and a row the admin hid
     *  is one they decided did not happen. */
    it('stops counting an order once it is deleted', async () => {
      const kept = await service.create(studentId, { ...address(), phone: repeatPhone });
      const removed = await service.create(studentId, { ...address(), phone: repeatPhone });

      await service.softDelete(adminId, removed.id, 'طلب مكرر');

      const list = await service.adminList({ status: 'address_only', page: 1, perPage: 200, q: '500777' });
      expect(list.rows.find((row) => row.id === kept.id)?.previousOrdersFromPhone).toBe(0);
    });
  });

  /**
   * عام ولا لغات — the column the print shop packs from, which was blank on
   * every cart order because it read the ORDER's course and a basket has none.
   */
  describe('the stream on the line', () => {
    it('carries the book’s own stream onto each line', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        items: [{ bookId: languagesBook, quantity: 1 }],
      });

      expect(order.items[0]!.forGeneral).toBe(false);
      expect(order.items[0]!.forLanguages).toBe(true);

      const list = await service.adminList({ status: 'address_only', page: 1, perPage: 50, q: 'كتاب لغات' });
      const row = list.rows.find((entry) => entry.id === order.id);
      expect(row?.items[0]?.forLanguages).toBe(true);
    });

    it('leaves both null on a line the catalogue does not carry', async () => {
      const order = await service.create(studentId, {
        ...cartAddress(),
        items: [{ bookId: bookA, quantity: 1 }],
      });

      const edited = await service.adminPatch(adminId, order.id, {
        items: [{ bookId: null, titleAr: 'ملزمة مراجعة', unitPriceCents: 5_000, quantity: 1 }],
      });

      expect(edited.items[0]!.forGeneral).toBeNull();
      expect(edited.items[0]!.forLanguages).toBeNull();
    });

    it('prints the LINE’s own stream in the export', async () => {
      await paidOrder(studentId, {
        courseId: undefined,
        items: [{ bookId: languagesBook, quantity: 1 }],
        fullName: 'زبون لغات',
      });

      const row = (await exportRows('paid')).find((cells) => cells.includes('زبون لغات'));
      expect(row).toBeDefined();
      expect(row?.[STREAM_COLUMN]).toBe(copy.stream.languages);
    });

    /**
     * ⚠️ الصف walks the SAME chain as the stream, and it used not to.
     *
     * `packingList` built each line by spreading one `address` object, and that
     * object read `row.course.year` — so on an order placed from `/books`,
     * which has no course at all, every line printed «من غير صف». That is most
     * orders, on the one figure the sheet is read for before a print run is
     * ordered: «كام كتاب سنة أولى وكام سنة تانية».
     */
    it('takes الصف from the BOOK on a cart order, which has no course to read', async () => {
      await paidOrder(studentId, {
        courseId: undefined,
        items: [{ bookId: languagesBook, quantity: 1 }],
        fullName: 'زبون صف',
        phone: '01055500001',
      });

      const list = await service.packingList({ status: 'paid', from: null, to: null, q: 'زبون صف' });
      const line = list.groups.flatMap((group) => group.lines).find((l) => l.fullName === 'زبون صف');
      expect(line).toBeDefined();
      /* `languagesBook` is a first-year book — see its fixture. The course
         fallback would have produced `null` here, because there is no course. */
      expect(line?.year).toBe(1);
      expect(list.years.some((entry) => entry.year === 1)).toBe(true);
      /* The term rides on the line AND the shipping card — the two terms'
         books share a year and nearly a title. */
      expect(line?.term).toBe('الترم الأول');
      const label = list.labels.find((l) => l.fullName === 'زبون صف');
      expect(label?.items[0]?.term).toBe('الترم الأول');
    });

    it('filters the run by term, and keeps every other filter when a date range is set', async () => {
      await paidOrder(studentId, {
        items: [{ bookId: languagesBook, quantity: 1 }],
        fullName: 'زبون ترم',
        phone: '01055500002',
      });
      const names = async (extra: Partial<Parameters<typeof service.packingList>[0]>) =>
        (await service.packingList({ status: 'paid', from: null, to: null, q: 'زبون ترم', ...extra })).groups
          .flatMap((group) => group.lines)
          .map((line) => line.fullName);

      // `languagesBook` is a term-1 book.
      expect(await names({ term: 'first' })).toContain('زبون ترم');
      expect(await names({ term: 'second' })).not.toContain('زبون ترم');
      /* A date range used to REPLACE the stream filter (both were spread as
         `AND`), so «عربي» plus a range printed the لغات orders too. */
      const today = new Date().toISOString().slice(0, 10);
      expect(await names({ stream: 'general', from: '2020-01-01', to: today })).not.toContain('زبون ترم');
    });

    /** The fallback: a course-book line has no `bookId` when the course's book
     *  was never mirrored into the catalogue, and the course's own pair is
     *  still the right answer for it. */
    it('falls back to the ORDER’s course when the line has no book', async () => {
      await paidOrder(studentId, { fullName: 'زبون كورس' });

      const row = (await exportRows('paid')).find((cells) => cells.includes('زبون كورس'));
      expect(row).toBeDefined();
      // The fixture course is عربي only — see its own note in `beforeAll`.
      expect(row?.[STREAM_COLUMN]).toBe(copy.stream.general);
    });
  });

});
