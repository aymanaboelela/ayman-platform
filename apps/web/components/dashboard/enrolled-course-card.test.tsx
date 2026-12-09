import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { copy, type EnrolledCourse } from '@ayman/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { EnrolledCourseCard } from './enrolled-course-card';

// Explicit, as every component test in this repo does it — `vitest.setup.ts`
// registers no automatic cleanup, so without this each `render` leaves its
// tree in the document and `getByText` starts finding two of everything.
afterEach(() => {
  cleanup();
});

const base: EnrolledCourse = {
  id: '0198c3a2-0000-7000-8000-000000000001',
  slug: 'cs-y2',
  title: 'البرمجة وعلوم الحاسب',
  coverKey: null,
  subjectNameAr: 'البرمجة', whatsappGroupUrl: null,
  contentComplete: false,
  published: true,
  progressPercent: 40,
  completedLessons: 2,
  totalLessons: 5,
  lastLessonId: '0198c3a2-0000-7000-8000-000000000002',
  subscriptionValidUntil: null,
  comingSoonNote: null,
  scheduleNote: null,
  bookTitle: null,
  bookPriceCents: null,
};

/**
 * `EnrolledCourseCard`'s own «اطلب الكتاب» CTA — the dashboard-side entry
 * point into the SAME `BookOrderButton`/`BookOrderPanel` flow the public
 * course page already ships, for a student who is already enrolled and may
 * never visit that page again. Gated on the exact pair the public page
 * already uses (`bookTitle`/`bookPriceCents` both non-null), and additionally
 * hidden while the course is closed — `BookOrdersService.create` 404s on
 * anything but a published course, so showing the button there would only
 * ever fail.
 */
describe('EnrolledCourseCard — book CTA', () => {
  it('shows no book CTA when the course has no book configured', () => {
    render(<EnrolledCourseCard course={base} shippingRates={{ cairo_giza: 8_000, delta: 10_000, far: 15_000 }}
        instapay="+201021196367" vodafoneCash="+201555555555" />);
    expect(screen.queryByRole('button', { name: new RegExp(copy.bookOrder.cta) })).not.toBeInTheDocument();
  });

  it('shows the book CTA when the course has a book configured', () => {
    render(
      <EnrolledCourseCard
        course={{ ...base, bookTitle: 'كتاب البرمجة', bookPriceCents: 25000 }}
        shippingRates={{ cairo_giza: 8_000, delta: 10_000, far: 15_000 }}
        instapay="+201021196367" vodafoneCash="+201555555555"
      />,
    );
    expect(screen.getByRole('button', { name: new RegExp(copy.bookOrder.cta) })).toBeInTheDocument();
  });

  it('hides the book CTA on a closed course even with a book configured', () => {
    // A course the instructor took down to edit — `BookOrdersService.create`
    // 404s on anything but a published course, so a button here would only
    // ever fail.
    render(
      <EnrolledCourseCard
        course={{ ...base, published: false, bookTitle: 'كتاب البرمجة', bookPriceCents: 25000 }}
        shippingRates={{ cairo_giza: 8_000, delta: 10_000, far: 15_000 }}
        instapay="+201021196367" vodafoneCash="+201555555555"
      />,
    );
    expect(screen.queryByRole('button', { name: new RegExp(copy.bookOrder.cta) })).not.toBeInTheDocument();
  });
});

/**
 * The term-book picker (2026-12-09): when «قسم الكتب» has BOTH a term-1 and a
 * term-2 book for the course, «اطلب الكتاب» asks which — one or both — before
 * the order. Anything less than the pair keeps the old button.
 */
