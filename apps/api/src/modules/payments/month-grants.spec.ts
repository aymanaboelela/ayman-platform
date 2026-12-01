import {
  checkMonthSelection,
  monthlyPlanOnSale,
  monthPurchaseAmountCents,
  pendingClaimsBlocking,
} from './month-grants';

describe('monthlyPlanOnSale', () => {
  it('sells the old thirty-day plan on a priced course with no months', () => {
    expect(monthlyPlanOnSale(25000, { total: 0, open: 0 })).toBe(true);
  });
  it('sells by month while at least one month is open', () => {
    expect(monthlyPlanOnSale(25000, { total: 10, open: 1 })).toBe(true);
  });
  it('sells nothing when every month is closed — there is no month to buy', () => {
    expect(monthlyPlanOnSale(25000, { total: 10, open: 0 })).toBe(false);
  });
  it('sells nothing without a price, open months or not', () => {
    expect(monthlyPlanOnSale(null, { total: 2, open: 2 })).toBe(false);
    expect(monthlyPlanOnSale(null, { total: 0, open: 0 })).toBe(false);
  });
});

/**
 * The pure half of buying «شهر من المنهج».
 *
 * `payments.service.spec.ts` already drives every one of these through real
 * Postgres, which is where they earn their keep — but it can only reach the
 * combinations a fixture course happens to produce. The ORDER of the refusals
 * is the thing that needs choosing on purpose: a month that is both closed and
 * already held has to be reported as closed, because "you already own this"
 * would send the student to the wrong screen for a month they cannot buy at
 * all.
 */
describe('checkMonthSelection', () => {
  const onSale = new Set(['m1', 'm2', 'm3']);

  it('passes a selection of open, unowned months', () => {
    expect(checkMonthSelection({ requested: ['m1', 'm3'], onSale, owned: new Set() })).toBeNull();
  });

  it('refuses an empty selection before looking at anything else', () => {
    expect(checkMonthSelection({ requested: [], onSale, owned: new Set() })).toEqual({
      kind: 'none_chosen',
    });
  });

  it('names the months that are not on sale, not just that something failed', () => {
    expect(
      checkMonthSelection({ requested: ['m1', 'closed', 'other-course'], onSale, owned: new Set() }),
    ).toEqual({ kind: 'not_on_sale', monthIds: ['closed', 'other-course'] });
  });

  it('reports a closed month as closed even when the student already holds it', () => {
    // The stricter fact wins. A month the instructor took off the shelf cannot
    // be bought by anyone, so «معاه اشتراك خلاص» would be the wrong sentence.
    expect(
      checkMonthSelection({ requested: ['closed'], onSale, owned: new Set(['closed']) }),
    ).toEqual({ kind: 'not_on_sale', monthIds: ['closed'] });
  });

  it('refuses a month the student can already open', () => {
    expect(
      checkMonthSelection({ requested: ['m1', 'm2'], onSale, owned: new Set(['m2']) }),
    ).toEqual({ kind: 'already_owned', monthIds: ['m2'] });
  });
});

describe('monthPurchaseAmountCents', () => {
  const months = [
    { id: 'm1', priceCents: null },
    { id: 'm2', priceCents: null },
    { id: 't2m1', priceCents: 18000 },
  ];

  it('is the course price once per month bought when no month has its own', () => {
    expect(monthPurchaseAmountCents(15000, months, ['m1', 'm2'])).toBe(30000);
  });

  it('charges a month its own price — «شهور الترم التاني بـ١٨٠»', () => {
    expect(monthPurchaseAmountCents(15000, months, ['t2m1'])).toBe(18000);
    expect(monthPurchaseAmountCents(15000, months, ['m1', 't2m1'])).toBe(33000);
  });
});

describe('pendingClaimsBlocking', () => {
  it('lets a claim for a different month through', () => {
    // «نسيت أشترك شهر ٢» while a claim for شهر ٣ is under review is a real
    // student with a real second transfer, not a second claim for one seat.
    expect(pendingClaimsBlocking([{ id: 'p1', monthIds: ['m3'] }], ['m2'])).toEqual([]);
  });

  it('blocks on the overlap, and names which claim', () => {
    expect(
      pendingClaimsBlocking(
        [
          { id: 'p1', monthIds: ['m3'] },
          { id: 'p2', monthIds: ['m1', 'm2'] },
        ],
        ['m2'],
      ),
    ).toEqual(['p2']);
  });

  it('blocks on a pending claim that names NO months at all', () => {
    // A term or yearly claim — or an old-model monthly one on a course that
    // has since gained months — covers everything this one would buy, so the
    // original "wait for the first review" rule still applies.
    expect(pendingClaimsBlocking([{ id: 'p1', monthIds: [] }], ['m2'])).toEqual(['p1']);
  });
});
