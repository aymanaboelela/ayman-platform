import Link from 'next/link';
import { ArrowLeft, ClipboardCheck, Gauge, Lightbulb } from 'lucide-react';
import { arabicCount } from '@ayman/contracts/arabic-count';
import { quizExperience } from '@ayman/contracts/copy/quiz-experience';
import { practiceCopy as p } from '@ayman/contracts/copy/practice';
import { formatCopy } from '@ayman/contracts/format';
import { getPracticeListOrEmpty, practiceIsOpen, practiceTotals } from '@/lib/practice/catalog';
import { practiceHomeTarget } from '@/lib/practice/paths';
import '@/components/engagement/engagement.css';
import './practice-home-card.css';

/**
 * «اختبارات مجانية» on the student's home (owner, 2026-12-11: «الطلاب مش
 * واخدين بالهم منه»). Before this the section was reachable only from the
 * landing page and the footer — places a signed-in student never looks.
 *
 * Links to the student's OWN year and track (`practiceHomeTarget`), with the
 * counts for exactly that slice, so the card reads as «your quizzes» rather
 * than an advert for a section. A coloured band with one white pill, the same
 * object `EssayHomeCard` is — «لون + زرار واضح».
 *
 * Its own Suspense boundary on the page. Both reads are the `'use cache'`d
 * public list (shared site-wide, not a per-view request), and a stack where
 * practice is closed — or a year with nothing published — renders nothing.
 */
export async function PracticeHomeCard({
  year,
  schoolStream,
}: {
  year: number | null;
  schoolStream: 'general' | 'languages' | null;
}) {
  const [open, { sets }] = await Promise.all([practiceIsOpen(), getPracticeListOrEmpty()]);
  if (!open || sets.length === 0) return null;

  const target = practiceHomeTarget(sets, { year, schoolStream });
  const totals = practiceTotals(sets, {
    year: target.year ?? undefined,
    track: target.track ?? undefined,
  });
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
    <section className="ph-home" aria-labelledby="ph-home-title">
      <span className="ph-home__icon" aria-hidden="true">
        <ClipboardCheck className="size-7" />
      </span>
      <div className="ph-home__main">
        <span className="ph-home__eyebrow">{p.home.eyebrow}</span>
        <h2 id="ph-home-title" className="ph-home__title">
          {p.home.title}
        </h2>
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
      <Link href={target.href} className="ph-home__cta">
        {p.home.cta}
        <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
      </Link>
    </section>
  );
}
