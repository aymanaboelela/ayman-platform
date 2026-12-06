'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Check, Minus, Plus, Sparkles } from 'lucide-react';
import { copy } from '@ayman/contracts/copy';
import { formatCopy } from '@ayman/contracts/format';
import { MAX_BOOK_QUANTITY, type BookCard } from '@ayman/contracts/books';
import { mediaUrl } from '@ayman/ui/branding';
import { formatEGP } from '@/lib/price';

const c = copy.books.spot;

/**
 * The big per-year cards of the shop — «الترم التاني» first, then the term-1
 * books in the same card («كبّر السكشن ده يبقى شبه اللي فوق») — his stack only
 * (the caller gates on `IS_AYMAN`).
 *
 * One card per YEAR, and the عربي / لغات choice INSIDE it, as two big labelled
 * options with the edition's own cover on each. «يبقى واضح هو بيحتار كتاب
 * عربي ولا لغات ولا أولى ولا تانية»: two near-identical rows on a shelf was
 * exactly the confusion this replaces — the year is the section heading, the
 * edition is a picture you press, and the line under them says the choice back
 * in words before the button does.
 *
 * Driven by the catalogue, not by a list in code: every active `first` or
 * `second`-term book with a year is a spotlight row (a `full`-year book stays
 * on the shelf). A year with one edition renders no
 * picker; a book that is BOTH عام and لغات is a single edition. The contents
 * list is `descriptionAr`, one line per item, so «الباكدج فيه إيه» is edited in
 * the admin book form like every other word on the card.
 */
export function BooksTermSpotlight({
  books,
  quantities,
  onSetQuantity,
}: {
  books: readonly BookCard[];
  quantities: Record<string, number>;
  onSetQuantity: (bookId: string, next: number) => void;
}) {
  /* The new term first, then the one already on sale: «الترم التاني» is the
     headline, and the term-1 books follow in the SAME big card so the page
     reads as one shop, not a hero stuck on top of a different store. Inside a
     term, تانية before أولى: it is the year that buys more. */
  const groups = (['second', 'first'] as const).flatMap((term) =>
    [...new Set(books.filter((book) => book.term === term).map((book) => book.year))]
      .filter((year): year is number => year !== null)
      .sort((a, b) => b - a)
      .map((year) => ({ term, year })),
  );

  return (
    <div className="books-spots">
      {groups.map(({ term, year }) => (
        <YearSpot
          key={`${term}-${year}`}
          term={term}
          year={year}
          editions={books
            .filter((book) => book.term === term && book.year === year)
            // عربي before لغات, whatever order the admin sorted them in.
            .sort((a, b) => Number(isLanguages(a)) - Number(isLanguages(b)))}
          quantities={quantities}
          onSetQuantity={onSetQuantity}
        />
      ))}
    </div>
  );
}

/** A لغات-only edition. A book flagged for both streams is not «لغات». */
function isLanguages(book: BookCard): boolean {
  return book.forLanguages && !book.forGeneral;
}

function yearName(year: number): string {
  return (copy.catalog.yearChip[year as 1 | 2 | 3] ?? copy.catalog.yearChip[3]).alt;
}

/**
 * The card's heading, shared by its editions. The term-2 rows are titled
 * «باكدج الترم التاني — تانية بكالوريا عربي» and split cleanly on « — »; the
 * term-1 rows predate that and read «كتاب أولى بكالوريا برمجة عربي», so the
 * heading is the words every edition's title starts with — never the
 * edition's own «عربي»/«لغات», which is the picker's job.
 */
