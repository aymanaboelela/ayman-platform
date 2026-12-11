import Link from 'next/link';
import type { Metadata } from 'next';
import { copy } from '@ayman/contracts';
import { RegisterForm } from '@/components/auth/register-form';
import { safeNext, withNext } from '@/lib/safe-next';
import { practiceCopy } from '@ayman/contracts/copy/practice';
import { isPracticeNext } from '@/lib/practice/paths';

export const metadata: Metadata = { title: copy.auth.register.title };

/** Same shell as /login — see that file for why there is no `<Card>`, and for
 * why `?next=` is read and validated here rather than in the client form. */
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const next = safeNext((await searchParams).next);
  // Read per request, not baked at build: this page is already dynamic (it
  // awaits `searchParams`), and the key is per stack — see `lib/turnstile.ts`.
  const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY?.trim() || null;

  return (
    <>
      <header className="auth-head">
        <h1 className="auth-head__title">{copy.auth.register.title}</h1>
        <p className="auth-head__sub">{copy.auth.register.subtitle}</p>
      </header>

      {/* «بدء الاختبار» on a free quiz sends a visitor with no session here
          (`practiceGateHref`). Same `.auth-notice` as /login's gate line. */}
      {isPracticeNext(next) ? (
        <p className="auth-notice" role="status">
          {practiceCopy.gate.notice}
        </p>
      ) : null}

      <RegisterForm next={next} turnstileSiteKey={turnstileSiteKey} />

      <p className="auth-switch">
        {copy.auth.switch.haveAccount}{' '}
        <Link href={withNext('/login', next)}>{copy.auth.switch.login}</Link>
      </p>
    </>
  );
}
