'use client';

import { useId, useState } from 'react';
import { copy } from '@ayman/contracts/copy';
import { formatCopy } from '@ayman/contracts/format';
import {
  bookMultiDiscountCents,
  bookOrderTotals,
  type BookCard,
  type BookShippingRates,
} from '@ayman/contracts/books';
import { Button } from '@ayman/ui/components/button';
import { Checkbox } from '@ayman/ui/components/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@ayman/ui/components/dialog';
import { CourseArt } from '@/components/course-art';
import { BookOrderPanel } from '@/components/site/book-order-panel';
import { CheckoutFooter, CheckoutSteps, FooterTotal, Money } from '@/components/site/checkout-parts';
import { formatEGP } from '@/lib/price';

const p = copy.bookOrder.picker;

/**
 * «اطلب الكتاب» on a dashboard course card whose course has BOTH a term-1 and
 * a term-2 book in «قسم الكتب» (`termBooksForCourse`).
 *
 * The owner's ask (2026-12-09): the button first asks which book — «كتاب
 * الترم الأول» / «كتاب الترم التاني» — one or both, then the order.
 *
 * ## Not a second checkout
 *
 * The picker is step ONE of the existing book checkout — the same step bar
 * («الطلب · العنوان · الدفع»), the same `.bco-dialog` (a bottom sheet on a
 * phone), the same footer. «نكمّل الطلب» then hands the picked ids to
 * `BookOrderPanel` exactly as the shop's basket does (`items`), so it is ONE
 * order with one or two lines, priced by the server, one delivery fee, and the
 * multi-book discount by the same `bookMultiDiscountCents` rule the API
 * applies. «رجوع» on the address step comes back here with the choice kept.
 *
 * Nothing is preselected — the same rule the payment rail follows: a default
 * is a choice the student did not make, and this one is money.
 */
