'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Radio } from 'lucide-react';
import { liveCopy } from '@ayman/contracts/copy/live';
import type { LiveNow } from '@ayman/contracts/live';
import { apiGetNarrow } from '@/lib/api';

const b = liveCopy.banner;

/** Gentle: the API reads its own table, but every student on the page asks. */
const POLL_MS = 60_000;

type Item = LiveNow['items'][number];

/**
 * Hand-narrowed rather than `LiveNowSchema.parse` — this sits on the
 * dashboard of every student, and a Zod schema would drag the library into
 * that bundle to check four strings (see `apiGetNarrow`).
 */
function narrow(value: unknown): LiveNow {
  const items = (value as { items?: unknown })?.items;
  if (!Array.isArray(items)) throw new Error('unexpected live/now shape');
  return {
    items: items.flatMap((raw): Item[] => {
      const item = raw as Record<string, unknown>;
      if (typeof item.id !== 'string' || typeof item.title !== 'string') return [];
      const status = item.status === 'live' || item.status === 'waiting' || item.status === 'scheduled' ? item.status : null;
      if (!status) return [];
      return [
        {
          id: item.id,
          title: item.title,
          status,
          scheduledStartAt: typeof item.scheduledStartAt === 'string' ? item.scheduledStartAt : null,
          startedAt: typeof item.startedAt === 'string' ? item.startedAt : null,
        },
      ];
    }),
  };
}

function at(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' }).format(new Date(iso));
}

/**
 * «لايف دلوقتي» — a strip at the top of the dashboard while a broadcast this
 * student may watch is on air (or due within the hour). Renders nothing
 * otherwise, and nothing at all on a stack without the feature (the route
 * answers 404 there, and the strip stops asking).
 */
export function LiveNowBanner() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let stopped = false;
    const load = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const now = await apiGetNarrow('/api/live/now', narrow);
        if (!stopped) setItems(now.items);
      } catch {
        // Offline, signed out, or no live feature here: show nothing.
      }
    };
    void load();
    const timer = window.setInterval(load, POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, []);

  const item = items.find((candidate) => candidate.status === 'live') ?? items[0];
  if (!item) return null;
  const onAir = item.status === 'live';

  return (
    <Link href={`/live/${encodeURIComponent(item.id)}`} className="live-strip" data-on-air={onAir ? 'true' : 'false'}>
      <span className="live-strip__badge">
        {onAir ? <span className="live-strip__dot" aria-hidden="true" /> : <Radio className="size-4" aria-hidden="true" />}
        {onAir ? b.live : b.soon}
      </span>
      <span className="live-strip__title">{item.title}</span>
      {!onAir && item.scheduledStartAt ? <span className="live-strip__when">{b.startsAt(at(item.scheduledStartAt))}</span> : null}
      <span className="live-strip__cta">{b.cta}</span>
    </Link>
  );
}
