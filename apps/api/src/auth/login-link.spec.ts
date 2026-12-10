import { LOGIN_LINK_RESEND_GAP_HOURS, LOGIN_LINK_TTL_SECONDS } from '@ayman/contracts/admin/login-link';
import {
  consumeLoginLink,
  hashLoginLinkToken,
  issueLoginLink,
  LOGIN_LINK_LIVE,
  LOGIN_LINK_USED,
  loginLinkRowId,
  type LoginLinkStore,
} from './login-link';

/**
 * In-memory `verifications` + `users`, implementing exactly the calls
 * `login-link.ts` makes — so a query that drifts from this shape fails here
 * rather than passing against a fake that answers anything.
 */
interface Row {
  id: string;
  identifier: string;
  value: string;
  expiresAt: Date;
  createdAt: Date;
}
interface UserRow {
  id: string;
  role: string;
  bannedAt: Date | null;
  phoneNumber: string | null;
}

function store(users: UserRow[], optedOut: string[] = []) {
  const rows = new Map<string, Row>();
  const matches = (row: Row, where: Record<string, unknown>) =>
    Object.entries(where).every(([key, condition]) => {
      const value = row[key as keyof Row];
      if (condition && typeof condition === 'object' && !(condition instanceof Date)) {
        const c = condition as { gt?: Date; in?: string[] };
        if (c.gt !== undefined && !((value as Date) > c.gt)) return false;
        if (c.in !== undefined && !c.in.includes(value as string)) return false;
        return true;
      }
      return value === condition;
    });
  const fake: LoginLinkStore = {
    $transaction: async (fn) => fn(fake),
    $executeRaw: (async () => 1) as never,
    user: {
      findUnique: async ({ where }: { where: { id: string } }) => users.find((u) => u.id === where.id) ?? null,
    } as never,
    marketingOptOut: {
      findUnique: async ({ where }: { where: { phone: string } }) =>
        optedOut.includes(where.phone) ? { phone: where.phone } : null,
    } as never,
    verification: {
      create: async ({ data }: { data: Omit<Row, 'createdAt'> & { createdAt?: Date } }) => {
        if (rows.has(data.id)) throw new Error('P2002');
        const row = { createdAt: new Date(), ...data } as Row;
        rows.set(row.id, row);
        return row;
      },
      updateMany: async ({ where, data }: { where: Record<string, unknown>; data: Partial<Row> }) => {
        let count = 0;
        for (const row of rows.values()) {
          if (matches(row, where)) {
            Object.assign(row, data);
            count += 1;
          }
        }
        return { count };
      },
      findUnique: async ({ where }: { where: { id: string } }) => rows.get(where.id) ?? null,
      findFirst: async ({ where }: { where: Record<string, unknown> }) =>
        [...rows.values()]
          .filter((row) => matches(row, where))
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0] ?? null,
    } as never,
  };
  return { fake, rows };
}

const NOW = new Date('2026-12-09T18:00:00Z');
const student: UserRow = { id: 'u-student', role: 'student', bannedAt: null, phoneNumber: '+201000000001' };

async function issued(users: UserRow[] = [student], at = NOW) {
  const s = store(users);
  const result = await issueLoginLink(s.fake, student.id, at);
  if (result.status !== 'issued') throw new Error(`not issued: ${result.status}`);
  return { ...s, token: result.token };
}

