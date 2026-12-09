import { liveCopy } from '@ayman/contracts/copy/live';

const e = liveCopy.admin.errors;

/**
 * What «البث المباشر» says when the API refused, from the status and the
 * parsed body (`{ message, code? }` — `all-exceptions.filter.ts`).
 *
 *   · `live_not_enabled`      the channel never switched live on — the
 *                             first-time, up-to-24-hours step on YouTube;
 *   · `live_not_ready`        «ابدأ» before the encoder is pushing;
 *   · `youtube_not_connected` no channel, or the grant was revoked;
 *   · `youtube_quota`         the day's 10,000 units are gone;
 *   · `youtube`               Google's own sentence, shown as is.
 */
export function liveErrorText(status: number | null, payload: unknown): string {
  const body = (payload && typeof payload === 'object' ? payload : {}) as { message?: unknown; code?: unknown };
  const message = typeof body.message === 'string' ? body.message : '';
  if (body.code === 'live_not_enabled') return e.liveNotEnabled;
  if (body.code === 'live_not_ready') return e.notReady;
  if (body.code === 'youtube_not_connected') return e.notConnected;
  if (body.code === 'youtube_quota') return e.quota;
  if (body.code === 'youtube' && message) return e.youtube(message);
  if (status === 429) return e.throttled;
  return e.generic;
}
