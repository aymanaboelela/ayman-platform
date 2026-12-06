import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { BookOrder } from '@ayman/contracts/book-orders';
import { copy } from '@ayman/contracts/copy';
import { formatCopy } from '@ayman/contracts/format';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ApiRequestError, apiPost } from '@/lib/api';
import { BookOrderPanel } from './book-order-panel';

/**
 * «طالب كتابين ومكتوب ٣٠٠» — the shop's basket reopening an order for a
 * DIFFERENT basket. The key it is remembered under is one key for every basket,
 * so an order given an address at ×1 was resumed, at payment, under a ×2 basket.
 */

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const BOOK = '11111111-1111-4111-8111-111111111111';
const ORDER_ID = '22222222-2222-4222-8222-222222222222';

// The order this browser remembers: ONE copy, address given, never paid.
const stored = {
  id: ORDER_ID,
  items: [{ bookId: BOOK, titleAr: 'كتاب تانية بكالوريا برمجة لغات', unitPriceCents: 15000, quantity: 1 }],
  amountCents: 30000,
  itemsCents: 15000,
  shippingCents: 15000,
  discountCents: 0,
  status: 'address_only',
  fullName: 'طالب تجربة',
  phone: '+201000000000',
  altPhone: '+201000000001',
  governorateCode: 'RS',
  city: 'الغردقة',
  addressStreet: 'شارع تجربة',
  addressBuilding: null,
  addressNote: null,
  senderPhone: null,
  paidAt: null,
  printedAt: null,
  shippedAt: null,
} as unknown as BookOrder;

/** What `/api/settings/public` answers — `null` makes the read fail. */
let liveContact: { instapay: string | null; vodafoneCash: string | null } | null = null;

/** What `/api/book-orders/mine` answers — the student's past orders. */
let history: BookOrder[] = [];

vi.mock('@/lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api')>()),
  apiGet: vi.fn(async (path: string) => {
    if (path === '/api/settings/public') {
      if (!liveContact) throw new Error('settings down');
      return { contact: liveContact };
    }
    if (path === '/api/book-orders/mine') return history;
    return path === '/api/taxonomy'
      ? {
          // One governorate, so the address form has something to pick. «RS»
          // (the stored order's) is deliberately NOT in it — the resume tests
          // below never needed it to be.
          governorates: [{ code: '25', nameAr: 'أسيوط', slug: 'assiut', region: 'upper', sortOrder: 1 }],
          pinnedGovernorateCodes: [],
          systems: [],
        }
      : stored;
  }),
  apiPost: vi.fn(),
}));

beforeAll(() => {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, String(v)),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
    },
  });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  liveContact = null;
  history = [];
});

function renderBasket(copies: number) {
  localStorage.setItem('ayman:book-order:cart', ORDER_ID);
  render(
    <BookOrderPanel
      items={[{ bookId: BOOK, quantity: copies }]}
      itemsCents={15000 * copies}
      shippingRates={{ cairo_giza: 15000, delta: 15000, far: 15000 }}
      instapay={null}
      vodafoneCash="+201021196367"
      onCancel={() => undefined}
    />,
  );
}

describe('BookOrderPanel — the remembered basket order', () => {
  it('resumes it at payment when the basket is the same', async () => {
    renderBasket(1);
    expect(await screen.findByText('300 جنيه')).toBeTruthy();
    expect(screen.queryByDisplayValue('طالب تجربة')).toBeNull();
  });

  it('does NOT resume a ×1 order under a ×2 basket — the address form, prefilled, instead', async () => {
    renderBasket(2);
    expect(await screen.findByDisplayValue('طالب تجربة')).toBeTruthy();
    // The old order's frozen total is nowhere on screen.
    await waitFor(() => expect(screen.queryByText('300 جنيه')).toBeNull());
  });
});

/**
 * The redesigned address step. The checks are the same eight in the same order
 * with the same words; what changed is that each failing field says so under
 * itself — and, as before, nothing is sent until every one passes.
 */
