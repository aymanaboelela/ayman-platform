import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { copy } from '@ayman/contracts/copy';
import type { BookCard } from '@ayman/contracts/books';
import { mediaUrl } from '@ayman/ui/branding';
import { formatEGP } from '@/lib/price';
import { editionName, groupByTermYear, isLanguages, termName, yearName, type BookTermGroup } from './book-groups';

const c = copy.books.show;

/**
 * «كتب المنهج» on his landing page — four doors, nothing else.
 *
 * «شراء الكتب أولى أو تانية بكالوريا عربي أو لغات، وقتها يضغط، بدل الدوشة
 * الكتير»: the hero card, contents list and term-1 tiles this used to draw
 * were the shop's job done twice. The landing now asks the only two questions
 * a buyer has — which year, which edition — as one card per YEAR with an
 * «عربي» and a «لغات» button, and each button lands on `/books` with that
 * year's card open on that edition (`YearSpot` reads the hash). Contents,
 * basket and checkout all live there.
 *
 * Each year card holds both terms, term 1 on top and term 2 under it, each
 * with its own pair of edition buttons. Server component: no client JS on
 * the landing's LCP path, the trade `<BooksStrip>` documents.
 */
export function BooksShowcase({
  books,
  title,
  lead,
  ctaLabel,
}: {
  books: readonly BookCard[];
  title: string;
  lead?: string;
  ctaLabel?: string;
}) {
  const groups = groupByTermYear(books);
  /* One card per YEAR holding BOTH terms — «الترم الأول وتحتها الترم
     التاني»: term 1 on top, term 2 under it, each with its own pair of
     edition buttons and price. */
  const years = [...new Set(groups.map((group) => group.year))]
    .sort((a, b) => a - b)
    .map((year) => ({
      year,
      terms: groups
        .filter((group) => group.year === year)
        .sort((a, b) => (a.term === 'first' ? -1 : 1) - (b.term === 'first' ? -1 : 1)),
    }));

  return (
    <section className="site-section books-show" id="books-strip">
      <div className="site-shell">
        <header className="books-show__head">
          <div>
            <h2 className="site-h2">{title}</h2>
            {lead ? <p className="site-lead">{lead}</p> : null}
          </div>
          {ctaLabel ? (
            <Link className="site-btn site-btn--outline books-show__all" href="/books">
              {ctaLabel}
              <ArrowLeft size={16} aria-hidden="true" />
            </Link>
          ) : null}
        </header>

        <div className="books-pick">
          {years.map(({ year, terms }) => (
            <YearDoor key={year} year={year} terms={terms} />
          ))}
        </div>
      </div>
    </section>
  );
}

/** «380 ج» — or «من 150 ج» when the editions are not one price. */
function Price({ editions }: { editions: readonly BookCard[] }) {
  const cents = editions.map((book) => book.priceCents);
  const low = Math.min(...cents);
  return (
    <span className="books-pick__price">
      {Math.max(...cents) > low ? <small>{c.from}</small> : null}
      <bdi>{formatEGP(low)}</bdi>
      <span className="books-pick__unit">{copy.books.currencyShort}</span>
    </span>
  );
}

function YearDoor({ year, terms }: { year: number; terms: BookTermGroup[] }) {
  return (
    <div className="books-pick__year" data-year={year}>
      <span className="books-pick__name">{yearName(year)}</span>
      {terms.map((group) => (
        <div key={group.term} className="books-pick__row" data-term={group.term}>
          <div className="books-pick__head">
            <span className="books-pick__term">
              {group.term === 'second' ? <Sparkles size={13} aria-hidden="true" /> : null}
              {termName(group.term)}
            </span>
            <Price editions={group.editions} />
          </div>
          <div className="books-pick__editions">
            {group.editions.map((book) => (
              <Link
                key={book.id}
                href={`/books#book-${book.slug}`}
                className={`books-pick__edition${isLanguages(book) ? ' is-languages' : ''}`}
                aria-label={`${yearName(year)} — ${termName(group.term)} — ${editionName(book)}`}
              >
                <span className="books-pick__thumb">
                  {book.coverKey ? (
                    <Image src={mediaUrl(book.coverKey)} alt="" fill sizes="5rem" className="books-pick__img" />
                  ) : null}
                </span>
                <span className="books-pick__edition-name">{editionName(book)}</span>
                <ArrowLeft size={18} aria-hidden="true" className="books-pick__arrow" />
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
