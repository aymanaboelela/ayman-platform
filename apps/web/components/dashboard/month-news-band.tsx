import Link from 'next/link';
import { CalendarPlus, CalendarRange, Clock, PlayCircle, Sparkles } from 'lucide-react';
import { copy } from '@ayman/contracts/copy';
import { IS_AYMAN } from '@/lib/tenant';
import { formatCopy } from '@ayman/contracts/format';
import type { DashboardMonthOffer } from '@ayman/contracts/progress';
import { formatEGP } from '@/lib/price';

const c = copy.dashboard.monthNews;

/**
 * «شهر جديد اتفتح» — الشريط اللي بيقول للطالب الدافع بالشهر إن فيه شهر تاني
 * اتفتح، من غير ما يدخل الكورس يلاقيه.
 *
 * ## الطلب اللي ده جوابه
 *
 * «لما يتفتح شهر جديد، الطالب يعرف من فوق الداشبورد إنه يقدر يشترك فيه». الباب
 * كان موجود — `MonthOfferCard` جوّه الكورس وفي المكتبة — بس كان محتاج إنه يفتح
 * الكورس الأول عشان يشوفه، وده بالظبط اللي مايحصلش لطالب مستنّي محاضرة تنزل.
 *
 * ## اللي مايشوفهوش، وده نص الفيتشر
 *
 * الـAPI بيقرّر، مش الكومبوننت: اللي اشتراكه في الترم أو السنة **شغّال**
 * مايشوفهوش (ماسك كل الشهور أصلًا)، واللي عمره ما دفع كمان. الجدول الكامل
 * بالحالات الستة في `DashboardMonthOfferSchema`، ومكتوب هناك مرة واحدة عشان
 * الكارت والشريط مايختلفوش.
 *
 * ## و«خلص» حالة تانية، بكوبي تانية
 *
 * الترم لما ينتهي الطالب بيرجع يشوف الشريط — ده مطلوب. بس عنده الكورس كله
 * مقفول، و`months` بتبقى **كل** الشهور المفتوحة مش الجديد فيهم، فـ«شهر ٢
 * اتفتح» كانت هتكون كذب. `lapsed` بيقلب العنوان والسطر لـ«اشتراكك خلص».
 * الزرار واللينك زي ما هُمّ: نفس الباب، ومعنى مختلف.
 *
 * ## اللون، وقاعدة «فعل واحد على الشاشة»
 *
 * الشريط على `--e-tint` — إمبر، يعني **بنية**، زي `.exam-band` و`.dash-hero`
 * فوقه بالظبط، بس واش خفيف مش ستيدج كامل: تالت باند بنفس الأرضية كان هيقرا
 * كإعلان. والأمبر (`--a-9`) على الزرار بس، ودي القاعدة اللي `study.css`
 * بيقولها بالحرف: الأمبر هو اللي بيتدوس.
 *
 * و`quiet` هو اللي بيحفظ «فعل واحد»: لما يكون فيه امتحان شهر **مفتوح**، الصفحة
 * بتوقّف `<NextUpBlock>` لأن الأمبر بقى على «نبدأ الامتحان» — فالشريط ده بيسيب
 * الأمبر كمان ويبقى لينك هادي. الشهر مش بيقفل الساعة ٨، الامتحان بيقفل.
 */
export function MonthNewsBand({
  offers,
  quiet = false,
}: {
  offers: readonly DashboardMonthOffer[];
  quiet?: boolean;
}) {
  if (offers.length === 0) return null;

  /*
   * كل الصفوف خلصت اشتراكها = العنوان بيتكلّم عن التجديد. صف واحد شغّال وسطه
   * معناه فيه شهر جديد فعلًا على كورس لسه مفتوح، والجملة العامة («شهور جديدة
   * اتفتحت») صح للحالتين مع بعض — أما «اشتراكك خلص» فوق كورس شغّال فلأ.
   */
  const allLapsed = offers.every((offer) => offer.lapsed);

  return (
    <section className="month-news mb-6" aria-labelledby="month-news-title">
      <p className="month-news__eyebrow">
        <Sparkles className="size-3.5" aria-hidden="true" />
        {allLapsed ? c.lapsedEyebrow : c.eyebrow}
      </p>
      <h2 className="month-news__title" id="month-news-title">
        {allLapsed ? c.lapsedTitle : offers.length === 1 ? titleOf(offers[0]!) : c.titleMany}
      </h2>
      <p className="month-news__lead">{allLapsed ? c.lapsedLead : c.lead}</p>

      <ul className="month-news__list">
        {offers.map((offer) => (
          <MonthNewsRow
            key={offer.courseId}
            offer={offer}
            quiet={quiet}
            /* العنوان فوق قال «اشتراكك خلص» خلاص، فالشيب على الصف تكرار.
               بيظهر بس لما الشاشة مخلوطة — كورس خلص وكورس لسه شغّال. */
            showLapsed={offer.lapsed && !allLapsed}
          />
        ))}
      </ul>
    </section>
  );
}

/**
 * صف الكورس الواحد.
 *
 * الزرار بيشيل **كل** الشهور المفتوحة اللي مش معاه في الـquery (`?month=a,b`)،
 * وصفحة الاشتراك بتفتح على خطوة الشهور وهُمّ متحدّدين — فالتغيير بيحصل هناك،
 * جوّه الشيك أوت اللي شايف السعر النهائي. مفيش تجليخ هنا، وعشان كده الشريط ده
 * سيرفر كومبوننت من غير أي جافاسكريبت؛ الـtoggles اللي في `MonthOfferCard`
 * مكانها الصح جوّه الكورس، مش في إشعار فوق الصفحة.
 */