function sharedHeading(editions: readonly BookCard[]): string {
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

function YearSpot({
  term,
  year,
  editions,
  quantities,
  onSetQuantity,
}: {
  term: 'first' | 'second';
  year: number;
  editions: BookCard[];
  quantities: Record<string, number>;
  onSetQuantity: (bookId: string, next: number) => void;
}) {
  /* The edition already in the basket wins the first render, so a student who
     added the لغات package and scrolled back does not find عربي selected. */
  const [pickedId, setPickedId] = useState(
    () => editions.find((book) => (quantities[book.id] ?? 0) > 0)?.id ?? editions[0]?.id,
  );
  const book = editions.find((candidate) => candidate.id === pickedId) ?? editions[0];
  if (!book) return null;

  const quantity = quantities[book.id] ?? 0;
  const [, ...restOfTitle] = book.titleAr.split(' — ');
  const heading = sharedHeading(editions);
  const termName = term === 'second' ? copy.books.termSecond : copy.books.termFirst;
  const items = (book.descriptionAr ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const editionName = (edition: BookCard) => (isLanguages(edition) ? c.languages : c.arabic);

  return (
    <section
      className="books-spot"
      data-year={year}
      data-term={term}
      id={`book-${book.slug}`}
      aria-label={`${yearName(year)} — ${termName}`}
    >
      <header className="books-spot__head">
        <span className="books-spot__year">{yearName(year)}</span>
        <h2 className="books-spot__term">{termName}</h2>
      </header>

      <div className="books-spot__card">
        <div className="books-spot__media">
          {book.coverKey ? (
            <Image
              src={mediaUrl(book.coverKey)}
              alt={book.titleAr}
              fill
              sizes="(min-width: 1024px) 28rem, 92vw"
              className="books-spot__img"
            />
          ) : null}
        </div>

        <div className="books-spot__body">
          {term === 'second' ? (
            <span className="books-spot__kicker">
              <Sparkles size={14} aria-hidden="true" />
              {c.kicker}
            </span>
          ) : (
            <span className="books-spot__kicker">
              {formatCopy(c.kickerFirst, { year: yearName(year) })}
            </span>
          )}
          <h3 className="books-spot__title">{heading}</h3>
          {book.subtitleAr ? <p className="books-spot__lead">{book.subtitleAr}</p> : null}

          {editions.length > 1 ? (
            <>
              <p className="books-spot__step">
                <span aria-hidden="true">
                  <Check size={13} />
                </span>
                {c.edition}
              </p>
              <div className="books-spot__editions" role="radiogroup" aria-label={c.edition}>
                {editions.map((edition) => {
                  const on = edition.id === book.id;
                  return (
                    <button
                      key={edition.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={`books-spot__edition${on ? ' is-on' : ''}${isLanguages(edition) ? ' is-languages' : ''}`}
                      onClick={() => setPickedId(edition.id)}
                    >
                      {edition.coverKey ? (
                        <span className="books-spot__thumb">
                          <Image src={mediaUrl(edition.coverKey)} alt="" fill sizes="4rem" />
                        </span>
                      ) : null}
                      <span className="books-spot__edition-text">
                        <b>{editionName(edition)}</b>
                        <small>{isLanguages(edition) ? c.languagesHint : c.arabicHint}</small>
                      </span>
                      {(quantities[edition.id] ?? 0) > 0 ? (
                        <span className="books-spot__in-cart">{copy.books.added}</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              <p className="books-spot__chosen">
                {c.chosen}{' '}
                <b>
                  {formatCopy(c.chosenValue, {
                    title: heading,
                    year: yearName(year),
                    edition: editionName(book),
                  })}
                </b>
              </p>
            </>
          ) : restOfTitle.length > 0 ? (
            <p className="books-spot__chosen">
              <b>{restOfTitle.join(' — ')}</b>
            </p>
          ) : null}

          {items.length > 0 ? (
            <ul className="books-spot__items" aria-label={c.contents}>
              {items.map((item) => {
                // The QR bank is the free extra — the one line that gets its own colour.
                const free = /QR/i.test(item);
                return (
                  <li key={item} className={free ? 'is-free' : undefined}>
                    <span>{item}</span>
                    {free ? <em>{copy.books.shippingFree}</em> : null}
                  </li>
                );
              })}
            </ul>
          ) : null}

          <div className="books-spot__buy">
            <span className="books-spot__price">
              <bdi>{formatEGP(book.priceCents)}</bdi>{' '}
              <span className="books-money__unit">{copy.books.currencyShort}</span>
              {book.comparePriceCents !== null ? (
                <s className="books-spot__was">
                  <bdi>{formatEGP(book.comparePriceCents)}</bdi>
                </s>
              ) : null}
            </span>
            {!book.inStock ? (
              <button type="button" className="books-spot__cta" disabled>
                {copy.books.outOfStock}
              </button>
            ) : quantity === 0 ? (
              <button
                type="button"
                className="books-spot__cta"
                onClick={() => onSetQuantity(book.id, 1)}
              >
                <Plus size={17} aria-hidden="true" />
                {formatCopy(c.addCta, { edition: editionName(book) })}
              </button>
            ) : (
              <div className="book-stepper books-spot__stepper">
                <button
                  type="button"
                  className="book-stepper__btn"
                  onClick={() => onSetQuantity(book.id, quantity - 1)}
                  aria-label={copy.books.remove}
                >
                  <Minus size={16} aria-hidden="true" />
                </button>
                <span className="book-stepper__count" aria-live="off">
                  {quantity}
                </span>
                <button
                  type="button"
                  className="book-stepper__btn"
                  onClick={() => onSetQuantity(book.id, quantity + 1)}
                  disabled={quantity >= MAX_BOOK_QUANTITY}
                  aria-label={copy.books.add}
                >
                  <Plus size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
