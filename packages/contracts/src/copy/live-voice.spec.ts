import { describe, expect, it } from 'vitest';
import { liveCopy } from '@ayman/contracts/copy/live';

/**
 * «البث المباشر» — held to the tripwire its siblings carry. A student reads
 * the banner and the watch page on the way into a broadcast; the platform
 * never asks boy or girl, so neither does a single word here. The admin block
 * is walked too: it is staff copy, but staff are not all one gender either.
 *
 * Whole tokens only, like the others: a tripwire, not a proof.
 */
const MASCULINE_ONLY = new Set([
  'ابدأ',
  'اقفل',
  'امسح',
  'جهّز',
  'اضغط',
  'ادخل',
  'افتح',
  'حاول',
  'جرّب',
  'جرب',
  'شوف',
  'خد',
  'كمّل',
  'كمل',
  'اختار',
  'استنى',
  'سيبه',
  'إنت',
  'انت',
  'معاك',
  'ليك',
  'عليك',
  'بيك',
  'مشترك',
  'غيّر',
  'افصل',
  'اكتب',
  'جيب',
  'ارفع',
]);

/** Every word on the screen: strings, and what the copy functions return. */
function words(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (typeof value === 'function') out.push(String((value as (...a: unknown[]) => unknown)('س', 'ص')));
  else if (Array.isArray(value)) value.forEach((item) => words(item, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((item) => words(item, out));
  return out;
}

describe('live copy voice', () => {
  it('never addresses the reader in the masculine', () => {
    const offending = words(liveCopy)
      .flatMap((sentence) => sentence.split(/[\s،.؟!—:«»()]+/u))
      .filter((token) => MASCULINE_ONLY.has(token));
    expect(offending).toEqual([]);
  });

  it('gives students no YouTube link or address', () => {
    const studentFacing = words({ banner: liveCopy.banner, watch: liveCopy.watch, chat: liveCopy.chat, notification: liveCopy.notification });
    expect(studentFacing.filter((s) => /youtu|يوتيوب/i.test(s))).toEqual([]);
  });
});
