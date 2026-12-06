import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { copy } from '@ayman/contracts';
import { formatCopy } from '@ayman/contracts/format';
import type { BookCard, BookCatalog } from '@ayman/contracts/books';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiGet } from '@/lib/api';
import { BooksShop } from './books-shop';

// `BookOrderPanel` (inside the checkout dialog) calls `useRouter` on the
// success path. jsdom has no app-router context, so rendering the dialog
// throws without this.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

// Every browser read fails unless a test says otherwise — the shop only reads
// live when the server handed it empty shelves.
vi.mock('@/lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api')>()),
  apiGet: vi.fn(async () => {
    throw new Error('no API in jsdom');
  }),
}));

// Explicit, as every component test in this repo does it — `vitest.setup.ts`
// registers no automatic cleanup.
afterEach(() => {
  cleanup();
});

const COVER = 'ab/abcdef01-2345-6789-abcd-ef0123456789.webp';

function book(overrides: Partial<BookCard> = {}): BookCard {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    slug: 'programming-y2-ar',
    titleAr: 'كتاب تانية بكالوريا برمجة عربي',
    subtitleAr: null,
    coverKey: COVER,
    descriptionAr: null,
    priceCents: 25000,
    comparePriceCents: null,
    pageCount: null,
    term: 'first',
    /* `null`, not a year: a term book WITH a year is lifted out of the shelf
       into the big per-year card on his stack (`BooksTermSpotlight`, the last
       block in this file), and every test above it is about the shelf card. */
    year: null,
    inStock: true,
    forGeneral: true,
    forLanguages: false,
    // `true` is the catalogue default — every book is advertised until an
    // admin says otherwise. The shop must render it identically either way,
    // which the last test in this file is what proves.
    showOnLanding: true,
    ...overrides,
  };
}

function catalogOf(...books: BookCard[]): BookCatalog {
  return {
    shelves: [
      {
        subjectId: null,
        subjectNameAr: 'البرمجة وعلوم الحاسب',
        subjectSlug: null,
        first: books,
        second: [],
        full: [],
      },
    ],
    /* ⚠️ THREE DIFFERENT rates. A fixture with one flat figure (or free
       delivery) makes every zone agree, and a component that quotes the wrong
       zone then passes every assertion here. */
    shippingCents: 8_000,
    shippingRates: { cairo_giza: 8_000, delta: 10_000, far: 15_000 },
    multiBookDiscountCents: 0,
    total: books.length,
  };
}

const catalog = catalogOf(book());

