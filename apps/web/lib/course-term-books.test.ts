import { describe, expect, it } from 'vitest';
import type { BookCard, BookShelf } from '@ayman/contracts/books';
import { orderedBookIds, termBooksForCourse } from './course-term-books';

const SUBJECT = '019fc455-822d-77dd-9f15-e2ed992cb45f';
const OTHER_SUBJECT = '019fc455-822d-77dd-9f15-000000000000';

let seq = 0;
function book(over: Partial<BookCard>): BookCard {
  seq += 1;
  return {
    id: `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`,
    slug: `book-${seq}`,
    titleAr: `كتاب ${seq}`,
    subtitleAr: null,
    coverKey: null,
    descriptionAr: null,
    priceCents: 28_000,
    comparePriceCents: null,
    pageCount: null,
    term: 'first',
    year: 2,
    inStock: true,
    forGeneral: true,
    forLanguages: false,
    showOnLanding: true,
    ...over,
  };
}

function shelf(over: Partial<BookShelf>): BookShelf {
  return {
    subjectId: SUBJECT,
    subjectNameAr: 'البرمجة وعلوم الحاسب',
    subjectSlug: 'programming_cs',
    first: [],
    second: [],
    full: [],
    ...over,
  };
}

// The live catalogue's shape (2026-12-09): one subject, Y1/Y2 × عربي/لغات on
// both terms.
const y1g1 = book({ year: 1, term: 'first', forGeneral: true, forLanguages: false });
const y1l1 = book({ year: 1, term: 'first', forGeneral: false, forLanguages: true });
const y2g1 = book({ year: 2, term: 'first', forGeneral: true, forLanguages: false });
const y2l1 = book({ year: 2, term: 'first', forGeneral: false, forLanguages: true });
const y2g2 = book({ year: 2, term: 'second', forGeneral: true, forLanguages: false });
const y2l2 = book({ year: 2, term: 'second', forGeneral: false, forLanguages: true });
const y1g2 = book({ year: 1, term: 'second', forGeneral: true, forLanguages: false });
const y1l2 = book({ year: 1, term: 'second', forGeneral: false, forLanguages: true });
const live = {
  shelves: [
    shelf({ first: [y1g1, y1l1, y2g1, y2l1], second: [y2g2, y2l2, y1g2, y1l2] }),
  ],
};

describe('termBooksForCourse', () => {
  it('picks the same year and stream on both terms', () => {
    expect(
      termBooksForCourse({ subjectId: SUBJECT, year: 2, forGeneral: false, forLanguages: true }, live),
    ).toEqual({ first: y2l1, second: y2l2 });
    expect(
      termBooksForCourse({ subjectId: SUBJECT, year: 1, forGeneral: true, forLanguages: false }, live),
    ).toEqual({ first: y1g1, second: y1g2 });
  });

  it('matches nothing without the course cell (older payload / fixtures)', () => {
    expect(termBooksForCourse({}, live)).toEqual({ first: null, second: null });
    expect(termBooksForCourse({ subjectId: SUBJECT }, live)).toEqual({ first: null, second: null });
  });

  it('matches nothing on another subject or a year with no books', () => {
    expect(termBooksForCourse({ subjectId: OTHER_SUBJECT, year: 2 }, live)).toEqual({
      first: null,
      second: null,
    });
    expect(
      termBooksForCourse({ subjectId: SUBJECT, year: 3, forGeneral: true, forLanguages: false }, live),
    ).toEqual({ first: null, second: null });
  });

  it('returns one term when only one term has a book — the card then keeps its old button', () => {
    const catalog = { shelves: [shelf({ first: [y2g1] })] };
    expect(
      termBooksForCourse({ subjectId: SUBJECT, year: 2, forGeneral: true, forLanguages: false }, catalog),
    ).toEqual({ first: y2g1, second: null });
  });

  it('refuses to guess between the عربي and لغات editions for a both-streams course', () => {
    expect(
      termBooksForCourse({ subjectId: SUBJECT, year: 2, forGeneral: true, forLanguages: true }, live),
    ).toEqual({ first: null, second: null });
  });

  it('prefers the book printed for exactly the course’s streams when several fit', () => {
    const both = book({ year: 2, term: 'first', forGeneral: true, forLanguages: true });
    const catalog = { shelves: [shelf({ first: [y2g1, both, y2l1] })] };
    expect(
      termBooksForCourse({ subjectId: SUBJECT, year: 2, forGeneral: true, forLanguages: true }, catalog)
        .first,
    ).toBe(both);
  });

  it('never offers a whole-year book as a term book', () => {
    const full = book({ year: 2, term: 'full' });
    const catalog = { shelves: [shelf({ full: [full] })] };
    expect(
      termBooksForCourse({ subjectId: SUBJECT, year: 2, forGeneral: true, forLanguages: false }, catalog),
    ).toEqual({ first: null, second: null });
  });

  it('ignores a book with no year', () => {
    const yearless = book({ year: null, term: 'second' });
    const catalog = { shelves: [shelf({ first: [y2g1], second: [yearless] })] };
    expect(
      termBooksForCourse({ subjectId: SUBJECT, year: 2, forGeneral: true, forLanguages: false }, catalog)
        .second,
    ).toBeNull();
  });
});

describe('orderedBookIds', () => {
  const line = (bookId: string | null) => ({
    bookId,
    titleAr: 'x',
    unitPriceCents: 1,
    quantity: 1,
    forGeneral: null,
    forLanguages: null,
    year: null,
  });

  it('counts every order past the address step and skips unpaid and rejected ones', () => {
    const ids = orderedBookIds([
      { status: 'paid', courseId: null, items: [line('a')] },
      { status: 'delivered', courseId: null, items: [line('b'), line(null)] },
      { status: 'address_only', courseId: null, items: [line('c')] },
      { status: 'rejected', courseId: null, items: [line('d')] },
      { status: 'shipped', courseId: null, items: [line('a')] },
    ]);
    expect([...ids].sort()).toEqual(['a', 'b']);
  });

  describe('legacy course-book orders (bookId null + courseId)', () => {
    const COURSE = '01a0214f-ac2b-7449-843b-5257dd8dbcb4';
    const termBooks = { first: y2l1, second: y2l2 };

    it('count as the course’s term-1 book', () => {
      const ids = orderedBookIds([{ status: 'paid', courseId: COURSE, items: [line(null)] }], {
        id: COURSE,
        termBooks,
      });
      expect([...ids]).toEqual([y2l1.id]);
    });

    it('do not count for another course, unpaid, or with no term-1 book to map to', () => {
      expect(
        orderedBookIds([{ status: 'paid', courseId: 'other', items: [line(null)] }], { id: COURSE, termBooks }).size,
      ).toBe(0);
      expect(
        orderedBookIds([{ status: 'address_only', courseId: COURSE, items: [line(null)] }], {
          id: COURSE,
          termBooks,
        }).size,
      ).toBe(0);
      expect(
        orderedBookIds([{ status: 'paid', courseId: COURSE, items: [line(null)] }], {
          id: COURSE,
          termBooks: { first: null, second: y2l2 },
        }).size,
      ).toBe(0);
      // And without the course at all — the old signature — nothing is guessed.
      expect(orderedBookIds([{ status: 'paid', courseId: COURSE, items: [line(null)] }]).size).toBe(0);
    });
  });
});
