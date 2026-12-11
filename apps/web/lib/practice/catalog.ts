import { cacheLife, cacheTag } from 'next/cache';
import {
  PracticePublicListSchema,
  type PracticePublicList,
  type PracticePublicSetSummary,
  type PracticeTrack,
  type PracticeYear,
} from '@ayman/contracts/practice';
import { apiGet } from '@/lib/api';
import { TAG_PRACTICE } from '@/lib/cache-tags';
import { IS_AYMAN } from '@/lib/tenant';
import { practicePath } from './paths';

export { practicePath };

/**
 * «اختبارات مجانية» — loaders and the presentation the public pages share.
 *
 * The sets live in the database and are managed from `/admin/practice`
 * (`@ayman/contracts/practice` explains why they are not question-bank rows).
 * Every read here is `'use cache'` under `TAG_PRACTICE`, which each dashboard
 * action invalidates, so an edit shows up on the next request rather than
 * after `cacheLife` runs out.
 *
 * ⚠️ `…OrEmpty` on the list, like `getNewsListOrEmpty`: the landing page, the
 * sitemap and the index render inside `docker build`, where no API answers,
 * and on a stack whose `practice.enabled` flag is off the API 404s. Both mean
 * «no sets», never a thrown render.
 */

export type { PracticeTrack, PracticeYear };

export async function getPracticeListOrEmpty(): Promise<PracticePublicList> {
  'use cache';
  cacheLife('minutes');
  cacheTag(TAG_PRACTICE);
  try {
    return await apiGet('/api/practice/sets', PracticePublicListSchema);
  } catch {
    return { sets: [] };
  }
}

/**
 * Does «اختبارات مجانية» exist on this stack?
 *
 * Always on Ayman's — byte-for-byte what the pages did when they were gated
 * on `IS_AYMAN`. On a teacher's stack (owner, 2026-11-08: «الفيتشر تشتغل
 * عندهم»): once the teacher has switched `practice.enabled` on AND published
 * at least one set. The API answers 404 while the flag is off, which the list
 * reader turns into «no sets», so one read decides both.
 *
 * ⚠️ That read is `'use cache'`d and `next build` has no API, so for the
 * first minutes after a deploy a teacher's `/practice` can 404 until the
 * entry revalidates. The footer link and the landing invite read the same
 * entry, so nothing links INTO that window.
 */
export async function practiceIsOpen(): Promise<boolean> {
  if (IS_AYMAN) return true;
  const { sets } = await getPracticeListOrEmpty();
  return sets.length > 0;
}

/**
 * Where «اشترك في الكورس» goes from a finished set. Ayman's course slugs are
 * his own; a teacher's catalogue has different ones, so their stacks send
 * the student to the catalogue instead of a 404.
 */
export function practiceCourseHref(year: PracticeYear, track: PracticeTrack): string {
  return IS_AYMAN ? `/courses/${practiceCourseSlug(year, track)}` : '/courses';
}

/**
 * One set's SUMMARY — title, unit, article, question count — or `null`
 * (missing, unpublished, or the feature off). Read out of the public list,
 * which is everything the lesson page prints and everything a crawler needs.
 *
 * ⚠️ The questions and their key are NOT here, and must never be fetched on
 * the server: since 2026-12-11 `GET /api/practice/sets/:year/:track/:code`
 * needs a session (a visitor makes an account to take the quiz), and a server
 * render would have to forward the cookie into a `'use cache'` entry shared by
 * every visitor. The runner fetches them from the browser when the quiz
 * starts — `practiceSetApiPath`.
 */
export async function getPracticeSummary(
  year: PracticeYear,
  track: PracticeTrack,
  lessonCode: string,
): Promise<PracticePublicSetSummary | null> {
  const { sets } = await getPracticeListOrEmpty();
  return sets.find((s) => s.year === year && s.track === track && s.lessonCode === lessonCode) ?? null;
}

// ── URLs ─────────────────────────────────────────────────────────────────

export function parsePracticeYear(raw: string): PracticeYear | null {
  return raw === '1' ? 1 : raw === '2' ? 2 : null;
}

export function parsePracticeTrack(raw: string): PracticeTrack | null {
  return raw === 'arabic' || raw === 'languages' ? raw : null;
}

