import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { copy } from '@ayman/contracts/copy';
import type { BookCard } from '@ayman/contracts/books';
import { mediaUrl } from '@ayman/ui/branding';
import { formatEGP } from '@/lib/price';
import {
  contentLines,
  editionName,
  groupByTermYear,
  isFreeLine,
  sharedHeading,
  termName,
  yearName,
  type BookTermGroup,
} from './book-groups';

const c = copy.books.show;

/**
 * «كتب المنهج» on his landing page — the shop's own look, without the basket.
 *
 * «دي عاوزين نظبط بقى الشكل كامل»: the strip was four identical cover cards
 * in catalogue order, which put «كتاب تانية بكالوريا برمجة عربي» beside
 * «… لغات» and «أولى …» with nothing but one word to tell them apart — and,
 * once term 2 went on sale, would have buried the package under four term-1
 * covers. This draws the catalogue the way `/books` now does:
 *
 *  - the new term on top: the biggest term-2 group as a wide hero (product
 *    shot, contents, price), the other term-2 years as tall cards beside it;
 *  - the term already on sale below: one tile per YEAR, its عربي and لغات
 *    covers side by side under the year — the edition is a label on a cover,
 *    never a second card that looks like the first.
 *
 * Every card is one link to `/books#book-{slug}`, the shop scrolled to that
 * year's card, where the edition picker, the basket and the checkout live.
 * Server component: no basket, no client JS on the landing's LCP path — the
 * same trade `<BooksStrip>` documents.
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
  const second = groups.filter((group) => group.term === 'second');
  const first = groups.filter((group) => group.term === 'first');
  const [hero, ...sides] = second;

  return (
    <section className="site-section books-show" id="books-strip">
      <div className="site-shell">
        <header className="books-show__head">
          <div>
            <h2 className="site-h2">{title}</h2>
            {lead ? <p className="site-lead">{lead}</p> : null}
          </div>
          {ctaLabel ? (
            <Link className="site-btn site-btn--solid books-show__all" href="/books">
              {ctaLabel}
              <ArrowLeft size={16} aria-hidden="true" />
            </Link>
          ) : null}
        </header>

        {hero ? (
          <div className="books-show__term">
            <p className="books-show__label">
              <span className="books-show__label-new">
                <Sparkles size={14} aria-hidden="true" />
                {c.newTerm}
              </span>
            </p>
            <div className={`books-show__new${sides.length > 0 ? ' has-side' : ''}`}>
              <HeroCard group={hero} />
              {sides.map((group) => (
                <SideCard key={group.year} group={group} />
              ))}
            </div>
          </div>
        ) : null}

        {first.length > 0 ? (
          <div className="books-show__term">
            <p className="books-show__label">
              {termName('first')}
              <small>{c.firstTermHint}</small>
            </p>
            <div className="books-show__years">
              {first.map((group) => (
                <YearTile key={group.year} group={group} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function href(group: BookTermGroup): string {
  return `/books#book-${group.editions[0]?.slug ?? ''}`;
}

/** «380 ج» — or «من 150 ج» when the editions are not one price. */
function Price({ editions }: { editions: readonly BookCard[] }) {
  const cents = editions.map((book) => book.priceCents);
  const low = Math.min(...cents);
  return (
    <span className="books-show__price">
      {Math.max(...cents) > low ? <small>{c.from}</small> : null}
      <bdi>{formatEGP(low)}</bdi>
      <span className="books-show__unit">{copy.books.currencyShort}</span>
    </span>
  );
}

/** «عربي · لغات» — which editions this year comes in, as chips. */
function Editions({ editions }: { editions: readonly BookCard[] }) {
  return (
    <span className="books-show__editions">
      {editions.map((book) => (
        <span key={book.id} className="books-show__edition">
          {editionName(book)}
        </span>
      ))}
    </span>
  );
}

function HeroCard({ group }: { group: BookTermGroup }) {
  const lead = group.editions[0]!;
  const items = contentLines(lead);
  return (
    <Link href={href(group)} className="books-show__hero" data-year={group.year}>
      <span className="books-show__shot">
        {lead.coverKey ? (
          <Image
            src={mediaUrl(lead.coverKey)}
            alt={lead.titleAr}
            fill
            sizes="(min-width: 64rem) 24rem, 90vw"
            className="books-show__img"
          />
        ) : null}
      </span>
      <span className="books-show__body">
        <span className="books-show__year">{yearName(group.year)}</span>
        <span className="books-show__title">{sharedHeading(group.editions)}</span>
        {lead.subtitleAr ? <span className="books-show__lead">{lead.subtitleAr}</span> : null}
        {items.length > 0 ? (
          <span className="books-show__items">
            {items.map((item) => (
              <span key={item} className={isFreeLine(item) ? 'is-free' : undefined}>
                {item}
                {isFreeLine(item) ? <em>{copy.books.shippingFree}</em> : null}
              </span>
            ))}
          </span>
        ) : null}
        <span className="books-show__foot">
          <Price editions={group.editions} />
          <Editions editions={group.editions} />
        </span>
        <span className="books-show__cta">
          {c.orderCta}
          <ArrowLeft size={17} aria-hidden="true" />
        </span>
      </span>
    </Link>
  );
}

function SideCard({ group }: { group: BookTermGroup }) {
  const lead = group.editions[0]!;
  return (
    <Link href={href(group)} className="books-show__side" data-year={group.year}>
      <span className="books-show__shot books-show__shot--side">
        {lead.coverKey ? (
          <Image
            src={mediaUrl(lead.coverKey)}
            alt={lead.titleAr}
            fill
            sizes="(min-width: 64rem) 18rem, 90vw"
            className="books-show__img"
          />
        ) : null}
      </span>
      <span className="books-show__body">
        <span className="books-show__year">{yearName(group.year)}</span>
        <span className="books-show__title books-show__title--side">{sharedHeading(group.editions)}</span>
        {lead.subtitleAr ? <span className="books-show__lead">{lead.subtitleAr}</span> : null}
        <span className="books-show__foot">
          <Price editions={group.editions} />
          <Editions editions={group.editions} />
        </span>
        <span className="books-show__cta">
          {c.orderCta}
          <ArrowLeft size={17} aria-hidden="true" />
        </span>
      </span>
    </Link>
  );
}

function YearTile({ group }: { group: BookTermGroup }) {
  return (
    <Link href={href(group)} className="books-show__tile" data-year={group.year}>
      <span className="books-show__tile-head">
        <span className="books-show__year">{yearName(group.year)}</span>
        <span className="books-show__tile-term">{termName(group.term)}</span>
      </span>
      <span className="books-show__covers">
        {group.editions.map((book) => (
          <span key={book.id} className="books-show__cover">
            <span className="books-show__cover-art">
              {book.coverKey ? (
                <Image
                  src={mediaUrl(book.coverKey)}
                  alt={book.titleAr}
                  fill
                  sizes="(min-width: 64rem) 11rem, 40vw"
                  className="books-show__img"
                />
              ) : null}
            </span>
            <span className="books-show__cover-tag">{editionName(book)}</span>
          </span>
        ))}
      </span>
      <span className="books-show__tile-title">{sharedHeading(group.editions)}</span>
      <span className="books-show__foot">
        <Price editions={group.editions} />
        <span className="books-show__cta books-show__cta--quiet">
          {c.orderCta}
          <ArrowLeft size={16} aria-hidden="true" />
        </span>
      </span>
    </Link>
  );
}
