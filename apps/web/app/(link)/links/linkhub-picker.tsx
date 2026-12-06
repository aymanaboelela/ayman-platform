'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  BookMarked,
  Check,
  ChevronLeft,
  GraduationCap,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { BookCatalogSchema, type BookCard } from '@ayman/contracts/books';
import type { CatalogCourse, CatalogCourseDetail } from '@ayman/contracts/catalog';
import { copy } from '@ayman/contracts/copy';
import { formatCopy } from '@ayman/contracts/format';
import { mediaUrl } from '@ayman/ui/branding';
import { apiGet } from '@/lib/api';
import { formatEGP } from '@/lib/price';
import { withNext } from '@/lib/safe-next';
import { loadCatalog, loadCourse, loadOwned, loadViewer, type Viewer } from '@/components/guide/guide-data';
import {
  checkoutHref,
  coursesFor,
  planOptions,
  streamOptions,
  yearKeyOf,
  yearOptions,
  type Owned,
  type PlanOption,
  type Stream,
  type YearOption,
} from '@/components/guide/guide-options';

const c = copy.linkhub;
const p = copy.linkhub.picker;

/**
 * The three «which one is mine?» rows on `/links` — courses, the term-1
 * revision, and the books — each opening the same two questions (the year,
 * then عربي/لغات) and ending on the ONE thing that answers them, with its
 * live price and a button straight into the existing checkout.
 *
 * ## Why ask at all, on a page that used to be plain links
 *
 * This URL is what goes out in every WhatsApp reply to «عاوز التفاصيل». The
 * person on the other end lands on `/courses` with four near-identical
 * programmes, or `/books` with eight covers, and has to work out which one is
 * theirs — the question every one of those chats was already asking. Two taps
 * here settle it before the page they land on.
 *
 * ## Why the guide's modules and not a second copy of them
 *
 * `components/guide` already turns the catalogue into year → stream → course
 * → plan → checkout URL, with the sale rules, the owned-month filtering and the
 * `?plan=`/`?term=`/`?month=` hand-off the checkout reads. Re-deriving any of
 * that here would be a second answer to «what does this cost» that could drift
 * from the panel the student pays on.
 *
 * ## Signed in vs not
 *
 * A quote needs a session, so a visitor's buttons go through `/login?next=` —
 * the login page carries `next` on to `/register` too, so a brand-new student
 * makes the account and lands on the same checkout. A signed-in student whose
 * profile already holds a year and a stream skips both questions and opens on
 * the answer, with «تغيير» to go back.
 *
 * Everything is read LIVE in the browser when a sheet first opens, never from
 * the page's prerender: this page is cached for hours, and a price on it that
 * disagrees with the checkout one tap later is the bug
 * `checkout-must-read-live-prices` already paid for once.
 */

type Kind = 'courses' | 'revision' | 'books';

type Data = {
  viewer: Viewer;
  courses: CatalogCourse[];
  /** `null` when the books read failed or the stack sells none. */
  books: BookCard[] | null;
  freeShipping: boolean;
};

type Step = 'year' | 'stream' | 'result';

export function LinkhubPicker({ books }: { books: boolean }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const loading = useRef(false);

  const load = useCallback(() => {
    if (loading.current) return;
    loading.current = true;
    setFailed(false);
    Promise.all([
      loadViewer(),
      loadCatalog(),
      books ? apiGet('/api/books', BookCatalogSchema).catch(() => null) : Promise.resolve(null),
    ])
      .then(([viewer, courses, catalog]) => {
        setData({
          viewer,
          courses,
          books: catalog
            ? catalog.shelves.flatMap((shelf) => [...shelf.second, ...shelf.first, ...shelf.full])
            : null,
          freeShipping: catalog ? catalog.shippingCents === 0 : false,
        });
      })
      .catch(() => setFailed(true))
      .finally(() => {
        loading.current = false;
      });
  }, [books]);

  function open(next: Kind) {
    setKind(next);
    if (!data) load();
  }

  return (
    <>
      <PickRow
        primary
        icon={<GraduationCap size={20} aria-hidden="true" />}
        title={c.coursesTitle}
        note={p.coursesNote}
        onOpen={() => open('courses')}
      />
      <PickRow
        icon={<RotateCcw size={20} aria-hidden="true" />}
        title={p.revisionTitle}
        note={p.revisionNote}
        badge={p.badgeNew}
        onOpen={() => open('revision')}
      />
      {books ? (
        <PickRow
          icon={<BookMarked size={20} aria-hidden="true" />}
          title={c.booksTitle}
          note={p.booksNote}
          onOpen={() => open('books')}
        />
      ) : null}

      <Sheet
        kind={kind}
        data={data}
        failed={failed}
        onRetry={load}
        onClose={() => setKind(null)}
      />
    </>
  );
}