describe('BookOrderPanel — the address step', () => {
  function renderFresh() {
    render(
      <BookOrderPanel
        items={[{ bookId: BOOK, quantity: 1 }]}
        summaryLines={[{ title: 'كتاب تانية بكالوريا برمجة لغات', quantity: 1, unitCents: 15000 }]}
        itemsCents={15000}
        shippingRates={{ cairo_giza: 8000, delta: 10000, far: 15000 }}
        instapay={null}
        vodafoneCash="+201021196367"
        onCancel={() => undefined}
      />,
    );
  }

  it('names every missing field under itself, and sends nothing', async () => {
    vi.mocked(apiPost).mockClear();
    renderFresh();
    fireEvent.click(await screen.findByRole('button', { name: copy.bookOrder.addressSubmit }));

    for (const message of [
      copy.bookOrder.fullNameRequired,
      copy.bookOrder.phoneRequired,
      copy.bookOrder.altPhoneRequired,
      copy.bookOrder.governorateRequired,
      copy.bookOrder.cityRequired,
      copy.bookOrder.addressStreetRequired,
    ]) {
      expect(screen.getByText(message)).toBeTruthy();
    }
    // The first wrong field is where the cursor goes.
    expect(document.activeElement?.id).toBe('book-order-full-name');
    expect(apiPost).not.toHaveBeenCalled();
  });

  it('says which delivery zone the picked governorate is in', async () => {
    renderFresh();
    const select = await screen.findByLabelText(copy.bookOrder.governorateLabel);
    await screen.findByRole('option', { name: 'أسيوط' });
    fireEvent.change(select, { target: { value: '25' } });

    expect(
      screen.getByText(formatCopy(copy.bookOrder.zoneHint, { zone: copy.books.shippingZoneFar })),
    ).toBeTruthy();
    // …and the summary's «الشحن» row names the same zone.
    expect(screen.getByText(copy.books.shippingZoneFar)).toBeTruthy();
  });
});

/**
 * «لما حد بيطلب الكتب بيقول مش موجود كلمهم واتساب». The numbers on the props
 * come from a server cache that holds an EMPTY contact for minutes after a
 * deploy; the panel must ask the API itself before calling the shop closed.
 * The props here are deliberately the wrong (empty) ones.
 */
describe('BookOrderPanel — the payment numbers are read live', () => {
  function renderWithEmptyProps() {
    render(
      <BookOrderPanel
        items={[{ bookId: BOOK, quantity: 1 }]}
        itemsCents={15000}
        shippingRates={{ cairo_giza: 15000, delta: 15000, far: 15000 }}
        instapay={null}
        vodafoneCash={null}
        onCancel={() => undefined}
      />,
    );
  }

  it('opens the checkout when the live settings have a number the cached props lost', async () => {
    liveContact = { instapay: null, vodafoneCash: '+201021196367' };
    renderWithEmptyProps();
    expect(await screen.findByLabelText(copy.bookOrder.fullNameLabel)).toBeTruthy();
    expect(screen.queryByText(copy.bookOrder.noNumber)).toBeNull();
  });

  it('still says «مش متاح» when the API itself has no number', async () => {
    liveContact = { instapay: null, vodafoneCash: null };
    renderWithEmptyProps();
    expect(await screen.findByText(copy.bookOrder.noNumber)).toBeTruthy();
  });
});

/**
 * «كمّل الدفع» — `/store/orders/<id>/pay` opens this panel with an order id and
 * nothing else. Editing the address there used to POST a body with neither
 * `courseId` nor `items`, which the API refuses — see `basketPayload`.
 */
