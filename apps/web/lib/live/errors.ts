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
 *   · `live_locked_setting`   latency / auto-start after the broadcast began;
 *   · `live_quota`            the live features' own daily share is spent;
 *   · `youtube`               Google's own sentence, shown as is.
 */
export function liveErrorText(status: number | null, payload: unknown): string {
  const body = (payload && typeof payload === 'object' ? payload : {}) as { message?: unknown; code?: unknown };
  const message = typeof body.message === 'string' ? body.message : '';
  if (body.code === 'live_not_enabled') return e.liveNotEnabled;
  if (body.code === 'live_not_ready') return e.notReady;
  if (body.code === 'youtube_not_connected') return e.notConnected;
  if (body.code === 'youtube_quota') return e.quota;
  if (body.code === 'live_locked_setting') return e.lockedSetting;
  if (body.code === 'live_quota') return e.quotaChat;
  if (body.code === 'live_private_no_mirror') return e.privateNoMirror;
  if (body.code === 'live_private_wait_copy') return e.privateWaitCopy;
  if (body.code === 'live_chat_already_muted') return e.alreadyMuted;
  if (body.code === 'live_month_missing') return e.monthMissing;
  if (body.code === 'live_need_course') return liveCopy.admin.create.needCourse;
  if (body.code === 'live_partial_save') {
    const parts = Array.isArray((body as { parts?: unknown }).parts) ? ((body as { parts: unknown[] }).parts as string[]) : [];
    const reason = typeof (body as { reason?: unknown }).reason === 'string' ? String((body as { reason: string }).reason) : message;
    const what = parts.map((part) => e.partialParts[part] ?? part).join('، ');
    return e.partialSave(what || e.partialParts.snippet!, reason);
  }
  if (body.code === 'live_test_public') return e.testPublic;
  if (body.code === 'live_not_live') return e.notLive;
  if (body.code === 'live_lesson_exists') return e.lessonExists;
  if (body.code === 'live_lesson_not_ended') return e.lessonNotEnded;
  if (body.code === 'live_section_missing') return e.sectionMissing;
  if (body.code === 'youtube' && message) return e.youtube(message);
  if (status === 429) return e.throttled;
  return e.generic;
}

const c = liveCopy.chat;

/** What the student chat says when a POST was refused — `live-chat.service.ts` codes. */
export function liveChatErrorText(status: number | null, payload: unknown): string {
  const code = payload && typeof payload === 'object' ? (payload as { code?: unknown }).code : undefined;
  if (code === 'live_chat_muted') return c.muted;
  if (code === 'live_chat_off') return c.off;
  if (code === 'live_chat_closed') return c.closed;
  if (code === 'live_chat_busy') return c.busy;
  if (code === 'live_chat_subscribers_only') return c.subscribersOnly;
  if (code === 'live_chat_slow' || status === 429) {
    const seconds = payload && typeof payload === 'object' ? (payload as { seconds?: unknown }).seconds : null;
    return typeof seconds === 'number' && seconds > 0 ? c.slowFor(seconds) : c.slow;
  }
  return c.failed;
}
