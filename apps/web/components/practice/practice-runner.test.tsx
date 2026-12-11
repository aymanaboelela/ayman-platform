import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { practiceCopy as p } from '@ayman/contracts/copy/practice';
import type { PracticePublicSet, PracticePublicSetSummary } from '@ayman/contracts/practice';
import { PracticeRunner, type PracticeLoad } from './practice-runner';

const SET: PracticePublicSet = {
  year: 2,
  track: 'arabic',
  lessonCode: '9-1',
  title: 'درس تجريبي',
  unitTitle: null,
  articleSlug: null,
  questionCount: 2,
  questions: [
    {
      id: '00000000-0000-7000-8000-00000000000a',
      type: 'mcq',
      stem: 'السؤال الأول؟',
      options: ['صح ده', 'غلط ١', 'غلط ٢', 'غلط ٣'],
      answer: 0,
      explanation: 'لأن الأول هو الصح.',
    },
    {
      id: '00000000-0000-7000-8000-00000000000b',
      type: 'tf',
      stem: 'العبارة دي غلط.',
      options: [],
      answer: 1,
      explanation: 'العبارة غلط فعلًا.',
    },
  ],
};

const { questions: _questions, ...SUMMARY } = SET;
const summary: PracticePublicSetSummary = SUMMARY;

const signedIn = vi.fn(async (): Promise<PracticeLoad> => ({ kind: 'ok', set: SET }));

const renderRunner = (load: (s: PracticePublicSetSummary) => Promise<PracticeLoad> = signedIn) =>
  render(<PracticeRunner summary={summary} articleHref="/news/x" courseHref="/courses/y" load={load} />);

/** Clicks «بدء الاختبار» and waits for the first question. */
async function startQuiz() {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(p.run.start) }));
  await screen.findByText('السؤال الأول؟');
}

beforeEach(() => {
  localStorage.clear();
  signedIn.mockClear();
  window.history.replaceState(null, '', '/practice/2/arabic/9-1');
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('<PracticeRunner>', () => {
  it('starts on an intro, so the prerendered page has no shuffled options in it', () => {
    renderRunner();
    expect(screen.queryByText('السؤال الأول؟')).toBeNull();
    expect(screen.getByRole('button', { name: new RegExp(p.run.start) })).toBeTruthy();
  });

  it('marks a wrong pick, shows the right answer and the explanation, then scores the attempt', async () => {
    renderRunner();
    await startQuiz();

    fireEvent.click(screen.getByRole('button', { name: /غلط ١/ }));
    expect(screen.getByText(p.run.wrong)).toBeTruthy();
    expect(screen.getByText('لأن الأول هو الصح.')).toBeTruthy();
    // Locked after the first pick — a second click cannot change the score.
    expect((screen.getByRole('button', { name: /صح ده/ }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: new RegExp(p.run.next) }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${p.run.false}`) }));
    expect(screen.getByText(p.run.correct)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(p.run.finish) }));
    expect(screen.getByText('1 من 2')).toBeTruthy();
    expect(screen.getByText(p.result.bands.review.label)).toBeTruthy();
    // The miss is listed for review, the hit is not.
    expect(screen.getByText('السؤال الأول؟')).toBeTruthy();
    expect(screen.queryByText('العبارة دي غلط.')).toBeNull();
    expect(JSON.parse(localStorage.getItem('practice:v1:2-9-1')!)).toEqual({ score: 1, total: 2 });
  });

  it('fetches the questions only on start, and reuses them for «إعادة الاختبار»', async () => {
    renderRunner();
    expect(signedIn).not.toHaveBeenCalled();
    await startQuiz();
    expect(signedIn).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /صح ده/ }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(p.run.next) }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${p.run.false}`) }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(p.run.finish) }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(p.result.retry) }));
    expect(screen.getByText('السؤال الأول؟')).toBeTruthy();
    expect(signedIn).toHaveBeenCalledTimes(1);
  });

  it('sends a visitor with no session to sign up, coming back to this quiz with ?start=1', async () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign, href: window.location.href });
    renderRunner(async () => ({ kind: 'signin' }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(p.run.start) }));
    await waitFor(() => expect(assign).toHaveBeenCalledTimes(1));
    expect(assign).toHaveBeenCalledWith('/register?next=%2Fpractice%2F2%2Farabic%2F9-1%3Fstart%3D1');
    // The button stays disabled on the way out — no second press.
    expect((screen.getByRole('button', { name: new RegExp(p.gate.loading) }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByText('السؤال الأول؟')).toBeNull();
  });

  it('starts by itself when it comes back with ?start=1, and drops the flag from the URL', async () => {
    window.history.replaceState(null, '', '/practice/2/arabic/9-1?start=1');
    renderRunner();
    await screen.findByText('السؤال الأول؟');
    expect(window.location.search).toBe('');
    expect(signedIn).toHaveBeenCalledTimes(1);
  });

  it('does not start by itself without the flag', async () => {
    renderRunner();
    await act(async () => {});
    expect(signedIn).not.toHaveBeenCalled();
    expect(screen.queryByText('السؤال الأول؟')).toBeNull();
  });

  it('says so when the questions fail to load, and tries again on the next press', async () => {
    const load = vi
      .fn<(s: PracticePublicSetSummary) => Promise<PracticeLoad>>()
      .mockResolvedValueOnce({ kind: 'failed' })
      .mockResolvedValueOnce({ kind: 'ok', set: SET });
    renderRunner(load);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(p.run.start) }));
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', p.gate.failed);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(p.gate.retry) }));
    await screen.findByText('السؤال الأول؟');
    expect(load).toHaveBeenCalledTimes(2);
  });
});