describe('BookOrderPanel — resumed from «كتبي» with only an order id', () => {
  function renderResume() {
    vi.mocked(apiPost).mockClear();
    render(
      <BookOrderPanel
        resumeOrderId={ORDER_ID}
        itemsCents={15000}
        shippingRates={{ cairo_giza: 15000, delta: 15000, far: 15000 }}
        instapay={null}
        vodafoneCash="+201021196367"
        onCancel={() => undefined}
      />,
    );
  }

  /** Payment step → «تعديل العنوان» → a changed street → «التالي — الدفع». */
  async function editStreetAndSubmit() {
    fireEvent.click(await screen.findByRole('button', { name: copy.bookOrder.editAddress }));
    fireEvent.change(await screen.findByDisplayValue('شارع تجربة'), { target: { value: 'شارع جديد' } });
    fireEvent.click(screen.getByRole('button', { name: copy.bookOrder.addressSubmit }));
  }

  it('re-posts the ORDER’s own lines when the address is edited', async () => {
    vi.mocked(apiPost).mockResolvedValueOnce({ ...stored, addressStreet: 'شارع جديد' });
    renderResume();
    await editStreetAndSubmit();
    await waitFor(() => expect(apiPost).toHaveBeenCalledTimes(1));
    const body = vi.mocked(apiPost).mock.calls[0]?.[2] as Record<string, unknown>;
    expect(body).toMatchObject({
      items: [{ bookId: BOOK, quantity: 1 }],
      addressStreet: 'شارع جديد',
      reuseOpenOrder: true,
    });
    expect('courseId' in body).toBe(false);
  });

  it('says «محاولات كتير» on a 429, not «حصل خطأ»', async () => {
    vi.mocked(apiPost).mockRejectedValueOnce(new ApiRequestError(429, '/api/book-orders'));
    renderResume();
    await editStreetAndSubmit();
    expect(await screen.findByText(copy.bookOrder.tooManyAttempts)).toBeTruthy();
  });

  it('shows the server’s own Arabic sentence on a 400, and hides an English one', async () => {
    vi.mocked(apiPost).mockRejectedValueOnce(
      new ApiRequestError(400, '/api/book-orders', { statusCode: 400, message: 'في كتاب في السلة مش متاح دلوقتي — حدّث الصفحة' }),
    );
    renderResume();
    await editStreetAndSubmit();
    expect(await screen.findByText('في كتاب في السلة مش متاح دلوقتي — حدّث الصفحة')).toBeTruthy();

    vi.mocked(apiPost).mockRejectedValueOnce(
      new ApiRequestError(400, '/api/book-orders', { statusCode: 400, message: 'Validation failed' }),
    );
    fireEvent.click(screen.getByRole('button', { name: copy.bookOrder.addressSubmit }));
    expect(await screen.findByText(copy.bookOrder.genericError)).toBeTruthy();
    expect(screen.queryByText('Validation failed')).toBeNull();
  });
});

/**
 * «لو حد كان كاتب العنوان بتاعه والتفاصيل دي تفتحله الصفحة اللي كاتب فيها
 * عنوانه»: nothing remembered in this browser, but the student ordered a book
 * before — the address form opens filled from that order, still editable.
 */
describe('BookOrderPanel — the address from a past order', () => {
  function renderNew() {
    render(
      <BookOrderPanel
        items={[{ bookId: BOOK, quantity: 1 }]}
        itemsCents={15000}
        shippingRates={{ cairo_giza: 8000, delta: 10000, far: 15000 }}
        instapay={null}
        vodafoneCash="+201021196367"
        onCancel={() => undefined}
      />,
    );
  }

  it('fills the form from the newest order, even a paid one', async () => {
    history = [
      { ...stored, fullName: 'اسم قديم', createdAt: '2026-01-01T00:00:00.000Z' } as BookOrder,
      { ...stored, status: 'paid', createdAt: '2026-11-01T00:00:00.000Z' } as BookOrder,
    ];
    renderNew();
    expect(await screen.findByDisplayValue('طالب تجربة')).toBeTruthy();
    expect(screen.queryByDisplayValue('اسم قديم')).toBeNull();
  });

  it('leaves the form blank for a student who never ordered', async () => {
    renderNew();
    await screen.findByText('أسيوط');
    expect(screen.queryByDisplayValue('طالب تجربة')).toBeNull();
  });
});
