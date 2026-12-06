import { copy } from '@ayman/contracts/copy';
import type { BookCard } from '@ayman/contracts/books';

/**
 * How his shop groups books into «a year in a term, in one or two editions» —
 * shared by the shop's per-year cards (`BooksTermSpotlight`, a client
 * component) and the landing page's books section (`BooksShowcase`, a server
 * one). Plain functions in a plain module: a helper exported from a
 * `'use client'` file is a client reference on the server and cannot be called
 * there.
 */

export type BookTermGroup = {
  term: 'first' | 'second';
  year: number;
  /** عربي before لغات, whatever order the admin sorted them in. */
  editions: BookCard[];
};

/** A لغات-only edition. A book flagged for both streams is not «لغات». */
export function isLanguages(book: BookCard): boolean {
  return book.forLanguages && !book.forGeneral;
}

export function editionName(book: BookCard): string {
  return isLanguages(book) ? copy.books.spot.languages : copy.books.spot.arabic;
}

export function yearName(year: number): string {
  return (copy.catalog.yearChip[year as 1 | 2 | 3] ?? copy.catalog.yearChip[3]).alt;
}

export function termName(term: 'first' | 'second'): string {
  return term === 'second' ? copy.books.termSecond : copy.books.termFirst;
}

/**
 * The new term first, then the one already on sale; inside a term, تانية
 * before أولى — it is the year that buys more. A `full`-year book or one with
 * no year is not a group: it stays wherever the caller shows the rest.
 */
export function groupByTermYear(books: readonly BookCard[]): BookTermGroup[] {
  return (['second', 'first'] as const).flatMap((term) =>
    [...new Set(books.filter((book) => book.term === term).map((book) => book.year))]
      .filter((year): year is number => year !== null)
      .sort((a, b) => b - a)
      .map((year) => ({
        term,
        year,
        editions: books
          .filter((book) => book.term === term && book.year === year)
          .sort((a, b) => Number(isLanguages(a)) - Number(isLanguages(b))),
      })),
  );
}

/**
 * The heading a group's editions share. The term-2 rows are titled
 * «باكدج الترم التاني — تانية بكالوريا عربي» and split cleanly on « — »; the
 * term-1 rows predate that and read «كتاب أولى بكالوريا برمجة عربي», so the
 * heading is the words every edition's title starts with — never the
 * edition's own «عربي»/«لغات», which is the picker's job.
 */
export function sharedHeading(editions: readonly BookCard[]): string {
  const heads = editions.map((book) => book.titleAr.split(' — ')[0] ?? book.titleAr);
  const [first, ...rest] = heads.map((head) => head.split(' '));
  if (!first) return '';
  const shared: string[] = [];
  for (const [i, word] of first.entries()) {
    if (!rest.every((words) => words[i] === word)) break;
    shared.push(word);
  }
  return shared.length > 0 ? shared.join(' ') : first.join(' ');
}

/** `descriptionAr`, one line per item — «الباكدج فيه إيه». */
export function contentLines(book: BookCard): string[] {
  return (book.descriptionAr ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

/** The QR bank is the free extra — the one contents line with its own colour. */
export function isFreeLine(line: string): boolean {
  return /QR/i.test(line);
}
