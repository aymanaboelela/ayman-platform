import type { PracticePublicSetSummary, PracticeTrack, PracticeYear } from '@ayman/contracts/practice';

/**
 * «اختبارات مجانية» — the URLs, with no server-only import, so the runner (a
 * Client Component) can build the same links the pages do. `catalog.ts`
 * re-exports `practicePath` and keeps the `'use cache'` loaders.
 */

export function practicePath(year: PracticeYear, track?: PracticeTrack, lessonCode?: string): string {
  if (!track) return `/practice/${year}`;
  return lessonCode ? `/practice/${year}/${track}/${lessonCode}` : `/practice/${year}/${track}`;
}

/** The signed-in read the runner makes from the browser. */
export function practiceSetApiPath(year: PracticeYear, track: PracticeTrack, lessonCode: string): string {
  return `/api/practice/sets/${year}/${track}/${encodeURIComponent(lessonCode)}`;
}

/**
 * The query flag a quiz URL carries back from `/register` / `/login`: the
 * visitor already pressed «بدء الاختبار» once, so after signing in the runner
 * starts by itself instead of asking a second time.
 */
export const PRACTICE_START_PARAM = 'start';

/**
 * Where «بدء الاختبار» sends a visitor with no session: the sign-UP form
 * (someone arriving from a search has no account yet; the form links to
 * `/login` with the same `next`), returning to this quiz with
 * `?start=1`. `next` survives onboarding — `register-form.tsx` forwards it.
 */
export function practiceGateHref(year: PracticeYear, track: PracticeTrack, lessonCode: string): string {
  const back = `${practicePath(year, track, lessonCode)}?${PRACTICE_START_PARAM}=1`;
  return `/register?next=${encodeURIComponent(back)}`;
}

/** Is this (validated) `next` a practice quiz? The auth pages swap their notice on it. */
export function isPracticeNext(next: string | null): boolean {
  return next !== null && /^\/practice\/[12]\/(arabic|languages)\/\d{1,2}-\d{1,2}(\?|$)/.test(next);
}

/**
 * The student's own corner of `/practice`, from the profile: their year and
 * school stream (`general` → the Arabic track, `languages` → Languages).
 * Falls back a level at a time — no stream → the year's track chooser, a year
 * with no sets (or none on the profile) → the index — so the dashboard card
 * never links to an empty page.
 */
export function practiceHomeTarget(
  sets: readonly PracticePublicSetSummary[],
  profile: { year: number | null; schoolStream: 'general' | 'languages' | null },
): { href: string; year: PracticeYear | null; track: PracticeTrack | null } {
  const year = profile.year === 1 || profile.year === 2 ? profile.year : null;
  if (year === null || !sets.some((s) => s.year === year)) return { href: '/practice', year: null, track: null };
  const track: PracticeTrack | null =
    profile.schoolStream === 'languages' ? 'languages' : profile.schoolStream === 'general' ? 'arabic' : null;
  if (track === null || !sets.some((s) => s.year === year && s.track === track)) {
    return { href: practicePath(year), year, track: null };
  }
  return { href: practicePath(year, track), year, track };
}
