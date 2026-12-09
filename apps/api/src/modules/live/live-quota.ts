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
 * must stop by itself: past `LIVE_DAILY_UNITS` the bridge stops polling and
 * stops posting to YouTube, while the platform chat and the broadcast itself
 * carry on untouched. The status look (3 units) is counted too but never
 * refused — a broadcast whose state cannot be read is worse than a chat that
 * goes quiet.
 *
 * ## The day is Pacific
 *
 * Google resets quota at midnight Pacific Time, so the key is that date.
 */
export const LIVE_DAILY_UNITS = 3_000;

/** Official per-call costs — see the note on the live methods in `youtube-api.client.ts`. */
export const UNITS = {
  statusLook: 3,
  chatList: 5,
  chatInsert: 20,
  chatDelete: 20,
  chatBan: 200,
  broadcastUpdate: 1,
  videoUpdate: 51, // videos.list (1) + videos.update (50), read-modify-write
  thumbnail: 50,
} as const;

export function pacificDay(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

const keyFor = (now: Date) => `live:quota:${pacificDay(now)}`;

export class LiveQuota {
  constructor(private readonly redis: Redis, private readonly cap = LIVE_DAILY_UNITS) {}

  get dailyCap(): number {
    return this.cap;
  }

  /** Units spent today, for the screen. `0` when the ledger cannot be read — see `fits`. */
  async spent(now = new Date()): Promise<number> {
    return (await this.read(now)) ?? 0;
  }

  /**
   * Would `units` more still fit under today's cap?
   *
   * FAILS CLOSED: with Redis down the ledger is blind, and a blind clock-driven
   * poller is exactly what would burn the shared project's 10,000 units. So
   * the YouTube side of the chat stops until Redis is back; the platform chat
   * and the broadcast itself do not ask this question and carry on.
   */
  async fits(units: number, now = new Date()): Promise<boolean> {
    const spent = await this.read(now);
    return spent !== null && spent + units <= this.cap;
  }

  private async read(now: Date): Promise<number | null> {
    try {
      return Number((await this.redis.get(keyFor(now))) ?? 0) || 0;
    } catch {
      return null;
    }
  }

  async spend(units: number, now = new Date()): Promise<void> {
    const key = keyFor(now);
    try {
      await this.redis.incrby(key, units);
      await this.redis.expire(key, 2 * 86_400);
    } catch {
      // A write that fails here is followed by a `fits` that fails too (same
      // Redis), so the bridge is already stopping; the broadcast's own status
      // look never depends on the ledger.
    }
  }
}
