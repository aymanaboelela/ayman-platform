import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { copy } from '@ayman/contracts';
import type { BookCard } from '@ayman/contracts/books';
import { CourseBookPicker } from './course-book-picker';

/*
 * The real `BookOrderPanel` fetches the taxonomy and settings on mount; what
 * this file tests is the picker's side of the hand-off — which callback ends
 * the flow and what it does — so the panel is a stub exposing its two exits.
 */
const panelProps = vi.fn();
vi.mock('@/components/site/book-order-panel', () => ({
  BookOrderPanel: (props: {
    onCancel: () => void;
    onDone?: () => void;
    storageScope?: string;
    itemsCents: number;
    discountCents?: number;
  }) => {
    panelProps(props);
    return (
      <div data-testid="panel">
        <button type="button" onClick={props.onCancel}>
          stub-back
        </button>
        <button type="button" onClick={props.onDone}>
          stub-done
        </button>
      </div>
    );
  },
}));

afterEach(() => {
  cleanup();
  panelProps.mockClear();
});

const COURSE = '01a0214f-ac2b-7449-843b-5257dd8dbcb4';
const card = (over: Partial<BookCard>): BookCard => ({
  id: '00000000-0000-4000-8000-000000000001',
  slug: 'b1',
  titleAr: 'كتاب الترم الأول',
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
});
const first = card({});
const second = card({ id: '00000000-0000-4000-8000-000000000002', slug: 'b2', term: 'second', priceCents: 48_000 });

function renderPicker(over: Partial<Parameters<typeof CourseBookPicker>[0]> = {}) {
  render(
    <CourseBookPicker
      courseId={COURSE}
      books={[first, second]}
      subjectNameAr="البرمجة"
      orderedBookIds={[]}
      shippingRates={{ cairo_giza: 0, delta: 0, far: 0 }}
      multiBookDiscountCents={5_000}
      instapay={null}
      vodafoneCash={null}
      {...over}
    />,
  );
}

const openAndPickBoth = () => {
  fireEvent.click(screen.getByRole('button', { name: copy.bookOrder.cta }));
  const boxes = screen.getAllByRole('checkbox');
  fireEvent.click(boxes[0]!);
  fireEvent.click(boxes[1]!);
};

describe('CourseBookPicker', () => {
  it('«تم» after the order closes the dialog and clears the ticks — no armed second order', () => {
    renderPicker();
    openAndPickBoth();
    fireEvent.click(screen.getByRole('button', { name: copy.bookOrder.picker.next }));
    fireEvent.click(screen.getByRole('button', { name: 'stub-done' }));

    expect(screen.queryByTestId('panel')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();

    // Reopened: back at the choice, nothing ticked, «نكمّل» closed.
    fireEvent.click(screen.getByRole('button', { name: copy.bookOrder.cta }));
    for (const box of screen.getAllByRole('checkbox')) expect(box).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('button', { name: copy.bookOrder.picker.next })).toBeDisabled();
  });

  it('«رجوع» on the address step goes back to the choice with it kept', () => {
    renderPicker();
    openAndPickBoth();
    fireEvent.click(screen.getByRole('button', { name: copy.bookOrder.picker.next }));
    fireEvent.click(screen.getByRole('button', { name: 'stub-back' }));

    const boxes = screen.getAllByRole('checkbox');
    expect(boxes).toHaveLength(2);
    for (const box of boxes) expect(box).toHaveAttribute('aria-checked', 'true');
  });

  it('keeps its in-progress order under its own per-course scope, not the shop basket’s', () => {
    renderPicker();
    openAndPickBoth();
    fireEvent.click(screen.getByRole('button', { name: copy.bookOrder.picker.next }));
    expect(panelProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ storageScope: `course-books:${COURSE}` }),
    );
  });

  it('clamps the total the way the API does when the discount outweighs the books', () => {
    renderPicker({
      books: [card({ priceCents: 3_000 }), { ...second, priceCents: 3_000 }],
      multiBookDiscountCents: 10_000,
    });
    openAndPickBoth();
    // 30 + 30 with a 100 discount → 0, never −40.
    expect(document.querySelector('.bco-total__value')?.textContent).toMatch(/^0\s/);
    expect(document.querySelector('.bco-total__value')?.textContent).not.toMatch(/-|−/);
    fireEvent.click(screen.getByRole('button', { name: copy.bookOrder.picker.next }));
    expect(panelProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ itemsCents: 6_000, discountCents: 6_000 }),
    );
  });

  it('marks a sold-out option and keeps it out of reach', () => {
    renderPicker({ books: [first, { ...second, inStock: false }] });
    fireEvent.click(screen.getByRole('button', { name: copy.bookOrder.cta }));
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes[0]).toBeEnabled();
    expect(boxes[1]).toBeDisabled();
    expect(screen.getByText(copy.books.outOfStock)).toBeInTheDocument();
  });
});