export const LESSON_CODE = /^\d{1,2}-\d{1,2}$/;

/** The Arabic-track course each year's CTA opens; the Languages one for `languages`. */
export function practiceCourseSlug(year: PracticeYear, track: PracticeTrack): string {
  return `programming-cs-year${year}-2027-${track === 'languages' ? 'languages' : 'general'}`;
}

// ── presentation ─────────────────────────────────────────────────────────

/** One of four colour families the page has tokens for; see `practice.css`. */
export type PracticeTone = 'accent' | 'ok' | 'info' | 'warn';

/** A lucide icon name, resolved in `components/practice/unit-icon.tsx`. */
export type PracticeIcon =
  | 'cpu'
  | 'shield'
  | 'globe'
  | 'palette'
  | 'info'
  | 'scale'
  | 'lock'
  | 'binary'
  | 'book';

/**
 * The look of each known unit. Keyed on (year, unit number) — the number is
 * the part of the lesson code before the dash — so it holds for both tracks
 * and for any lesson the dashboard adds later. An unknown unit cycles through
 * the four tones with a book icon rather than going grey.
 */
const UNIT_LOOK: Record<string, { tone: PracticeTone; icon: PracticeIcon }> = {
  '1-1': { tone: 'info', icon: 'info' },
  '1-2': { tone: 'warn', icon: 'scale' },
  '1-3': { tone: 'ok', icon: 'lock' },
  '1-6': { tone: 'accent', icon: 'binary' },
  '2-1': { tone: 'accent', icon: 'cpu' },
  '2-2': { tone: 'ok', icon: 'shield' },
  '2-3': { tone: 'info', icon: 'globe' },
  '2-4': { tone: 'warn', icon: 'palette' },
};
const TONE_CYCLE: readonly PracticeTone[] = ['accent', 'ok', 'info', 'warn'];

export function unitNumber(lessonCode: string): number {
  return Number(lessonCode.split('-')[0]) || 0;
}

function lessonNumber(lessonCode: string): number {
  return Number(lessonCode.split('-')[1]) || 0;
}

export function unitLook(year: PracticeYear, unit: number): { tone: PracticeTone; icon: PracticeIcon } {
  return UNIT_LOOK[`${year}-${unit}`] ?? { tone: TONE_CYCLE[unit % TONE_CYCLE.length]!, icon: 'book' };
}

export interface PracticeUnit {
  number: number;
  title: string;
  tone: PracticeTone;
  icon: PracticeIcon;
  sets: PracticePublicSetSummary[];
}

const ORDINAL: Record<number, string> = {
  1: 'الأولى',
  2: 'الثانية',
  3: 'الثالثة',
  4: 'الرابعة',
  5: 'الخامسة',
  6: 'السادسة',
  7: 'السابعة',
  8: 'الثامنة',
};

/** One year and track's sets, grouped by unit and ordered as the book is. */
export function practiceUnits(
  sets: readonly PracticePublicSetSummary[],
  year: PracticeYear,
  track: PracticeTrack,
): PracticeUnit[] {
  const mine = sets
    .filter((s) => s.year === year && s.track === track)
    .sort(
      (a, b) =>
        unitNumber(a.lessonCode) - unitNumber(b.lessonCode) ||
        lessonNumber(a.lessonCode) - lessonNumber(b.lessonCode),
    );
  const units = new Map<number, PracticeUnit>();
  for (const set of mine) {
    const n = unitNumber(set.lessonCode);
    let unit = units.get(n);
    if (!unit) {
      unit = {
        number: n,
        title: set.unitTitle ?? `الوحدة ${ORDINAL[n] ?? n}`,
        ...unitLook(year, n),
        sets: [],
      };
      units.set(n, unit);
    }
    unit.sets.push(set);
  }
  return [...units.values()];
}

/** «612 سؤال على 29 درس» — for the hero and the landing invite. */
export function practiceTotals(
  sets: readonly PracticePublicSetSummary[],
  filter?: { year?: PracticeYear; track?: PracticeTrack },
): { lessons: number; questions: number } {
  const mine = sets.filter(
    (s) => (!filter?.year || s.year === filter.year) && (!filter?.track || s.track === filter.track),
  );
  return { lessons: mine.length, questions: mine.reduce((n, s) => n + s.questionCount, 0) };
}
