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
    // Not opted out — `issueLoginLink` checks the account's current number.
    marketingOptOut: { findUnique: async () => null },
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

  const linkFor = async (): Promise<{ token: string; url: string }> => {
    rows.clear(); // the 24 h gap is the store's business, not this check's
    const issued = await issueLoginLink(prisma as never, user.id);
    if (issued.status !== 'issued') throw new Error(`could not issue: ${issued.status}`);
    return { token: issued.token, url: `${process.env.APP_URL}/api/auth/login-link?token=${issued.token}` };
  };
  const browser = { 'user-agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36' };
  const cubot = { 'user-agent': 'Mozilla/5.0 (Linux; Android 12; CUBOT X50) AppleWebKit/537.36 Chrome/119.0 Mobile Safari/537.36' };

  const failures: string[] = [];
  let lastSetCookie = '';
  const expect = (ok: boolean, what: string) => (ok ? console.log(`  ✓ ${what}`) : failures.push(what));
  const sessionCookieOf = (res: Response): string => {
    lastSetCookie = res.headers.get('set-cookie') ?? '';
    return lastSetCookie.split(/,(?=\s*[^;,]+=)/).find((c) => /session_token=/.test(c)) ?? '';
  };
  const expectedName = process.env.NODE_ENV === 'production' ? '__Host-session_token=' : 'session_token=';
  const expectSignedIn = (res: Response, how: string) => {
    const cookie = sessionCookieOf(res);
    expect(res.status === 302 && (res.headers.get('location') ?? '').endsWith('/dashboard'), `${how}: opens to /dashboard`);
    expect(cookie.trim().startsWith(expectedName), `${how}: sets ${expectedName.slice(0, -1)}`);
    expect(/Max-Age=34560000/i.test(cookie), `${how}: with the full 400-day Max-Age`);
    expect(/HttpOnly/i.test(cookie) && /SameSite=Lax/i.test(cookie) && /Path=\//i.test(cookie), `${how}: HttpOnly, SameSite=Lax, Path=/`);
  };

  // 1. A link-preview fetcher gets the one-tap gate and burns nothing.
  const gated = await linkFor();
  const preview = await check.handler(new Request(gated.url, { headers: { 'user-agent': 'WhatsApp/2.24.1 A' } }));
  const gate = await preview.text();
  expect(
    preview.status === 200 && preview.headers.get('set-cookie') === null && /text\/html/.test(preview.headers.get('content-type') ?? ''),
    'a link preview gets an HTML page, no cookie',
  );
  expect(gate.includes('method="post"') && gate.includes(`value="${gated.token}"`), 'the page posts the token back');
  expect([...rows.values()][0]?.identifier === 'login-link', 'the token is still live after the preview');

  // 2. Tapping «دخول» on that page burns it and signs in.
  const origin = process.env.APP_URL!;
  const post = (token: string) =>
    check.handler(
      new Request(`${origin}/api/auth/login-link`, {
        method: 'POST',
        headers: { ...browser, origin, 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ token }).toString(),
      }),
    );
  const tapped = await post(gated.token);
  expectSignedIn(tapped, "the gate POST");
  const replayPost = await post(gated.token);
  expect((replayPost.headers.get('location') ?? '').endsWith('/login?link=used'), 'a second POST lands on /login?link=used');

  // 3. A browser — including a CUBOT phone, once misread as a bot — goes straight in.
  const direct = await linkFor();
  expectSignedIn(await check.handler(new Request(direct.url, { headers: cubot })), 'a CUBOT phone');
  expect(sessions.length === 2, 'writes exactly one session per link');

  const replay = await check.handler(new Request(direct.url, { headers: browser }));
  expect((replay.headers.get('location') ?? '').endsWith('/login?link=used'), 'a replay lands on /login?link=used');

  if (failures.length > 0) {
    console.error(`login-link cookie check FAILED:\n${failures.map((f) => `  ✗ ${f}`).join('\n')}\nSet-Cookie: ${lastSetCookie.replace(/=[^;]+/g, '=…')}`);
    process.exit(1);
  }
  console.log('login-link cookie check passed');
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