describe('EnrolledCourseCard — term-book picker', () => {
  const rates = { cairo_giza: 0, delta: 0, far: 0 };
  const card = (over: Partial<import('@ayman/contracts/books').BookCard>) => ({
    id: '00000000-0000-4000-8000-000000000001',
    slug: 'b1',
    titleAr: 'كتاب أولى',
    subtitleAr: null,
    coverKey: null,
    descriptionAr: null,
    priceCents: 28_000,
    comparePriceCents: null,
    pageCount: null,
    term: 'first' as const,
    year: 2,
    inStock: true,
    forGeneral: true,
    forLanguages: false,
    showOnLanding: true,
    ...over,
  });
  const first = card({});
  const second = card({
    id: '00000000-0000-4000-8000-000000000002',
    slug: 'b2',
    titleAr: 'باكدج الترم التاني',
    priceCents: 48_000,
    term: 'second',
  });

  it('opens the picker with both books when the pair exists — even with no legacy book', () => {
    render(
      <EnrolledCourseCard
        course={base}
        shippingRates={rates}
        instapay={null}
        vodafoneCash={null}
        termBooks={{ first, second }}
        orderedBookIds={[second.id]}
        multiBookDiscountCents={5_000}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: copy.bookOrder.cta }));
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes).toHaveLength(2);
    expect(screen.getByText(copy.bookOrder.picker.termFirst)).toBeInTheDocument();
    expect(screen.getByText(copy.bookOrder.picker.termSecond)).toBeInTheDocument();
    // «اتطلب قبل كده» on the one already ordered, and it stays selectable.
    expect(screen.getAllByText(copy.bookOrder.picker.orderedBefore)).toHaveLength(1);
    // Nothing preselected — the next step is closed until a book is picked.
    const next = screen.getByRole('button', { name: copy.bookOrder.picker.next });
    expect(next).toBeDisabled();

    fireEvent.click(boxes[0]!);
    fireEvent.click(boxes[1]!);
    expect(next).toBeEnabled();
    // Both picked → the multi-book discount is quoted.
    expect(screen.getByText(/خصم/)).toBeInTheDocument();
  });

  it('keeps the old single-book button when only one term has a book', () => {
    render(
      <EnrolledCourseCard
        course={{ ...base, bookTitle: 'كتاب البرمجة', bookPriceCents: 25000 }}
        shippingRates={rates}
        instapay={null}
        vodafoneCash={null}
        termBooks={{ first, second: null }}
      />,
    );
    // The legacy `BookOrderButton` — same label, no picker behind it.
    expect(screen.getByRole('button', { name: copy.bookOrder.cta })).toBeInTheDocument();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('drops the picker when the admin took the book off the course (bookHidden)', () => {
    // With the legacy book still configured: the old button, no picker.
    render(
      <EnrolledCourseCard
        course={{ ...base, bookHidden: true, bookTitle: 'كتاب البرمجة', bookPriceCents: 25000 }}
        shippingRates={rates}
        instapay={null}
        vodafoneCash={null}
        termBooks={{ first, second }}
      />,
    );
    // The legacy `BookOrderButton` (its dialog needs the app router, so it is
    // not opened here) — and the picker's trigger is not on the card.
    expect(screen.getAllByRole('button', { name: copy.bookOrder.cta })).toHaveLength(1);
    expect(document.querySelector('[data-book-picker]')).toBeNull();
    cleanup();

    // Without one (the API nulls the pair for a hidden book): no button at all.
    render(
      <EnrolledCourseCard
        course={{ ...base, bookHidden: true }}
        shippingRates={rates}
        instapay={null}
        vodafoneCash={null}
        termBooks={{ first, second }}
      />,
    );
    expect(screen.queryByRole('button', { name: copy.bookOrder.cta })).not.toBeInTheDocument();
  });

  it('drops the picker when both term books are out of stock — no dead end', () => {
    render(
      <EnrolledCourseCard
        course={base}
        shippingRates={rates}
        instapay={null}
        vodafoneCash={null}
        termBooks={{ first: { ...first, inStock: false }, second: { ...second, inStock: false } }}
      />,
    );
    expect(screen.queryByRole('button', { name: copy.bookOrder.cta })).not.toBeInTheDocument();
  });

  it('keeps the picker when one of the two is in stock, the other marked sold out', () => {
    render(
      <EnrolledCourseCard
        course={base}
        shippingRates={rates}
        instapay={null}
        vodafoneCash={null}
        termBooks={{ first: { ...first, inStock: false }, second }}
      />,
    );
    expect(document.querySelector('[data-book-picker]')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: copy.bookOrder.cta }));
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes[0]).toBeDisabled();
    expect(boxes[1]).toBeEnabled();
    expect(screen.getByText(copy.books.outOfStock)).toBeInTheDocument();
  });

  it('shows no button when only one term book exists and the course has no book', () => {
    render(
      <EnrolledCourseCard
        course={base}
        shippingRates={rates}
        instapay={null}
        vodafoneCash={null}
        termBooks={{ first: null, second }}
      />,
    );
    expect(screen.queryByRole('button', { name: copy.bookOrder.cta })).not.toBeInTheDocument();
  });
});