function PickRow({
  icon,
  title,
  note,
  badge,
  primary = false,
  onOpen,
}: {
  icon: ReactNode;
  title: string;
  note: string;
  badge?: string;
  primary?: boolean;
  onOpen: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        className={`linkhub__row${primary ? ' linkhub__row--primary' : ''}`}
        aria-haspopup="dialog"
        onClick={onOpen}
      >
        <span className="linkhub__tile">{icon}</span>
        <span className="linkhub__text">
          <span className="linkhub__title">
            {title}
            {badge ? <span className="linkhub__badge">{badge}</span> : null}
          </span>
          <span className="linkhub__note">{note}</span>
        </span>
        <ChevronLeft size={18} className="linkhub__chev" aria-hidden="true" />
      </button>
    </li>
  );
}

/* ─── The sheet ─────────────────────────────────────────────────────────── */

const YEAR_LABEL = (course: { year: number }) =>
  (copy.catalog.yearChip[course.year as 1 | 2 | 3] ?? copy.catalog.yearChip[3]).alt;

const STREAM_LABEL: Record<Stream, string> = { general: p.arabic, languages: p.languages };
const STREAM_HINT: Record<Stream, string> = { general: p.arabicHint, languages: p.languagesHint };

/** The years a sheet can offer — from the catalogue, or from the shelves for books. */
function yearsFor(kind: Kind, data: Data): YearOption[] {
  if (kind !== 'books') return yearOptions(data.courses, YEAR_LABEL);
  const seen = new Map<number, YearOption>();
  for (const book of data.books ?? []) {
    if (book.year === null || seen.has(book.year)) continue;
    // A book carries no system, so the key borrows the catalogue's for the
    // same year — that is what lets a saved profile year preselect it.
    const course = data.courses.find((candidate) => candidate.year === book.year);
    const systemSlug = course?.systemSlug ?? 'books';
    seen.set(book.year, {
      key: yearKeyOf({ systemSlug, year: book.year }),
      systemSlug,
      year: book.year,
      label: YEAR_LABEL({ year: book.year }),
    });
  }
  return [...seen.values()].sort((a, b) => a.year - b.year);
}

function streamsFor(kind: Kind, data: Data, year: YearOption | null): Stream[] {
  if (!year) return [];
  if (kind !== 'books') return streamOptions(data.courses, year.key);
  const inYear = (data.books ?? []).filter((book) => book.year === year.year);
  const out: Stream[] = [];
  if (inYear.some((book) => book.forGeneral)) out.push('general');
  if (inYear.some((book) => book.forLanguages)) out.push('languages');
  return out;
}

