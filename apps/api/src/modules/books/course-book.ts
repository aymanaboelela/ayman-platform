/**
 * «الكتاب بتاع الكورس ده» — ONE answer, for every surface that asks.
 *
 * ## Why this file exists
 *
 * Four services quote a course's book: the public catalogue (the course page
 * and the course cards), the dashboard's enrolled-course row, the player's
 * outline sidebar, and `BookOrdersService.priceCourseBook`, which is the one
 * that actually CHARGES. All four used to read `courses.book_title` /
 * `courses.book_price_cents` directly, and that was fine while those columns
 * were the only representation of a book.
 *
 * They are not any more. `app.books` is the catalogue the admin maintains —
 * cover, description, stock, discount, and a `course_id` linking each row back
 * — and nothing kept the two equal. An admin who repriced a book in the
 * catalogue changed what three screens DISPLAYED and not what the fourth
 * CHARGED. «توحدلي» is that gap, and closing it means the four callers cannot
 * each carry their own copy of the rule: three of them agreeing is exactly the
 * state that produced the bug.
 *
 * So: one predicate, one select, one place to delete when the ramp below ends.
 *
 * ## The three cases, and why the middle one is not the third
 *
 *   1. A LIVE catalogue row that is advertised on the course →  the book.
 *   2. A LIVE catalogue row with `showOnCourse: false` →  NOTHING.
 *      This is the admin answering the placement question — «الكتاب ده يتباع من
 *      قسم الكتب بس» — and it must not fall through to case 3. Falling through
 *      would advertise the book on the course page anyway, under its old legacy
 *      name and at whatever price that column was left at: the flag would be
 *      inert, and inert in the direction that costs money.
 *   3. No row, or one still `isActive: false` →  the legacy pair.
 *      ⚠️ `isActive: false` is NOT a placement answer. Nobody chose it per
 *      course: `20260902210000_books_backfill_inactive` set it for every row the
 *      first backfill had created, because that backfill had taken
 *      `courses.book_title` at face value — and on production those strings are
 *      CTA COPY, not names («حجز الكتاب هيتبعتلك لحد البيت» went on sale as the
 *      title of a 250 EGP book). Those courses still sell a real book through
 *      the legacy pair, and withdrawing their button to enforce a decision no
 *      human made would delete a working call to action from the live site.
 *
 * ## The ramp has an end, and it is checkable
 *
 * Once every linked row has a real title and is published, case 3 stops being
 * reachable and `courses.book_title` / `book_price_cents` can be dropped in one
 * migration. Until this returns nothing, they cannot:
 *
 *     SELECT c.id FROM app.courses c
 *       LEFT JOIN app.books b ON b.course_id = c.id
 *      WHERE c.book_title IS NOT NULL
 *        AND (b.id IS NULL OR NOT b.is_active);
 */

import { isFeatureEnabled } from '../../common/entitlements';

/** The catalogue columns every caller needs, and none it does not. */
export const COURSE_BOOK_SELECT = {
  id: true,
  titleAr: true,
  priceCents: true,
  isActive: true,
  showOnCourse: true,
  /** So the ORDER path can freeze it onto the line — see
   *  `OrderLineWrite.unitCostCents`. Read-only here; nothing on the display
   *  side ever shows what a copy costs the owner. */
  unitCostCents: true,
} as const;

export interface CourseBookRow {
  id: string;
  titleAr: string;
  priceCents: number;
  isActive: boolean;
  showOnCourse: boolean;
  unitCostCents: number | null;
}

export interface CourseBook {
  bookTitle: string | null;
  bookPriceCents: number | null;
  /**
   * The catalogue row the answer came from, when it came from one.
   *
   * `null` on the legacy branch — which is precisely what `book_order_items`
   * needs to know: a line for a legacy-priced course book has no catalogue row
   * to point at, and inventing one would attach an order to a book it was not
   * priced from.
   */
  bookId: string | null;
  /**
   * What one copy costs the owner, when the answer came from the catalogue.
   *
   * `null` on the legacy branch for the same reason `bookId` is: there is no
   * catalogue row behind that price, so there is nothing that knows the cost.
   * A legacy-priced sale therefore lands on the order as «مش معروف» and is
   * COUNTED as such by the overview — which is the honest answer, and the one
   * that makes the size of the legacy tail visible instead of reporting the
   * whole cover price as margin.
   */
  bookUnitCostCents: number | null;
}

/** ولا كتاب على الإطلاق — الرد اللي كل قارئ عنده فرع جاهز له. */
const NO_BOOK: CourseBook = {
  bookTitle: null,
  bookPriceCents: null,
  bookId: null,
  bookUnitCostCents: null,
};

export function courseBook(row: {
  book: CourseBookRow | null;
  bookTitle: string | null;
  bookPriceCents: number | null;
}): CourseBook {
  /*
   * ستاك مالوش كتب: الأربع قرّاء بيرجّعوا «مفيش كتاب» من غير ولا فرع جديد
   * عند أي حد منهم.
   *
   * هنا بالذات — مش في كل شاشة — عشان ده نفس السبب اللي الملف ده اتكتب
   * عشانه: تلات نسخ من `bookTitle !== null` هي بالظبط اللي بتخلّي شاشة
   * واحدة تفضل على القاعدة القديمة. و`courseBookCtaVisible` في الويب بتقرا
   * الحقلين دول، فزرار «اطلب الكتاب» بيختفي من صفحة الكورس والداشبورد
   * ولوحة المحاضرة من غير ما تتلمس ولا واحدة فيهم.
   *
   * ولاحظ إن `priceCourseBook` — اللي بيحسب فلوس فعلًا — بيمشي من هنا كمان،
   * فالقفل مش تجميلي.
   */
  if (!isFeatureEnabled('books')) return NO_BOOK;

  const { book } = row;

  if (book?.isActive) {
    return book.showOnCourse
      ? {
          bookTitle: book.titleAr,
          bookPriceCents: book.priceCents,
          bookId: book.id,
          bookUnitCostCents: book.unitCostCents,
        }
      : NO_BOOK;
  }

  return {
    bookTitle: row.bookTitle,
    bookPriceCents: row.bookPriceCents,
    bookId: null,
    bookUnitCostCents: null,
  };
}

/**
 * Has the admin taken the book OFF this course? — the dashboard's term-book
 * picker reads it (`EnrolledCourse.bookHidden`).
 *
 * Not `courseBook(row).bookTitle === null`: that is ALSO null for a course
 * that simply never had a book of its own, which on his stack is three of the
 * four live courses — and those are exactly the courses whose students should
 * be offered the term books. So "hidden" is only an explicit act: the books
 * feature off for the stack, or a catalogue row LINKED to this course that is
 * switched off or set to «يتباع من قسم الكتب بس» (`showOnCourse: false`).
 *
 * The term books' own `showOnCourse` cannot carry this: `withPlacementNormalised`
 * forces it false on every book with no `courseId`, which is every term book.
 */
export function courseBookHidden(row: { book: Pick<CourseBookRow, 'isActive' | 'showOnCourse'> | null }): boolean {
  if (!isFeatureEnabled('books')) return true;
  return row.book !== null && (!row.book.isActive || !row.book.showOnCourse);
}