function MonthNewsRow({
  offer,
  quiet,
  showLapsed,
}: {
  offer: DashboardMonthOffer;
  quiet: boolean;
  showLapsed: boolean;
}) {
  const groups = termGroups(offer.months);
  const course = (
    <span className="month-news__course">
      {formatCopy(c.course, { course: offer.courseTitle })}
      {showLapsed ? <span className="month-news__lapsed">{c.lapsedChip}</span> : null}
    </span>
  );

  /*
   * كورس متقسّم ترمين: كل ترم بلوك لوحده، بشهوره وإجماليه وزراره. قبل كده
   * كانت السبع شهور في صف واحد بإجمالي واحد (١٢٠٠) — رقم مالوش معنى لحد
   * عايز شهر من الترم التاني، وزرار بيحطّ شهور الترمين في شيك أوت واحد. وكل
   * زرار بيبعت شهور ترمه بس، فصفحة الاشتراك بتفتح على الترم ده من غير تابات
   * (`termCardMode` في `subscribe-panel.tsx`).
   */
  if (IS_AYMAN && groups.length > 1) {
    return (
      <li className="month-news__row month-news__row--terms">
        {course}
        <div className="month-news__terms">
          {groups.map((group) => (
            <section key={group.key} className="month-news__term" aria-label={group.title ?? c.noTerm}>
              <header className="month-news__term-head">
                <span className="month-news__term-name">
                  <CalendarRange className="size-4" aria-hidden="true" />
                  {group.title ?? c.noTerm}
                </span>
                <span className="month-news__term-count">
                  {group.months.length === 1
                    ? c.termCountOne
                    : formatCopy(c.termCount, { count: group.months.length })}
                </span>
              </header>
              <MonthChips months={group.months} />
              <MonthAction offer={offer} months={group.months} quiet={quiet} />
            </section>
          ))}
        </div>
      </li>
    );
  }

  return (
    <li className="month-news__row">
      <div className="month-news__what">
        {course}
        <MonthChips months={offer.months} />
      </div>
      <MonthAction offer={offer} months={offer.months} quiet={quiet} />
    </li>
  );
}

type OfferMonth = DashboardMonthOffer['months'][number];

/** الشهور بالترتيب اللي جت بيه (`monthIndex`)، متجمّعة تحت الترم — أول ظهور
 *  للترم هو مكانه، فالترم الأول فوق التاني من غير ترتيب تاني. */
function termGroups(months: readonly OfferMonth[]) {
  const groups: { key: string; title: string | null; months: OfferMonth[] }[] = [];
  for (const month of months) {
    const key = month.termId ?? '';
    const group = groups.find((entry) => entry.key === key);
    if (group) group.months.push(month);
    else groups.push({ key, title: month.termId ? (month.termTitle ?? null) : null, months: [month] });
  }
  return groups;
}

function MonthChips({ months }: { months: readonly OfferMonth[] }) {
  return (
    <span className="month-news__months">
      {months.map((month) => (
        <span key={month.id} className="month-news__month">
          <span className="month-news__month-name">{month.title}</span>
          <span className="month-news__month-meta">
            <PlayCircle className="size-3.5" aria-hidden="true" />
            {month.lessonCount > 0 ? formatCopy(c.lessons, { count: month.lessonCount }) : c.lessonsEmpty}
          </span>
        </span>
      ))}
    </span>
  );
}

function MonthAction({
  offer,
  months,
  quiet,
}: {
  offer: DashboardMonthOffer;
  months: readonly OfferMonth[];
  quiet: boolean;
}) {
  if (offer.pending) {
    /* طلب على الكورس ده مستنّي في المراجعة، والشيك أوت بيرفض التاني — فالصف
       بيقول الحالة بدل زرار آخره «قيد المراجعة». نفس اللي `MonthOfferCard`
       بيعمله بالحرف. */
    return (
      <p className="month-news__pending">
        <Clock className="size-4 shrink-0" aria-hidden="true" />
        {c.pending}
      </p>
    );
  }
  const total = months.reduce((sum, month) => sum + month.priceCents, 0);
  const href = `/courses/${encodeURIComponent(offer.courseSlug)}/subscribe?month=${months
    .map((month) => encodeURIComponent(month.id))
    .join(',')}`;
  return (
    <div className="month-news__act">
      <span className="month-news__total">{formatCopy(c.total, { price: formatEGP(total) })}</span>
      <Link href={href} className="month-news__cta" data-quiet={quiet ? '' : undefined}>
        <CalendarPlus className="size-[18px]" aria-hidden="true" />
        {months.length > 1 ? c.ctaMany : c.ctaOne}
      </Link>
    </div>
  );
}

/** عنوان لكورس واحد: اسم الشهر لو واحد، وإلا الجملة العامة. الكورس نفسه مكتوب
 *  في الصف تحت، فمش بيتكرر هنا. */
function titleOf(offer: DashboardMonthOffer): string {
  return offer.months.length === 1
    ? formatCopy(c.titleOne, { month: offer.months[0]!.title })
    : c.titleMany;
}
