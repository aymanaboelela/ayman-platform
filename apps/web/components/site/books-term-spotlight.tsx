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
 * The «الترم التاني» hero cards at the top of the shop — his stack only (the
 * caller gates on `IS_AYMAN`).
 *
 * One card per YEAR, and the عربي / لغات choice INSIDE it, as two big labelled
 * options with the edition's own cover on each. «يبقى واضح هو بيحتار كتاب
 * عربي ولا لغات ولا أولى ولا تانية»: two near-identical rows on a shelf was
 * exactly the confusion this replaces — the year is the section heading, the
 * edition is a picture you press, and the line under them says the choice back
 * in words before the button does.
 *
 * Driven by the catalogue, not by a list in code: every active `second`-term
 * book with a year is a spotlight row. A year with one edition renders no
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
  const years = [...new Set(books.map((book) => book.year))]
    .filter((year): year is number => year !== null)
    // تانية first: the package is the headline, and it is the year that buys more.
    .sort((a, b) => b - a);

  return (
    <div className="books-spots">
      {years.map((year) => (
        <YearSpot
          key={year}
          year={year}
          editions={books
            .filter((book) => book.year === year)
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

function YearSpot({
  year,
  editions,
  quantities,
  onSetQuantity,
}: {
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
  const [heading, ...restOfTitle] = book.titleAr.split(' — ');
  const items = (book.descriptionAr ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const editionName = (edition: BookCard) => (isLanguages(edition) ? c.languages : c.arabic);

  return (
    <section
      className="books-spot"
      data-year={year}
      id={`book-${book.slug}`}
      aria-label={`${yearName(year)} — ${copy.books.termSecond}`}
    >
      <header className="books-spot__head">
        <span className="books-spot__year">{yearName(year)}</span>
        <h2 className="books-spot__term">{copy.books.termSecond}</h2>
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
          <span className="books-spot__kicker">
            <Sparkles size={14} aria-hidden="true" />
            {c.kicker}
          </span>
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
                    title: heading ?? book.titleAr,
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
