import { describe, expect, it } from 'vitest';
import type { PracticePublicSetSummary } from '@ayman/contracts/practice';
import { safeNext } from '@/lib/safe-next';
import { isPracticeNext, practiceGateHref, practiceHomeTarget, practiceSetApiPath } from './paths';

const set = (over: Partial<PracticePublicSetSummary>): PracticePublicSetSummary => ({
  year: 2,
  track: 'arabic',
  lessonCode: '2-1',
  title: 't',
  unitTitle: null,
  articleSlug: null,
  questionCount: 20,
  ...over,
});

describe('the sign-up gate', () => {
  it('sends a visitor to /register with the quiz and ?start=1 as `next`', () => {
    expect(practiceGateHref(2, 'arabic', '2-1')).toBe('/register?next=%2Fpractice%2F2%2Farabic%2F2-1%3Fstart%3D1');
  });

  it('builds a `next` that safeNext keeps byte for byte — or the visitor lands on the dashboard', () => {
    const next = new URL(practiceGateHref(1, 'languages', '6-10'), 'https://x.invalid').searchParams.get('next');
    expect(safeNext(next)).toBe('/practice/1/languages/6-10?start=1');
  });

  it('recognises a practice quiz `next`, and nothing else', () => {
    expect(isPracticeNext('/practice/2/arabic/2-1?start=1')).toBe(true);
    expect(isPracticeNext('/practice/2/arabic/2-1')).toBe(true);
    expect(isPracticeNext('/practice/2/arabic')).toBe(false);
    expect(isPracticeNext('/practice')).toBe(false);
    expect(isPracticeNext('/courses/x')).toBe(false);
    expect(isPracticeNext(null)).toBe(false);
  });

  it('asks the signed-in API route for the questions', () => {
    expect(practiceSetApiPath(2, 'languages', '3-2')).toBe('/api/practice/sets/2/languages/3-2');
  });
});

describe('practiceHomeTarget — the dashboard card’s link', () => {
  const sets = [set({}), set({ track: 'languages' }), set({ year: 1, lessonCode: '1-1' })];

  it('goes to the student’s own year and track', () => {
    expect(practiceHomeTarget(sets, { year: 2, schoolStream: 'languages' })).toEqual({
      href: '/practice/2/languages',
      year: 2,
      track: 'languages',
    });
    expect(practiceHomeTarget(sets, { year: 2, schoolStream: 'general' }).href).toBe('/practice/2/arabic');
  });

  it('stops at the year’s track chooser when the stream is unknown or has no sets', () => {
    expect(practiceHomeTarget(sets, { year: 2, schoolStream: null })).toEqual({ href: '/practice/2', year: 2, track: null });
    expect(practiceHomeTarget(sets, { year: 1, schoolStream: 'languages' }).href).toBe('/practice/1');
  });

  it('falls back to the index with no year, or a year with nothing published', () => {
    expect(practiceHomeTarget(sets, { year: null, schoolStream: 'general' }).href).toBe('/practice');
    expect(practiceHomeTarget(sets, { year: 3, schoolStream: 'general' }).href).toBe('/practice');
    expect(practiceHomeTarget([set({})], { year: 1, schoolStream: 'general' }).href).toBe('/practice');
  });
});
