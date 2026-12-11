import { describe, expect, it } from 'vitest';
import { liveCopy } from '@ayman/contracts/copy/live';
import { liveChatErrorText, liveErrorText } from './errors';

const e = liveCopy.admin.errors;

describe('liveErrorText — the studio additions', () => {
  it('names exactly the parts YouTube refused in a partial save', () => {
    const text = liveErrorText(502, { code: 'live_partial_save', parts: ['ads', 'playlist'], reason: 'not eligible', message: 'x' });
    expect(text).toBe(e.partialSave(`${e.partialParts.ads}، ${e.partialParts.playlist}`, 'not eligible'));
  });

  it('reads the rehearsal, ad-break and lecture refusals in their own words', () => {
    expect(liveErrorText(409, { code: 'live_test_public' })).toBe(e.testPublic);
    expect(liveErrorText(409, { code: 'live_not_live' })).toBe(e.notLive);
    expect(liveErrorText(409, { code: 'live_lesson_exists' })).toBe(e.lessonExists);
    expect(liveErrorText(409, { code: 'live_lesson_not_ended' })).toBe(e.lessonNotEnded);
  });
});

describe('liveChatErrorText — slow mode and subscribers only', () => {
  it('says how long slow mode waits, and falls back to the plain cooldown', () => {
    expect(liveChatErrorText(429, { code: 'live_chat_slow', seconds: 60 })).toBe(liveCopy.chat.slowFor(60));
    expect(liveChatErrorText(429, { code: 'live_chat_slow', seconds: null })).toBe(liveCopy.chat.slow);
  });

  it('tells a non-subscriber the chat is for subscribers', () => {
    expect(liveChatErrorText(403, { code: 'live_chat_subscribers_only' })).toBe(liveCopy.chat.subscribersOnly);
  });
});