export function CourseBookPicker({
  courseId,
  books,
  subjectNameAr,
  orderedBookIds,
  shippingRates,
  multiBookDiscountCents,
  instapay,
  vodafoneCash,
}: {
  /** Scopes the in-progress order in `localStorage` — see `storageScope`. */
  courseId: string;
  /** Term 1, then term 2 — the order the options are drawn in. */
  books: readonly [BookCard, BookCard];
  /** For the generated cover when a book has no uploaded one. */
  subjectNameAr: string;
  /** Books this student already has a real order for (`orderedBookIds`). An
   *  array, not a Set — it crosses the server→client boundary. */
  orderedBookIds: readonly string[];
  shippingRates: BookShippingRates;
  multiBookDiscountCents: number;
  instapay: string | null;
  vodafoneCash: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<'pick' | 'checkout'>('pick');
  const [picked, setPicked] = useState<readonly string[]>([]);
  const groupId = useId();

  const chosen = books.filter((book) => picked.includes(book.id));
  const lines = chosen.map((book) => ({ book, quantity: 1 }));
  // `bookOrderTotals`, the API's own arithmetic: it clamps a discount larger
  // than the books, which a bare subtraction would print as a negative total.
  const totals = bookOrderTotals(
    lines.map((line) => ({ unitPriceCents: line.book.priceCents, quantity: line.quantity })),
    0,
    bookMultiDiscountCents(lines, multiBookDiscountCents),
  );
  const itemsCents = totals.itemsCents;
  const discountCents = totals.discountCents;
  const freeShipping =
    shippingRates.cairo_giza === 0 && shippingRates.delta === 0 && shippingRates.far === 0;

  const toggle = (id: string, on: boolean) =>
    setPicked((current) => (on ? [...current.filter((x) => x !== id), id] : current.filter((x) => x !== id)));

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    // Reopening starts at the choice again; the choice itself is kept.
    if (!next) setStage('pick');
  };

  /* The order is placed (or the duplicate prompt was declined): close, and
     clear the ticks — leaving both books armed behind «تم» is one tap from
     ordering them twice. */
  const finish = () => {
    setOpen(false);
    setStage('pick');
    setPicked([]);
  };

  return (
    <div className="course-start" data-book-picker="">
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent closeLabel={copy.bookOrder.back} className="bco-dialog">
          <DialogHeader className="bco-dialog__head">
            <DialogTitle>{p.title}</DialogTitle>
          </DialogHeader>

          {stage === 'checkout' && chosen.length > 0 ? (
            <BookOrderPanel
              items={chosen.map((book) => ({ bookId: book.id, quantity: 1 }))}
              summaryLines={chosen.map((book) => ({
                title: book.titleAr,
                quantity: 1,
                unitCents: book.priceCents,
              }))}
              itemsCents={itemsCents}
              discountCents={discountCents}
              shippingRates={shippingRates}
              instapay={instapay}
              vodafoneCash={vodafoneCash}
              onCancel={() => setStage('pick')}
              onDone={finish}
              storageScope={`course-books:${courseId}`}
            />
          ) : (
            <div className="bco" data-step="pick">
              <CheckoutSteps
                label={copy.bookOrder.stepsLabel}
                stops={[copy.bookOrder.stepCart, copy.bookOrder.stepAddress, copy.bookOrder.stepPayment]}
                current={1}
              />
              <div className="bco__scroll">
                <p className="bco-pick__lead">{p.lead}</p>
                <div className="bco-pick" role="group" aria-labelledby={`${groupId}-label`}>
                  <span id={`${groupId}-label`} className="sr-only">
                    {p.groupLabel}
                  </span>
                  {books.map((book, index) => {
                    const id = `${groupId}-${book.id}`;
                    const checked = picked.includes(book.id);
                    const soldOut = !book.inStock;
                    return (
                      <label
                        key={book.id}
                        htmlFor={id}
                        className="bco-pick__opt"
                        data-checked={checked ? 'true' : undefined}
                        data-disabled={soldOut ? 'true' : undefined}
                      >
                        <span className="bco-pick__cover" aria-hidden="true">
                          <CourseArt
                            coverKey={book.coverKey}
                            subjectNameAr={subjectNameAr}
                            seed={book.slug}
                            compact
                            sizes="6rem"
                          />
                        </span>
                        <span className="bco-pick__text">
                          <span className="bco-pick__term">{index === 0 ? p.termFirst : p.termSecond}</span>
                          <span className="bco-pick__title">{book.titleAr}</span>
                          <span className="bco-pick__price">
                            <Money cents={book.priceCents} />
                          </span>
                          {orderedBookIds.includes(book.id) ? (
                            <span className="bco-pick__tag">{p.orderedBefore}</span>
                          ) : null}
                          {soldOut ? (
                            <span className="bco-pick__tag bco-pick__tag--off">{copy.books.outOfStock}</span>
                          ) : null}
                        </span>
                        <Checkbox
                          id={id}
                          checked={checked}
                          disabled={soldOut}
                          onCheckedChange={(state) => toggle(book.id, state === true)}
                          className="bco-pick__check"
                        />
                      </label>
                    );
                  })}
                </div>
                {discountCents > 0 ? (
                  <p className="bco-pick__deal">
                    <bdi>{formatCopy(p.bothDiscount, { price: formatEGP(discountCents) })}</bdi>
                  </p>
                ) : null}
              </div>
              <CheckoutFooter
                error={null}
                total={
                  <FooterTotal
                    label={copy.books.total}
                    value={<Money cents={totals.totalCents} />}
                    note={chosen.length === 0 ? p.noneHint : freeShipping ? p.totalNoteFree : p.totalNote}
                  />
                }
                secondary={null}
                primary={
                  <Button
                    type="button"
                    disabled={chosen.length === 0}
                    onClick={() => setStage('checkout')}
                  >
                    {p.next}
                  </Button>
                }
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Button type="button" onClick={() => setOpen(true)} variant="secondary" className="w-full">
        {copy.bookOrder.cta}
      </Button>
    </div>
  );
}
