/**
 * «رابط دخول» — the cookie a link sets, checked through Better Auth itself.
 *
 * `login-link.plugin.ts` imports `better-auth/api`, which is ESM-only and
 * unreachable from Jest (see `owner-sign-in.ts`), so the one thing Jest cannot
 * see — the `Set-Cookie` header — is checked here, under `tsx`, the way
 * `contracts-barrel.check.ts` checks what Jest cannot.
 *
 * It runs the REAL plugin inside a Better Auth instance built from the REAL
 * `auth.config.ts` options (session lifetime, cookie names and attributes,
 * secret, base path), over an in-memory store instead of Postgres. What it
 * pins down is the whole reason the endpoint exists: the restored cookie lives
 * the full 400 days, not the 90 the bug left behind, and not a session cookie.
 */

// `auth.config.ts` validates the environment at import. CI provides one; a
// bare local run gets placeholders — nothing here connects to them.
const placeholders: Record<string, string> = {
  NODE_ENV: 'production',
  API_PORT: '3999',
  APP_URL: 'https://platform.example',
  MEDIA_ORIGIN: 'https://media.platform.example',
  DATABASE_URL: 'postgresql://u:p@127.0.0.1:1/d?schema=app',
  DIRECT_DATABASE_URL: 'postgresql://u:p@127.0.0.1:1/d?schema=app',
  REDIS_URL: 'redis://127.0.0.1:1',
  BETTER_AUTH_SECRET: 'login-link-cookie-check-secret-0123456789abcdef',
  BETTER_AUTH_URL: 'https://platform.example',
};
for (const [key, value] of Object.entries(placeholders)) process.env[key] ??= value;

type Row = { id: string; identifier: string; value: string; expiresAt: Date; createdAt: Date };

async function main(): Promise<void> {
  const { betterAuth } = await import('better-auth');
  const { memoryAdapter } = await import('better-auth/adapters/memory');
  const { auth } = await import('../src/auth/auth.config');
  const { loginLink } = await import('../src/auth/login-link.plugin');
  const { issueLoginLink } = await import('../src/auth/login-link');

  const user = {
    id: 'u-check',
    name: 'طالب',
    email: 'u-check@example.invalid',
    emailVerified: true,
    role: 'student',
    bannedAt: null,
    phoneNumber: '+201000000009',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // Just the calls `login-link.ts` and the plugin make.
  const rows = new Map<string, Row>();
  const sessions: unknown[] = [];
  const where = (row: Row, w: Record<string, unknown>) =>
    Object.entries(w).every(([k, c]) => {
      const v = row[k as keyof Row];
      if (c && typeof c === 'object' && !(c instanceof Date)) {
        const cond = c as { gt?: Date; in?: string[] };
        return (cond.gt === undefined || (v as Date) > cond.gt) && (cond.in === undefined || cond.in.includes(v as string));
      }
      return v === c;
    });
  const prisma = {
    $executeRaw: async () => 1,
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(prisma),
    user: { findUnique: async () => user },
    session: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = { ...data, createdAt: new Date(), updatedAt: new Date() };
        sessions.push(row);
        return row;
      },
    },
    verification: {
      create: async ({ data }: { data: Row }) => {
        rows.set(data.id, data);
        return data;
      },
      findFirst: async ({ where: w }: { where: Record<string, unknown> }) => [...rows.values()].find((r) => where(r, w)) ?? null,
      findUnique: async ({ where: w }: { where: { id: string } }) => rows.get(w.id) ?? null,
      updateMany: async ({ where: w, data }: { where: Record<string, unknown>; data: Partial<Row> }) => {
        let count = 0;
        for (const r of rows.values()) {
          if (!where(r, w)) continue;
          Object.assign(r, data);
          count += 1;
        }
        return { count };
      },
    },
  };

  const options = auth.options;
  const check = betterAuth({
    baseURL: options.baseURL,
    basePath: options.basePath,
    secret: options.secret,
    session: options.session,
    advanced: options.advanced,
    rateLimit: { enabled: false },
    database: memoryAdapter({ user: [user], session: [], account: [], verification: [] }),
    plugins: [
      loginLink({
        prisma: prisma as never,
        appUrl: process.env.APP_URL!,
        audit: { record: async () => ({}) as never },
        recordDevice: async () => {},
      }),
    ],
  });

  const issued = await issueLoginLink(prisma as never, user.id);
  if (issued.status !== 'issued') throw new Error(`could not issue: ${issued.status}`);
  const url = `${process.env.APP_URL}/api/auth/login-link?token=${issued.token}`;
  const browser = { 'user-agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36' };

  const failures: string[] = [];
  const expect = (ok: boolean, what: string) => (ok ? console.log(`  ✓ ${what}`) : failures.push(what));

  // A link-preview fetcher must not burn it.
  const preview = await check.handler(new Request(url, { headers: { 'user-agent': 'WhatsApp/2.24.1 A' } }));
  expect(preview.status === 200 && preview.headers.get('set-cookie') === null, 'a link preview neither signs in nor burns the token');

  const opened = await check.handler(new Request(url, { headers: browser }));
  const setCookie = opened.headers.get('set-cookie') ?? '';
  const sessionCookie = setCookie.split(/,(?=\s*[^;,]+=)/).find((c) => /session_token=/.test(c)) ?? '';
  const expectedName = process.env.NODE_ENV === 'production' ? '__Host-session_token=' : 'session_token=';
  expect(opened.status === 302 && (opened.headers.get('location') ?? '').endsWith('/dashboard'), 'opens to /dashboard');
  expect(sessionCookie.trim().startsWith(expectedName), `sets ${expectedName.slice(0, -1)}`);
  expect(/Max-Age=34560000/i.test(sessionCookie), 'with the full 400-day Max-Age');
  expect(/HttpOnly/i.test(sessionCookie) && /SameSite=Lax/i.test(sessionCookie) && /Path=\//i.test(sessionCookie), 'HttpOnly, SameSite=Lax, Path=/');
  expect(sessions.length === 1, 'writes exactly one session');

  const replay = await check.handler(new Request(url, { headers: browser }));
  expect((replay.headers.get('location') ?? '').endsWith('/login?link=used'), 'a replay lands on /login?link=used');

  if (failures.length > 0) {
    console.error(`login-link cookie check FAILED:\n${failures.map((f) => `  ✗ ${f}`).join('\n')}\nSet-Cookie: ${setCookie.replace(/=[^;]+/g, '=…')}`);
    process.exit(1);
  }
  console.log('login-link cookie check passed');
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