function Sheet({
  kind,
  data,
  failed,
  onRetry,
  onClose,
}: {
  kind: Kind | null;
  data: Data | null;
  failed: boolean;
  onRetry: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  /*
   * The student's own picks, tagged with the sheet they were made in. Until a
   * pick is made in THIS sheet, where it opens is derived (`opening` below)
   * rather than written by an effect — so «الكتب» after «الكورسات» starts on
   * the answer for the year and stream just chosen, with no extra render.
   */
  const [choice, setChoice] = useState<{
    kind: Kind;
    yearKey: string | null;
    stream: Stream | null;
    step: Step;
  } | null>(null);

  /*
   * A native `<dialog>` and not the `@ayman/ui` one: Radix portals its content
   * to `<body>`, outside `.linkhub`, where none of the `--lh-*` tokens this
   * dark surface is built from resolve. `showModal()` puts the element in the
   * top layer while it stays in THIS subtree, so it inherits them — and brings
   * Esc, the focus trap and inert-behind for free.
   */
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (kind && !dialog.open) dialog.showModal();
    if (!kind && dialog.open) dialog.close();
  }, [kind]);

  const years = useMemo(() => (kind && data ? yearsFor(kind, data) : []), [kind, data]);

  /*
   * Where a fresh sheet opens. A question with one possible answer is never
   * asked, and a signed-in student whose profile already answers both lands on
   * the result. The last picks (from any sheet) win over the profile.
   */
  const opening = useMemo(() => {
    if (!kind || !data) return { yearKey: null, stream: null, step: 'year' as Step };
    const saved = data.viewer.saved;
    const pickedYear =
      years.find((option) => option.key === choice?.yearKey) ??
      (years.length === 1 ? years[0] : undefined) ??
      (saved.year !== null ? years.find((option) => option.year === saved.year) : undefined) ??
      null;
    const options = streamsFor(kind, data, pickedYear);
    const lastStream = choice?.stream ?? null;
    const pickedStream =
      (lastStream && options.includes(lastStream) ? lastStream : null) ??
      (options.length === 1 ? (options[0] ?? null) : null) ??
      (saved.stream && options.includes(saved.stream) ? saved.stream : null);
    return {
      yearKey: pickedYear?.key ?? null,
      stream: pickedStream,
      step: (!pickedYear ? 'year' : !pickedStream ? 'stream' : 'result') as Step,
    };
  }, [kind, data, years, choice?.yearKey, choice?.stream]);

  const current = choice && choice.kind === kind ? choice : opening;
  const { yearKey, stream, step } = current;
  const year = years.find((option) => option.key === yearKey) ?? null;
  const streams = useMemo(() => (kind && data ? streamsFor(kind, data, year) : []), [kind, data, year]);

  function set(next: { yearKey: string | null; stream: Stream | null; step: Step }) {
    if (kind) setChoice({ kind, ...next });
  }

  function pickYear(key: string) {
    const option = years.find((candidate) => candidate.key === key) ?? null;
    const options = kind && data ? streamsFor(kind, data, option) : [];
    if (options.length === 1) set({ yearKey: key, stream: options[0] ?? null, step: 'result' });
    else set({ yearKey: key, stream: null, step: 'stream' });
  }

  function pickStream(next: Stream) {
    set({ yearKey, stream: next, step: 'result' });
  }

  function goTo(next: Step) {
    set({ yearKey, stream, step: next });
  }

  function back() {
    goTo(step === 'result' && streams.length > 1 ? 'stream' : 'year');
  }

  const heading =
    kind === 'courses' ? p.coursesHead : kind === 'revision' ? p.revisionTitle : kind === 'books' ? c.booksTitle : '';
  const canGoBack = step !== 'year' && !(step === 'stream' && years.length <= 1);
  // Before a year is picked the stream question is assumed — on his stack
  // every year has both editions — so the count never grows mid-flow.
  const totalSteps = (years.length > 1 ? 1 : 0) + (step === 'year' || streams.length > 1 ? 1 : 0) + 1;
  const stepIndex = step === 'year' ? 1 : step === 'stream' ? (years.length > 1 ? 2 : 1) : totalSteps;

  return (
    <dialog
      ref={ref}
      className="lh-sheet"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        // A tap on the backdrop lands on the <dialog> itself, never a child.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="lh-sheet__panel">
        <span className="lh-sheet__grip" aria-hidden="true" />
        <header className="lh-sheet__head">
          {canGoBack ? (
            <button type="button" className="lh-sheet__icon-btn" onClick={back} aria-label={p.back}>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          ) : (
            <span className="lh-sheet__icon-btn lh-sheet__icon-btn--ghost" aria-hidden="true" />
          )}
          <div className="lh-sheet__titles">
            <h2 className="lh-sheet__title" id={titleId}>
              {heading}
            </h2>
            {data && step !== 'result' ? (
              <p className="lh-sheet__steps">
                {formatCopy(p.stepOf, { n: String(stepIndex), total: String(totalSteps) })}
              </p>
            ) : null}
          </div>
          <button type="button" className="lh-sheet__icon-btn" onClick={onClose} aria-label={p.close}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {data && totalSteps > 1 ? (
          <ol className="lh-sheet__dots" aria-hidden="true">
            {Array.from({ length: totalSteps }, (_, index) => (
              <li key={index} data-on={index < stepIndex ? '' : undefined} />
            ))}
          </ol>
        ) : null}

        <div className="lh-sheet__body">
          {!data ? (
            failed ? (
              <div className="lh-sheet__state">
                <p>{p.failed}</p>
                <button type="button" className="linkhub__btn linkhub__btn--solid" onClick={onRetry}>
                  {p.retry}
                </button>
              </div>
            ) : (
              <div className="lh-sheet__state" role="status">
                <LoaderCircle size={22} className="lh-spin" aria-hidden="true" />
                <p>{p.loading}</p>
              </div>
            )
          ) : step === 'year' ? (
            <Question title={p.yearQ}>
              <div className="lh-choices lh-choices--years">
                {years.map((option) => (
                  <Choice
                    key={option.key}
                    selected={option.key === yearKey}
                    onPick={() => pickYear(option.key)}
                    big={String(option.year)}
                    label={option.label}
                  />
                ))}
              </div>
            </Question>
          ) : step === 'stream' ? (
            <Question title={p.streamQ} crumb={year?.label}>
              <div className="lh-choices">
                {streams.map((option) => (
                  <Choice
                    key={option}
                    selected={option === stream}
                    onPick={() => pickStream(option)}
                    big={option === 'general' ? 'ع' : 'EN'}
                    label={STREAM_LABEL[option]}
                    hint={STREAM_HINT[option]}
                  />
                ))}
              </div>
            </Question>
          ) : kind && year && stream ? (
            <>
              <div className="lh-crumbs">
                <span className="lh-crumb">{year.label}</span>
                <span className="lh-crumb">{STREAM_LABEL[stream]}</span>
                {years.length > 1 || streams.length > 1 ? (
                  <button type="button" className="lh-crumbs__change" onClick={() => goTo('year')}>
                    {p.change}
                  </button>
                ) : null}
              </div>
              {kind === 'books' ? (
                <BooksResult data={data} year={year} stream={stream} />
              ) : (
                <CourseResult kind={kind} data={data} yearKey={year.key} stream={stream} />
              )}
            </>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}

function Question({ title, crumb, children }: { title: string; crumb?: string; children: ReactNode }) {
  return (
    <section className="lh-q">
      {crumb ? <span className="lh-crumb">{crumb}</span> : null}
      <h3 className="lh-q__title">{title}</h3>
      {children}
    </section>
  );
}

function Choice({
  big,
  label,
  hint,
  selected,
  onPick,
}: {
  big: string;
  label: string;
  hint?: string;
  selected: boolean;
  onPick: () => void;
}) {
  return (
    <button type="button" className="lh-choice" aria-pressed={selected} onClick={onPick}>
      <span className="lh-choice__big" dir="auto">
        {big}
      </span>
      <span className="lh-choice__label">{label}</span>
      {hint ? <span className="lh-choice__hint">{hint}</span> : null}
      {selected ? <Check size={16} className="lh-choice__tick" aria-hidden="true" /> : null}
    </button>
  );
}

function Price({ cents, was }: { cents: number; was?: number | null }) {
  return (
    <span className="lh-price">
      <bdi>{formatCopy(p.price, { n: formatEGP(cents) })}</bdi>
      {was ? (
        <s className="lh-price__was">
          <bdi>{formatEGP(was)}</bdi>
        </s>
      ) : null}
    </span>
  );
}

/** A visitor goes through sign-in (and on to sign-up) with the checkout as `next`. */
function gate(href: string, signedIn: boolean): string {
  return signedIn ? href : withNext('/login', href);
}

/* ─── Courses and the revision month ────────────────────────────────────── */

const REVISION = /مراجعة\s+الترم\s+الأول/u;

function CourseResult({
  kind,
  data,
  yearKey,
  stream,
}: {
  kind: 'courses' | 'revision';
  data: Data;
  yearKey: string;
  stream: Stream;
}) {
  const course = coursesFor(data.courses, yearKey, stream)[0] ?? null;
  const signedIn = data.viewer.signedIn;
  const [detail, setDetail] = useState<{ slug: string; course: CatalogCourseDetail; owned: Owned | null } | null>(
    null,
  );
  const [failedSlug, setFailedSlug] = useState<string | null>(null);

  useEffect(() => {
    if (!course) return;
    let cancelled = false;
    Promise.all([loadCourse(course.slug), signedIn ? loadOwned(course.id) : Promise.resolve(null)])
      .then(([live, owned]) => {
        if (!cancelled) setDetail({ slug: course.slug, course: live, owned });
      })
      .catch(() => {
        if (!cancelled) setFailedSlug(course.slug);
      });
    return () => {
      cancelled = true;
    };
  }, [course, signedIn]);

  if (!course) return <p className="lh-sheet__empty">{p.none}</p>;

  const live = detail?.slug === course.slug ? detail : null;
  const failed = failedSlug === course.slug;

  return (
    <article className="lh-card">
      <div className="lh-card__media">
        {course.coverKey ? (
          <Image src={mediaUrl(course.coverKey)} alt="" fill sizes="(min-width: 40rem) 28rem, 92vw" />
        ) : (
          <GraduationCap size={36} aria-hidden="true" />
        )}
      </div>
      <div className="lh-card__body">
        <h3 className="lh-card__title">{kind === 'revision' ? p.revisionTitle : course.title}</h3>
        {kind === 'revision' ? <p className="lh-card__sub">{course.title}</p> : null}

        {!live ? (
          failed ? (
            <p className="lh-sheet__empty">{p.failed}</p>
          ) : (
            <div className="lh-sheet__state lh-sheet__state--inline" role="status">
              <LoaderCircle size={18} className="lh-spin" aria-hidden="true" />
              <span>{p.loading}</span>
            </div>
          )
        ) : kind === 'courses' ? (
          <CoursePlans course={live.course} owned={live.owned} signedIn={signedIn} />
        ) : (
          <RevisionBuy course={live.course} owned={live.owned} signedIn={signedIn} />
        )}

        <Link className="lh-card__more" href={`/courses/${encodeURIComponent(course.slug)}`}>
          {p.details}
          <ChevronLeft size={14} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

function planTitle(plan: PlanOption): string {
  if (plan.kind === 'term') return plan.title;
  return plan.kind === 'yearly' ? p.yearly : p.monthly;
}

function CoursePlans({
  course,
  owned,
  signedIn,
}: {
  course: CatalogCourseDetail;
  owned: Owned | null;
  signedIn: boolean;
}) {
  const plans = planOptions(course, owned);
  const courseHref = `/courses/${encodeURIComponent(course.slug)}`;

  if (owned?.coversAll || (plans.length === 0 && owned !== null)) {
    return (
      <div className="lh-owned">
        <p>
          <Check size={16} aria-hidden="true" /> {p.owned}
        </p>
        <Link className="linkhub__btn linkhub__btn--solid lh-wide" href={courseHref}>
          {p.openCourse}
        </Link>
      </div>
    );
  }

  // Terms first — they are what most students buy — then the year, then a month.
  const order = { term: 0, yearly: 1, monthly: 2 } as const;
  const sorted = [...plans].sort((a, b) => order[a.kind] - order[b.kind]);

  return (
    <>
      <p className="lh-card__ask">{p.planQ}</p>
      <ul className="lh-plans">
        {sorted.map((plan, index) => (
          <li key={plan.id}>
            <Link
              className={`lh-plan${index === 0 ? ' lh-plan--lead' : ''}`}
              href={gate(checkoutHref(course.slug, plan, []), signedIn)}
            >
              <span className="lh-plan__name">
                {planTitle(plan)}
                {plan.kind === 'monthly' ? <span className="lh-plan__unit">{p.perMonth}</span> : null}
              </span>
              <Price cents={plan.priceCents} was={plan.wasCents} />
              <ChevronLeft size={16} className="lh-plan__chev" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      {!signedIn ? <p className="lh-card__hint">{p.needsAccount}</p> : null}
    </>
  );
}

function RevisionBuy({
  course,
  owned,
  signedIn,
}: {
  course: CatalogCourseDetail;
  owned: Owned | null;
  signedIn: boolean;
}) {
  const month = course.months.find((candidate) => REVISION.test(candidate.title)) ?? null;
  const courseHref = `/courses/${encodeURIComponent(course.slug)}`;

  if (!month) return <p className="lh-sheet__empty">{p.revisionSoon}</p>;

  if (owned?.coversAll || owned?.ownedMonthIds.includes(month.id)) {
    return (
      <div className="lh-owned">
        <p>
          <Check size={16} aria-hidden="true" /> {p.revisionOwned}
        </p>
        <Link className="linkhub__btn linkhub__btn--solid lh-wide" href={courseHref}>
          {p.openCourse}
        </Link>
      </div>
    );
  }

  const href = `/courses/${encodeURIComponent(course.slug)}/subscribe?month=${encodeURIComponent(month.id)}`;
  return (
    <>
      <ul className="lh-points">
        {p.revisionPoints.map((point) => (
          <li key={point}>
            <Check size={14} aria-hidden="true" />
            {point}
          </li>
        ))}
      </ul>
      <Link className="lh-plan lh-plan--lead" href={gate(href, signedIn)}>
        <span className="lh-plan__name">{p.revisionCta}</span>
        <Price cents={month.priceCents} />
        <ChevronLeft size={16} className="lh-plan__chev" aria-hidden="true" />
      </Link>
      {!signedIn ? <p className="lh-card__hint">{p.needsAccount}</p> : null}
    </>
  );
}

/* ─── Books ─────────────────────────────────────────────────────────────── */

function BooksResult({ data, year, stream }: { data: Data; year: YearOption; stream: Stream }) {
  const books = (data.books ?? [])
    .filter((book) => book.year === year.year)
    .filter((book) => (stream === 'general' ? book.forGeneral : book.forLanguages))
    // The new term first — it is the one being asked about this month.
    .sort((a, b) => (a.term === b.term ? 0 : a.term === 'second' ? -1 : 1));

  if (books.length === 0) return <p className="lh-sheet__empty">{p.none}</p>;

  return (
    <>
      <ul className="lh-books">
        {books.map((book) => {
          return (
            <li key={book.id} className="lh-book">
              <div className="lh-book__cover">
                {book.coverKey ? (
                  <Image src={mediaUrl(book.coverKey)} alt="" fill sizes="7rem" />
                ) : (
                  <BookMarked size={28} aria-hidden="true" />
                )}
              </div>
              <div className="lh-book__body">
                <span className={`lh-book__term${book.term === 'second' ? ' lh-book__term--new' : ''}`}>
                  {book.term === 'second' ? (
                    <>
                      <Sparkles size={12} aria-hidden="true" />
                      {p.termSecond}
                    </>
                  ) : (
                    p.termFirst
                  )}
                </span>
                <h3 className="lh-book__title">{book.titleAr.split(' — ')[0] ?? book.titleAr}</h3>
                {book.subtitleAr ? <p className="lh-book__sub">{book.subtitleAr}</p> : null}
                <Price cents={book.priceCents} was={book.comparePriceCents} />
                {book.inStock ? (
                  <Link className="linkhub__btn linkhub__btn--solid lh-book__cta" href={`/books#book-${book.slug}`}>
                    {p.bookCta}
                  </Link>
                ) : (
                  <span className="lh-book__out">{p.outOfStock}</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {data.freeShipping ? <p className="lh-card__hint">{p.freeShipping}</p> : null}
    </>
  );
}
