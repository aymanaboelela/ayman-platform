import { notFound, redirect } from 'next/navigation';
import { liveCopy } from '@ayman/contracts/copy/live';
import { LiveWatchSchema, type LiveWatch } from '@ayman/contracts/live';
import { ApiRequestError } from '@/lib/api';
import { apiGetAuthed } from '@/lib/api-server';
import { getSession } from '@/lib/session';
import { LiveWatchView } from '@/components/live/live-watch';
import '../live.css';

export const metadata = { title: liveCopy.nav };

/**
 * `/live/:id` — one broadcast, for the students it is for. Who that is, is
 * the API's decision (a live grant on one of its courses); this page only
 * renders the answer, including «للمشتركين بس» for everyone else.
 */
export default async function LiveWatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  let watch: LiveWatch;
  try {
    watch = await apiGetAuthed(`/api/live/${encodeURIComponent(id)}`, LiveWatchSchema);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) redirect(`/login?next=${encodeURIComponent(`/live/${id}`)}`);
    if (error instanceof ApiRequestError && error.status === 404) notFound();
    if (error instanceof ApiRequestError && error.status === 403) {
      return (
        <main className="live-watch">
          <section className="live-watch__empty">
            <h1>{liveCopy.watch.notAllowedTitle}</h1>
            <p>{liveCopy.watch.notAllowedBody}</p>
          </section>
        </main>
      );
    }
    throw error;
  }

  const session = await getSession();
  return <LiveWatchView watch={watch} watermark={session?.name ?? null} />;
}
