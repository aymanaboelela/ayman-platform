import { Skeleton } from '@ayman/ui/components/skeleton';
import { RouteLoadingWatchdog } from '@/components/route-loading-watchdog';
import './live.css';

/** «البث المباشر» while the channel and broadcasts are read: hero, then cards. */
export default function Loading() {
  return (
    <div className="live" aria-busy="true">
      <RouteLoadingWatchdog />
      <Skeleton className="h-28 rounded-[var(--r-lg)]" />
      {Array.from({ length: 3 }, (_, index) => (
        <Skeleton key={index} className="h-40 rounded-[var(--r-lg)]" />
      ))}
    </div>
  );
}
