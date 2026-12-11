import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ClipboardCheck, Gauge, Lightbulb } from 'lucide-react';
import { ProfileMeSchema, copy } from '@ayman/contracts';
import { arabicCount } from '@ayman/contracts/arabic-count';
import { quizExperience } from '@ayman/contracts/copy/quiz-experience';
import { practiceCopy as p } from '@ayman/contracts/copy/practice';
import { formatCopy } from '@ayman/contracts/format';
import { PRACTICE_TRACKS, PRACTICE_YEARS, type PracticeTrack, type PracticeYear } from '@ayman/contracts/practice';
import { apiGetAuthed } from '@/lib/api-server';
import { getPracticeListOrEmpty, practiceIsOpen, practiceTotals, practiceUnits } from '@/lib/practice/catalog';
import { practiceHomeTarget, practicePath } from '@/lib/practice/paths';
import { bestKey } from '@/lib/practice/grade';
import { PracticeBestChip } from '@/components/practice/practice-best-chip';
import { UnitIcon } from '@/components/practice/unit-icon';

import '../../(site)/styles/practice.css';
import '@/components/engagement/engagement.css';
import '@/components/dashboard/practice-home-card.css';
import './free-tests.css';

export const metadata: Metadata = { title: copy.nav.practice };

/**
 * «اختبارات مجانية» inside the student shell — what the rail row opens.
 *
 * ## Why a twin of the public `/practice`
 *
 * The reason `/files` sits next to `/pdfs` and `/store` next to `/books`: the
 * public pages render in the marketing chrome, and a rail row that drops the
 * rail is the defect `student-nav-items.test.ts` exists to stop. This page
 * lists the student's OWN year and track (from the profile) with a button on
 * every lesson; the quiz itself is the public lesson page, which is where the
 * runner and its sign-in gate live. Same `'use cache'`d list, so a set
 * published from `/admin/practice` shows up in both at once.
 *
 * A profile with no year or stream (onboarded before the question existed)
 * sees every year and track that has sets, rather than a guess.
 */
export default async function FreeTestsPage() {
  if (!(await practiceIsOpen())) notFound();
  const [{ sets }, me] = await Promise.all([
    getPracticeListOrEmpty(),
    // The profile only picks the slice; without it the page lists everything.
    apiGetAuthed('/api/profile/me', ProfileMeSchema).catch(() => null),
  ]);

  const target = practiceHomeTarget(sets, {
    year: me?.profile?.year ?? null,
    schoolStream: me?.profile?.schoolStream ?? null,
  });
  const slices: Array<{ year: PracticeYear; track: PracticeTrack }> =
    target.year !== null && target.track !== null
      ? [{ year: target.year, track: target.track }]
      : PRACTICE_YEARS.filter((y) => target.year === null || y === target.year).flatMap((year) =>
          PRACTICE_TRACKS.filter((track) => sets.some((s) => s.year === year && s.track === track)).map((track) => ({
            year,
            track,
          })),
        );
  const totals = practiceTotals(sets, { year: target.year ?? undefined, track: target.track ?? undefined });
  const lead =
    target.year !== null && target.track !== null
      ? formatCopy(p.home.lead, {
          questions: arabicCount(totals.questions, quizExperience.counts.questions),
          lessons: arabicCount(totals.lessons, quizExperience.counts.lessons),
          year: p.yearsShort[target.year],
          track: p.tracks[target.track],
        })
      : p.home.leadAll;

  return (
    <main className="ft-surface mx-auto w-full max-w-[var(--w-app)] px-4 py-6 md:px-6 md:py-8">
      <section className="ph-home" aria-labelledby="ft-title">
        <span className="ph-home__icon" aria-hidden="true">
          <ClipboardCheck className="size-7" />
        </span>
        <div className="ph-home__main">
          <span className="ph-home__eyebrow">{p.home.eyebrow}</span>
          <h1 id="ft-title" className="ph-home__title">
            {p.home.title}
          </h1>
          <p className="ph-home__lead">{lead}</p>
          <ul className="ph-home__chips">
            <li>
              <Lightbulb className="size-4" aria-hidden="true" />
              {p.index.stats.instant}
            </li>
            <li>
              <Gauge className="size-4" aria-hidden="true" />
              {p.run.steps[2]}
            </li>
          </ul>
        </div>
      </section>

      {slices.length === 0 ? <p className="practice-empty">{p.index.empty}</p> : null}

      {slices.map(({ year, track }) => (
        <section key={`${year}-${track}`} className="ft-slice" aria-labelledby={`ft-${year}-${track}`}>
          <div className="group-head">
            <span className="group-head__mark" aria-hidden="true" />
            <h2 id={`ft-${year}-${track}`} className="group-head__title">
              {formatCopy(p.shell.mine, { year: p.yearsShort[year], track: p.tracks[track] })}
            </h2>
            <Link href={practicePath(year, track)} className="group-head__count hover:text-accent-text">
              {p.shell.all}
            </Link>
          </div>
          <div className="practice-units ft-units">
            {practiceUnits(sets, year, track).map((unit) => (
              <section
                key={unit.number}
                className="practice-unit"
                data-tone={unit.tone}
                aria-labelledby={`ft-${year}-${track}-${unit.number}`}
              >
                <header className="practice-unit__head">
                  <span className="practice-unit__icon">
                    <UnitIcon icon={unit.icon} size={24} />
                  </span>
                  <h3 id={`ft-${year}-${track}-${unit.number}`} className="practice-unit__title">
                    {unit.title}
                  </h3>
                  <span className="practice-unit__count">
                    {p.index.lessons.replace('{n}', String(unit.sets.length))}
                  </span>
                </header>
                <ul className="practice-grid">
                  {unit.sets.map((set) => (
                    <li key={set.lessonCode}>
                      <Link href={practicePath(year, track, set.lessonCode)} className="practice-lesson">
                        <span className="practice-lesson__band" aria-hidden="true">
                          <UnitIcon icon={unit.icon} size={18} />
                        </span>
                        <span className="practice-lesson__code">
                          {p.index.lessonCode} <span className="practice-code">{set.lessonCode}</span>
                        </span>
                        <span className="practice-lesson__title" dir={track === 'languages' ? 'ltr' : undefined}>
                          {set.title}
                        </span>
                        <span className="practice-lesson__meta">
                          {arabicCount(set.questionCount, quizExperience.counts.questions)}
                        </span>
                        <PracticeBestChip id={bestKey(year, track, set.lessonCode)} />
                        <span className="practice-lesson__cta">
                          {p.index.start}
                          <ArrowLeft size={16} aria-hidden="true" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
