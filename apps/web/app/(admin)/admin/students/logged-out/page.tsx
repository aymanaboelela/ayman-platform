import Link from 'next/link';
import {
  LOGGED_OUT_WITHIN_DAYS_MAX,
  LoggedOutListSchema,
  LoggedOutQuerySchema,
} from '@ayman/contracts/admin/login-link';
import { loginLinkCopy } from '@ayman/contracts/copy/login-link';
import { adminGetOrForbidden } from '@/lib/admin-api';
import { can, getSession } from '@/lib/session';
import { BulkLoginLinkButton } from './bulk-button';

const c = loginLinkCopy.admin.list;

const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' }) : c.never;

/**
 * «اتعملهم خروج» — students the pre-2026-12-04 cookie bug signed out, or is
 * about to: a valid session row, last used before the fix, whose old 90-day
 * cookie is past (or within `withinDays` of) its mark, and no session used
 * since. One click queues a one-time login link to every one of them as a
 * paced campaign; the 24-hour resend gap holds per student.
 *
 * The API decides who is listed (`LoginLinkService.loggedOut`); a 403 renders
 * as «not yours», never as an empty list.
 */
export default async function LoggedOutStudentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const parsed = LoggedOutQuerySchema.safeParse({ withinDays: typeof raw.withinDays === 'string' ? raw.withinDays : undefined });
  const withinDays = parsed.success ? parsed.data.withinDays : 3;

  const [list, session] = await Promise.all([
    adminGetOrForbidden(`/api/admin/login-links/logged-out?withinDays=${withinDays}`, LoggedOutListSchema),
    getSession(),
  ]);

  if (list === null) {
    return <p className="text-fg-muted">{loginLinkCopy.admin.results.failed}</p>;
  }

  const due = list.rows.length - list.recentlyLinked;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-[length:var(--fs-title-2)] font-semibold text-fg">{c.title}</h1>
        <span className="course-count__badge course-count__badge--paid">
          {c.expired}: {list.expired.toLocaleString('en')}
        </span>
        <span className="course-count__badge">
          {c.upcoming}: {list.upcoming.toLocaleString('en')}
        </span>
        {list.recentlyLinked > 0 ? (
          <span className="course-count__badge">
            {c.recentlyLinked}: {list.recentlyLinked.toLocaleString('en')}
          </span>
        ) : null}
        <div className="ms-auto">
          {can(session, 'student:set-password') ? <BulkLoginLinkButton withinDays={withinDays} count={due} /> : null}
        </div>
      </div>

      <p className="mb-4 max-w-3xl text-[length:var(--fs-text-sm)] leading-relaxed text-fg-muted">{c.lead}</p>

      <form method="get" className="mb-4 flex flex-wrap items-center gap-2 text-[length:var(--fs-text-sm)]">
        <label htmlFor="withinDays" className="text-fg-muted">
          {c.withinDays}
        </label>
        <input
          id="withinDays"
          name="withinDays"
          type="number"
          min={0}
          max={LOGGED_OUT_WITHIN_DAYS_MAX}
          defaultValue={withinDays}
          dir="ltr"
          className="h-10 w-20 rounded-sm border border-line bg-surface-2 px-2 text-fg md:h-8"
        />
        <span className="text-fg-muted">{c.days}</span>
        <button
          type="submit"
          className="inline-flex h-10 items-center rounded-sm border border-line bg-surface-3 px-3 font-medium text-fg hover:bg-surface-4 md:h-8"
        >
          {c.apply}
        </button>
      </form>

      {list.rows.length === 0 ? (
        <p className="text-fg-muted">{c.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-line">
          <table className="w-full text-[length:var(--fs-text-sm)]">
            <thead className="bg-surface-2 text-fg-muted">
              <tr>
                <th className="px-3 py-2 text-start font-medium">{c.name}</th>
                <th className="px-3 py-2 text-start font-medium">{c.phone}</th>
                <th className="px-3 py-2 text-start font-medium">{c.cookieEndsAt}</th>
                <th className="px-3 py-2 text-start font-medium">{c.lastSeenAt}</th>
                <th className="px-3 py-2 text-start font-medium">{c.lastLinkAt}</th>
              </tr>
            </thead>
            <tbody>
              {list.rows.map((row) => (
                <tr key={row.userId} className="border-t border-line">
                  <td className="px-3 py-2">
                    <Link href={`/admin/students/${row.userId}`} className="text-accent-text hover:underline">
                      {row.name}
                    </Link>
                  </td>
                  <td className="px-3 py-2 [direction:ltr] [unicode-bidi:isolate]">{row.phone}</td>
                  <td className="px-3 py-2">{day(row.cookieEndsAt)}</td>
                  <td className="px-3 py-2">{day(row.lastSeenAt)}</td>
                  <td className="px-3 py-2">{day(row.lastLinkAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
