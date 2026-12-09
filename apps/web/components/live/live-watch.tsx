'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Radio } from 'lucide-react';
import { liveCopy } from '@ayman/contracts/copy/live';
import type { LiveWatch } from '@ayman/contracts/live';
import { VideoLesson } from '@/components/player/video-lesson';
import { LiveChat } from './live-chat';

const w = liveCopy.watch;

/** While the broadcast has not started (or is on air), look again this often. */
const REFRESH_MS = 20_000;

function when(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Africa/Cairo',
  }).format(new Date(iso));
}

const noop = () => undefined;

/**
 * «البث المباشر» for a student. The broadcast plays through the SAME chrome as
 * a lecture (`VideoLesson`): YouTube's own controls hidden behind our bar,
 * the student's name moving across the picture, and our R2 copy of the
 * recording first once it exists — for the tablet that blocks YouTube. No
 * progress is recorded (`trackProgress={false}`): there is no lesson.
 *
 * The page re-reads itself while it is waiting (it starts by itself the
 * moment YouTube reports it live) and while on air (so the end shows).
 */
export function LiveWatchView({ watch, watermark }: { watch: LiveWatch; watermark: string | null }) {
  const router = useRouter();
  const pending = watch.status === 'scheduled' || watch.status === 'waiting' || watch.status === 'live';

  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh();
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [pending, router]);

  return (
    <main className="live-watch">
      <Link href="/dashboard" className="live-watch__back">
        <ArrowRight className="size-4" aria-hidden="true" />
        {w.back}
      </Link>

      <header className="live-watch__head">
        {watch.status === 'live' ? (
          <span className="live-watch__badge live-watch__badge--live">
            <span className="live-strip__dot" aria-hidden="true" />
            {w.liveBadge}
          </span>
        ) : watch.status === 'ended' ? (
          <span className="live-watch__badge">{w.recordingBadge}</span>
        ) : null}
        <h1 className="live-watch__title">{watch.title}</h1>
      </header>

      {watch.video ? (
        <div className="live-watch__player">
          <VideoLesson
            lessonId={watch.id}
            video={watch.video}
            title={watch.title}
            resumeAt={0}
            onProgress={noop}
            onError={noop}
            watermark={watermark}
            trackProgress={false}
          />
          {watch.status === 'ended' && watch.scheduledDeleteAt ? (
            <p className="live-watch__note">{w.recordingUntil(when(watch.scheduledDeleteAt))}</p>
          ) : null}
        </div>
      ) : watch.status === 'deleted' ? (
        <section className="live-watch__empty">
          <h2>{w.deletedTitle}</h2>
          <p>{w.deletedBody}</p>
        </section>
      ) : watch.status === 'ended' ? (
        <section className="live-watch__empty">
          <p>{w.endedNoRecording}</p>
        </section>
      ) : (
        <section className="live-watch__empty">
          <Radio className="size-10" aria-hidden="true" />
          <h2>{w.waitingTitle}</h2>
          <p>{watch.scheduledStartAt && watch.status === 'scheduled' ? w.waitingAt(when(watch.scheduledStartAt)) : w.waitingSoon}</p>
        </section>
      )}

      <LiveChat liveId={watch.id} open={pending} />
    </main>
  );
}
