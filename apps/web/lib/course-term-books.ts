import type { BookCard, BookCatalog } from '@ayman/contracts/books';
import type { BookOrder } from '@ayman/contracts/book-orders';

/**
 * The course's own term books, read off the shop catalogue — what the
 * dashboard card's «اطلب الكتاب» offers as «كتاب الترم الأول» / «كتاب الترم
 * التاني».
 *
 * A PLAIN module (not inside a `'use client'` file) for the reason
 * `lib/course-book.ts` gives: the dashboard card is a server component and
 * calls this during render.
 *
 * ## The match
 *
 * Same cell the shop files a book under: the shelf's `subjectId`, the book's
 * `year`, and the stream (`forGeneral` / `forLanguages`). Term 1 is the
 * shelf's `first`, term 2 its `second`; a `full` book is a whole-year book and
 * is not either term's.
 *
 * ## Fail closed
 *
 * A term with no candidate, or with two candidates we cannot tell apart, is
 * `null`. Guessing between the عربي and لغات editions would ship a student
 * the wrong book, and `null` only means the card falls back to what it did
 * before (the course's own book, or no button). So does a payload without the
 * course's cell at all — those fields are optional on `EnrolledCourseSchema`.
 */
export type CourseCell = {
  subjectId?: string;
  year?: number;
  forGeneral?: boolean;
  forLanguages?: boolean;
};

export type CourseTermBooks = {
  first: BookCard | null;
  second: BookCard | null;
};

const NONE: CourseTermBooks = { first: null, second: null };

export function termBooksForCourse(
  course: CourseCell,
  catalog: Pick<BookCatalog, 'shelves'>,
): CourseTermBooks {
  const { subjectId, year, forGeneral, forLanguages } = course;
  if (subjectId === undefined || year === undefined) return NONE;
  const general = forGeneral ?? true;
  const languages = forLanguages ?? true;

  const shelves = catalog.shelves.filter((shelf) => shelf.subjectId === subjectId);
  if (shelves.length === 0) return NONE;

  const pick = (books: readonly BookCard[]): BookCard | null => {
    const sameCell = books.filter(
      (book) =>
        book.year === year && ((general && book.forGeneral) || (languages && book.forLanguages)),
    );
    if (sameCell.length === 1) return sameCell[0] ?? null;
    if (sameCell.length === 0) return null;
    // Several — keep the one whose stream flags are EXACTLY the course's (a
    // «عام + لغات» course and a book printed for both); otherwise refuse.
    const exact = sameCell.filter(
      (book) => book.forGeneral === general && book.forLanguages === languages,
    );
    return exact.length === 1 ? (exact[0] ?? null) : null;
  };

  return {
    first: pick(shelves.flatMap((shelf) => shelf.first)),
    second: pick(shelves.flatMap((shelf) => shelf.second)),
  };
}

/**
 * Book ids this student already has a real order for — «اتطلب قبل كده» on
 * the picker's option. Anything past the address step counts, delivered and
 * returned included: the point is «you already have one coming or in hand»,
 * so a second copy is a choice and not an accident. `address_only` (never
 * paid) and `rejected` do not count.
 *
 * ## Legacy course-book orders
 *
 * Orders placed from the course page before the books had catalogue rows
 * carry `bookId: null` and only the order's `courseId`. Every one of them
 * predates the term-2 books (term 2 opened 2026-11), so they were the year's
 * term-1 book: with `course` given, a null-book line on an order for THAT
 * course counts as its term-1 book.
 */
export function orderedBookIds(
  orders: readonly Pick<BookOrder, 'status' | 'items' | 'courseId'>[],
  course?: { id: string; termBooks: CourseTermBooks },
): ReadonlySet<string> {
  const ids = new Set<string>();
  const legacyFirst =
    course && course.termBooks.first ? { courseId: course.id, bookId: course.termBooks.first.id } : null;
  for (const order of orders) {
    if (order.status === 'address_only' || order.status === 'rejected') continue;
    for (const line of order.items) {
      if (line.bookId) ids.add(line.bookId);
      else if (legacyFirst && order.courseId === legacyFirst.courseId) ids.add(legacyFirst.bookId);
    }
  }
  return ids;
}
