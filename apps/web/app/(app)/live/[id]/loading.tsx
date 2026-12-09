import { Skeleton } from '@ayman/ui/components/skeleton';
import { RouteLoadingWatchdog } from '@/components/route-loading-watchdog';
import '../live.css';

/** The watch page's shape — back link, title, then a 16/9 player — so nothing jumps. */
export default function Loading() {
  return (
    <main className="live-watch" aria-busy="true">
      <RouteLoadingWatchdog />
      <Skeleton width="narrow" className="h-4 max-w-24" />
      <Skeleton width="wide" className="h-8 max-w-96" />
      <Skeleton className="aspect-[16/9] h-auto w-full rounded-[var(--r-lg)]" />
    </main>
  );
}