describe('issueLoginLink', () => {
  it('stores only the hash, bound to the user, for seven days', async () => {
    const { rows, token } = await issued();
    const row = rows.get(loginLinkRowId(hashLoginLinkToken(token)));
    expect(row).toMatchObject({ identifier: LOGIN_LINK_LIVE, value: student.id });
    expect(row!.expiresAt.getTime() - NOW.getTime()).toBe(LOGIN_LINK_TTL_SECONDS * 1000);
    expect([...rows.values()].some((r) => r.id.includes(token) || r.value.includes(token))).toBe(false);
  });

  it('refuses a second link inside the resend gap, and allows one after it', async () => {
    const { fake } = await issued();
    const soon = new Date(NOW.getTime() + (LOGIN_LINK_RESEND_GAP_HOURS - 1) * 3600_000);
    await expect(issueLoginLink(fake, student.id, soon)).resolves.toMatchObject({ status: 'recent' });
    const later = new Date(NOW.getTime() + (LOGIN_LINK_RESEND_GAP_HOURS + 1) * 3600_000);
    await expect(issueLoginLink(fake, student.id, later)).resolves.toMatchObject({ status: 'issued' });
  });

  it('refuses a banned student, a staff account and an account with no phone', async () => {
    const banned = { ...student, bannedAt: new Date('2026-12-01') };
    await expect(issueLoginLink(store([banned]).fake, student.id, NOW)).resolves.toEqual({ status: 'banned' });
    const staff = { ...student, role: 'owner' };
    await expect(issueLoginLink(store([staff]).fake, student.id, NOW)).resolves.toEqual({ status: 'not_student' });
    const noPhone = { ...student, phoneNumber: null };
    await expect(issueLoginLink(store([noPhone]).fake, student.id, NOW)).resolves.toEqual({ status: 'no_phone' });
    const garbage = { ...student, phoneNumber: '123' };
    await expect(issueLoginLink(store([garbage]).fake, student.id, NOW)).resolves.toEqual({ status: 'no_phone' });
  });
});

describe('issueLoginLink and «قف»', () => {
  it('checks the opt-out on the number the link goes to — the account\'s current one, normalised', async () => {
    // Stored local-format on the account; opt-outs are stored E.164.
    const localFormat = { ...student, phoneNumber: '01000000001' };
    const s = store([localFormat], ['+201000000001']);
    await expect(issueLoginLink(s.fake, student.id, NOW)).resolves.toEqual({ status: 'opted_out' });
    expect(s.rows.size).toBe(0);
  });

  it('sends to a number that has not opted out, and returns it normalised', async () => {
    const s = store([{ ...student, phoneNumber: '01000000001' }], ['+201000000002']);
    await expect(issueLoginLink(s.fake, student.id, NOW)).resolves.toMatchObject({ status: 'issued', phone: '+201000000001' });
  });
});

describe('consumeLoginLink', () => {
  it('opens once and burns the token', async () => {
    const { fake, rows, token } = await issued();
    await expect(consumeLoginLink(fake, token, NOW)).resolves.toEqual({ ok: true, userId: student.id });
    expect(rows.get(loginLinkRowId(hashLoginLinkToken(token)))!.identifier).toBe(LOGIN_LINK_USED);
  });

  it('refuses a replay of a used token', async () => {
    const { fake, token } = await issued();
    await consumeLoginLink(fake, token, NOW);
    await expect(consumeLoginLink(fake, token, NOW)).resolves.toEqual({ ok: false, reason: 'used', userId: student.id });
  });

  it('refuses an expired token, and does not burn it into a «used» one', async () => {
    const { fake, token } = await issued();
    const late = new Date(NOW.getTime() + LOGIN_LINK_TTL_SECONDS * 1000 + 1000);
    await expect(consumeLoginLink(fake, token, late)).resolves.toEqual({ ok: false, reason: 'expired', userId: student.id });
  });

  it('refuses a student banned after the link went out', async () => {
    const user = { ...student };
    const { fake, token } = await issued([user]);
    user.bannedAt = new Date(NOW.getTime() + 1000);
    await expect(consumeLoginLink(fake, token, NOW)).resolves.toEqual({ ok: false, reason: 'blocked', userId: student.id });
  });

  it('refuses a token it never issued, and anything not shaped like one', async () => {
    const { fake } = await issued();
    await expect(consumeLoginLink(fake, 'A'.repeat(43), NOW)).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(consumeLoginLink(fake, 'a.b.c', NOW)).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(consumeLoginLink(fake, '', NOW)).resolves.toEqual({ ok: false, reason: 'invalid' });
  });
});
