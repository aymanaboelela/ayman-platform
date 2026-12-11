import type Redis from 'ioredis';

/**
 * What the live features have spent from the YouTube project today.
 *
 * ## Why a ledger at all
 *
 * The Google Cloud project's 10,000 units a day are shared by EVERYTHING
 * YouTube on the stack — the «يوتيوب» studio, the video mirror's lookups — and
 * possibly by other stacks on the same project. The chat bridge is the one
 * feature that spends on a clock rather than on a press, so it is the one that
 * must stop by itself: past the cap (`liveDailyUnits`) the bridge stops polling and
 * stops posting to YouTube, while the platform chat and the broadcast itself
 * carry on untouched. The status look (3 units) is counted too but never
 * refused — a broadcast whose state cannot be read is worse than a chat that
 * goes quiet.
 *
 * ## The day is Pacific
 *
 * Google resets quota at midnight Pacific Time, so the key is that date.
 */
export const LIVE_DAILY_UNITS_DEFAULT = 6_000;

/**
 * The cap: `LIVE_YOUTUBE_DAILY_UNITS` (validated by `env.ts` at boot), or
 * 6,000. Every stack has its OWN Google Cloud project (its own 10,000 a day),
 * so the cap is per project, the same default everywhere, and the rest of
 * that project is left to the studio and the video mirror.
 */
export function liveDailyUnits(raw = process.env.LIVE_YOUTUBE_DAILY_UNITS): number {
  const value = raw?.trim();
  return value && /^\d+$/.test(value) ? Math.min(Number(value), 10_000) : LIVE_DAILY_UNITS_DEFAULT;
}

/** Official per-call costs — see the note on the live methods in `youtube-api.client.ts`. */
export const UNITS = {
  statusLook: 3,
  chatList: 5,
  chatInsert: 20,
  chatDelete: 20,
  chatBan: 200,
  broadcastUpdate: 2, // liveBroadcasts.list (1) to read the current state + update (1)
  videoUpdate: 51, // videos.list (1) + videos.update (50), read-modify-write
  thumbnail: 50,
  playlistList: 1,
  playlistItem: 50,
  // Not in Google's cost table (2026-12); counted like the other writes that are.
  cuepoint: 50,
} as const;

export function pacificDay(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

const keyFor = (now: Date) => `live:quota:${pacificDay(now)}`;

export class LiveQuota {
  constructor(private readonly redis: Redis, private readonly cap = liveDailyUnits()) {}

  get dailyCap(): number {
    return this.cap;
  }

  /** Units spent today, for the screen. `0` when the ledger cannot be read (`reserve` then refuses). */
  async spent(now = new Date()): Promise<number> {
    return (await this.read(now)) ?? 0;
  }

  private async read(now: Date): Promise<number | null> {
    try {
      return Number((await this.redis.get(keyFor(now))) ?? 0) || 0;
    } catch {
      return null;
    }
  }

  /**
   * Take `units` from today's cap BEFORE the call, atomically (INCRBY), so two
   * processes cannot both squeeze through the last few units. Google charges
   * a failed call too, so a reservation is never handed back afterwards —
   * only when it is refused here for crossing the cap. Fails closed: a
   * Redis that cannot count means no YouTube call.
   */
  async reserve(units: number, now = new Date()): Promise<boolean> {
    const key = keyFor(now);
    try {
      const total = await this.redis.incrby(key, units);
      await this.redis.expire(key, 2 * 86_400);
      if (total > this.cap) {
        await this.redis.decrby(key, units);
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Count a call that is never refused (the status look, a teacher's press on
   * «حفظ»). A failed write is followed by a failed `reserve` on the same
   * Redis, so the clock-driven side is already stopping.
   */
  async spend(units: number, now = new Date()): Promise<void> {
    const key = keyFor(now);
    try {
      await this.redis.incrby(key, units);
      await this.redis.expire(key, 2 * 86_400);
    } catch {
      // see above
    }
  }
}