describe('BooksShop', () => {
  /**
   * The covers are photographs of a printed jacket, stored at 1023×1537, and
   * they went out over `sizes="128px"` — `CourseArt`'s thumbnail default, which
   * this card inherited by asking for `compact` (it wants the CROP). A 128px
   * file stretched across a 20rem track is «الكواليتي وحشة جدا وأنا رافعها فل
   * كواليتي», and nothing about it is visible in a DOM without a layout engine
   * except the attribute itself.
   */
  it('asks for a cover wide enough for the card, not a thumbnail', () => {
    const { container } = render(<BooksShop catalog={catalog} instapay={null} vodafoneCash={null} />);

    const cover = container.querySelector('.book-card__art img');
    expect(cover).not.toBeNull();
    expect(cover?.getAttribute('sizes')).toBe('20rem');
  });

  /**
   * «خليها فوق لأن هي تحت ومستخبية» — the phone basket used to be fixed to the
   * bottom edge, where the assistant's floating button covered its «كمّل الطلب».
   * `position: sticky` only puts it under the header if it is also ABOVE the
   * shelves in the document, so the order is the fix and is asserted here; a
   * CSS-only change would look right in review and still render at the bottom.
   */
  it('puts the phone basket above the shelves once a book is added', () => {
    const { container } = render(<BooksShop catalog={catalog} instapay={null} vodafoneCash={null} />);

    expect(container.querySelector('.books-bar')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: copy.books.add }));

    const bar = container.querySelector('.books-bar');
    const shelves = container.querySelector('.books-layout');
    expect(bar).not.toBeNull();
    expect(shelves).not.toBeNull();
    // `DOCUMENT_POSITION_FOLLOWING` — the shelves come after the bar.
    expect(bar?.compareDocumentPosition(shelves as Node)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });

  /**
   * On a long shelf the reader scans for what they already picked by the card
   * itself, not by the stepper at its foot — so the card says «في الطلب» the
   * moment it is in the basket, and stops saying it when it leaves.
   */
  it('marks a card as in the basket, and unmarks it when it is taken out', () => {
    const { container } = render(<BooksShop catalog={catalog} instapay={null} vodafoneCash={null} />);
    const card = container.querySelector('.book-card');

    expect(card?.classList.contains('book-card--in-cart')).toBe(false);
    expect(screen.queryByText(copy.books.added)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: copy.books.add }));
    expect(card?.classList.contains('book-card--in-cart')).toBe(true);
    expect(screen.getByText(copy.books.added)).toBeTruthy();

    // The stepper's «−» at a quantity of one removes the line. (The basket's
    // own «شيله» carries the same name, so the stepper is found by its box.)
    fireEvent.click(card?.querySelector('.book-stepper__btn') as Element);
    expect(card?.classList.contains('book-card--in-cart')).toBe(false);
    expect(screen.queryByText(copy.books.added)).toBeNull();
  });

  /**
   * The شرح book and the لغات edition of one subject are two rows with nearly
   * the same title, the same generated cover and often the same price. Before
   * this chip the only thing separating them on the shelf was a word inside the
   * title, and getting it wrong costs a student the shipping fee twice.
   *
   * Asserted on the RENDERED WORDS from `copy.stream`, not on a class name: the
   * point is that a reader can tell the two apart, and `<StreamBadge>` is what
   * decides how they read.
   */
  it('labels a book with its stream, so the لغات edition is not the عربي one', () => {
    render(
      <BooksShop
        catalog={catalogOf(book({ forGeneral: false, forLanguages: true }))}
        instapay={null} vodafoneCash={null}
      />
    );

    expect(screen.getByText(copy.stream.languages)).toBeTruthy();
    expect(screen.queryByText(copy.stream.general)).toBeNull();
  });

  /**
   * ⚠️ Placement is not visibility.
   *
   * `showOnLanding` decides whether `<BooksStrip>` may advertise a title on the
   * home page. It says nothing about whether the book is for sale — that is
   * `isActive`, applied by the API before this payload exists. Reading the flag
   * here would be an easy and invisible mistake: the book would vanish from the
   * shop, every `/books#book-{slug}` link ever shared for it would land on a
   * page without it, and no error would be raised anywhere.
   */
  it('sells a book that is not advertised on the landing page', () => {
    const hidden = book({ showOnLanding: false, titleAr: 'كتاب مش في الواجهة' });

    render(<BooksShop catalog={catalogOf(hidden)} instapay={null} vodafoneCash={null} />);

    expect(screen.getByText(hidden.titleAr)).toBeTruthy();
    // Not merely present — buyable. A card rendered with no «ضيفه» on it would
    // pass a text assertion and still be a shop nobody can order from.
    expect(screen.getByRole('button', { name: copy.books.add })).toBeTruthy();
  });

  /**
   * ═══════════════════════════════════════════════════════════════════════
   * ONE total in the checkout dialog, and it is the live one.
   * ═══════════════════════════════════════════════════════════════════════
   *
   * The dialog used to render `<Totals>` — frozen at «من ٢٣٠», the cheapest
   * zone — directly above `<BookOrderPanel>`, which prints its OWN breakdown
   * and re-quotes the moment a governorate is chosen. Pick a وجه-بحري address
   * and the reader got two totals stacked on each other, «من ٢٣٠» and ٢٥٠,
   * with nothing saying which one they would actually pay.
   *
   * ⚠️ The assertion is on the COUNT of «الإجمالي» rows, not on the presence
   * of one. The old code rendered the label twice and every «is the total
   * shown» test passed on it — presence was never the thing that broke.
   */
  it('shows the total once in the checkout dialog, not a frozen copy above the live one', () => {
    render(<BooksShop catalog={catalog} instapay={null} vodafoneCash={null} />);

    fireEvent.click(screen.getByRole('button', { name: copy.books.add }));
    /* «كمّل الطلب» exists twice — the sticky bar for a phone and the aside for a
       desktop. Either opens the same dialog. */
    fireEvent.click(screen.getAllByRole('button', { name: copy.books.checkout })[0]!);

    expect(screen.getAllByText(copy.books.total)).toHaveLength(1);
  });
});

/**
 * «قسم الكتب مش بيحمّل، بيقول مفيش، ولما أعمل ريفرش بتظهر». The server's
 * catalogue is a `'use cache'` entry that holds EMPTY shelves for minutes after
 * a build or an API restart. Empty from the server is a question, not an answer.
 */
