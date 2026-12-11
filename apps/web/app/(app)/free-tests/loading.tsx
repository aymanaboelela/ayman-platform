import { Skeleton } from '@ayman/ui/components/skeleton';
import { RouteLoadingWatchdog } from '@/components/route-loading-watchdog';

export default function FreeTestsLoading() {
  return (
    <main className="mx-auto w-full max-w-[var(--w-app)] px-4 py-6 md:px-6 md:py-8">
      <RouteLoadingWatchdog />
      <Skeleton width="full" className="h-32 rounded-lg" />
      <Skeleton width="narrow" className="mt-8 h-6 max-w-48" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton width="full" className="h-36 rounded-lg" />
        <Skeleton width="full" className="h-36 rounded-lg" />
        <Skeleton width="full" className="h-36 rounded-lg" />
      </div>
    </main>
  );
}