describe('BooksShop — empty shelves from the server', () => {
  const EMPTY: BookCatalog = { ...catalogOf(), shelves: [], total: 0 };

  it('re-reads the catalogue live and shows the books the cache lost', async () => {
    vi.mocked(apiGet).mockResolvedValueOnce(catalog);
    render(<BooksShop catalog={EMPTY} instapay={null} vodafoneCash={null} />);
    expect(await screen.findByText(book().titleAr)).toBeTruthy();
    expect(screen.queryByText(copy.books.empty)).toBeNull();
    expect(apiGet).toHaveBeenCalledWith('/api/books', expect.anything());
  });

  it('shows «لسه مفيش كتب» only once the API agrees', async () => {
    vi.mocked(apiGet).mockResolvedValueOnce(EMPTY);
    render(<BooksShop catalog={EMPTY} instapay={null} vodafoneCash={null} />);
    expect(await screen.findByText(copy.books.empty)).toBeTruthy();
  });

  it('does not re-read a catalogue that already has books', () => {
    vi.mocked(apiGet).mockClear();
    render(<BooksShop catalog={catalog} instapay={null} vodafoneCash={null} />);
    expect(apiGet).not.toHaveBeenCalledWith('/api/books', expect.anything());
  });
});

/**
 * «كبّر السكشن ده يبقى شبه اللي فوق ويبقى مكتوب فيها أولى ولا تانية»: on his
 * stack a term book with a year leaves the shelf for ONE card per year, with
 * عربي/لغات as a choice inside it — never two near-identical shelf cards.
 */
describe('BooksShop — per-year cards', () => {
  const arabic = book({
    id: '22222222-2222-4222-8222-222222222222',
    slug: 'programming-y1-ar',
    titleAr: 'كتاب أولى بكالوريا برمجة عربي',
    year: 1,
  });
  const languages = book({
    id: '33333333-3333-4333-8333-333333333333',
    slug: 'programming-y1-en',
    titleAr: 'كتاب أولى بكالوريا برمجة لغات',
    year: 1,
    forGeneral: false,
    forLanguages: true,
  });

  it('draws both editions of a year as one card, headed by the year and the term', () => {
    const { container } = render(
      <BooksShop catalog={catalogOf(arabic, languages)} instapay={null} vodafoneCash={null} />,
    );

    const cards = container.querySelectorAll('.books-spot');
    expect(cards).toHaveLength(1);
    expect(cards[0]!.getAttribute('data-term')).toBe('first');
    expect(cards[0]!.textContent).toContain(copy.catalog.yearChip[1].alt);
    expect(cards[0]!.textContent).toContain(copy.books.termFirst);
    // The heading is what the editions share — the edition word is the picker's.
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('كتاب أولى بكالوريا برمجة');
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    // …and nothing left behind on a shelf to be bought twice.
    expect(container.querySelector('.books-shelf')).toBeNull();
  });

  it('adds the edition that is picked', () => {
    render(<BooksShop catalog={catalogOf(arabic, languages)} instapay={null} vodafoneCash={null} />);

    fireEvent.click(screen.getByRole('radio', { name: new RegExp(copy.books.spot.languages) }));
    fireEvent.click(
      screen.getByRole('button', {
        name: formatCopy(copy.books.spot.addCta, { edition: copy.books.spot.languages }),
      }),
    );

    expect(screen.getByRole('radio', { name: new RegExp(copy.books.spot.languages) }).textContent).toContain(
      copy.books.added,
    );
  });
});

/**
 * «اللي يشتري أكتر من كتاب هيتعمله خصم ٥٠» with «السعر بالشحن»: the basket
 * shows the discount row once there are two copies, and a shipping row that
 * says it is included rather than «على حسب المحافظة».
 */
describe('BooksShop — multi-book discount, shipping included', () => {
  it('takes the discount off from the second copy, and only once', () => {
    const shop = {
      ...catalogOf(book({ priceCents: 28_000 })),
      shippingRates: { cairo_giza: 0, delta: 0, far: 0 },
      multiBookDiscountCents: 5_000,
    };
    const { container } = render(<BooksShop catalog={shop} instapay={null} vodafoneCash={null} />);

    fireEvent.click(screen.getByRole('button', { name: copy.books.add }));
    expect(container.querySelector('.books-cart__row--discount')).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: copy.books.add })[0]!);
    const discount = container.querySelector('.books-cart__row--discount');
    expect(discount?.textContent).toContain('50');
    expect(screen.getAllByText(copy.books.shippingIncluded).length).toBeGreaterThan(0);
    // 2 × 280 − 50, and no «من» floor when delivery is in the price.
    const total = container.querySelector('.books-cart__row--total')!;
    expect(total.textContent).toContain('510');
    expect(total.textContent).not.toContain('من');
  });
});
