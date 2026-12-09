import {
  ArrowDownLeft,
  AlertTriangle,
  BookMarked,
  Building2,
  CalendarClock,
  ClipboardCheck,
  ChartColumn,
  ClipboardList,
  Coins,
  FileImage,
  FileQuestion,
  Film,
  Flag,
  GraduationCap,
  Home,
  Inbox,
  LayoutDashboard,
  LibraryBig,
  ListTree,
  Medal,
  ScrollText,
  Send,
  Settings,
  SquarePen,
  TicketCheck,
  TicketPercent,
  Trophy,
  Users,
  UserRoundSearch,
  UserRoundCheck,
  UserCog,
  KeyRound,
  type LucideIcon,
  Megaphone,
  MessagesSquare,
  Newspaper,
  NotebookPen,
  PenLine,
  PackageOpen,
  Wallet,
  Smartphone,
  ShieldAlert,
  ShieldCheck,
  School,
  ScanLine,
  HandCoins,
  Gamepad2,
  Library,
  PiggyBank,
  BanknoteArrowUp,
  FileDown,
  Brush,
  Share2,
  Clapperboard,
  GalleryHorizontalEnd,
  MonitorPlay,
  Radio,
} from 'lucide-react';
import type { Entitlements, FeatureKey } from '@ayman/contracts/admin/entitlements';
import { copy } from '@ayman/contracts/copy/admin';
import { adminPractice } from '@ayman/contracts/copy/admin-practice';
import { pdfsCopy } from '@ayman/contracts/copy/pdfs';
import { reservationsCopy } from '@ayman/contracts/copy/center-reservations';
import { designsCopy } from '@ayman/contracts/copy/designs';
import { socialPostsCopy } from '@ayman/contracts/copy/social-posts';
import { youtubeStudioCopy } from '@ayman/contracts/copy/youtube-studio';
import { liveCopy } from '@ayman/contracts/copy/live';
import { montageCopy } from '@ayman/contracts/copy/montage';
import { promoBannersCopy } from '@ayman/contracts/copy/promo-banners';
import { subscribersCopy } from '@ayman/contracts/copy/subscribers';
import { videoWatchCopy } from '@ayman/contracts/copy/video-watch';
import { agentTokensCopy } from '@ayman/contracts/copy/agent-tokens';
/*
 * The tenant gate, read here so BOTH consumers of this table get it from one
 * place. `lib/tenant.ts` is isomorphic — `TENANT_KEY` is inlined into the
 * client bundle by `next.config.ts`'s `env` block on purpose — so the sidebar
 * (a client component) and `/admin`'s grid (a server component) reach the same
 * answer and React has no hydration mismatch to resolve.
 */
import { IS_AYMAN } from '@/lib/tenant';

/**
 * Which sidebar block a link sits in. `overview` is its own group of one and
 * renders above the headings, because it is the destination the crumb trail
 * always starts from rather than a peer of the sections.
 */
export type AdminNavGroup =
  | 'overview'
  | 'content'
  | 'questions'
  | 'exams'
  | 'students'
  | 'money'
  | 'books'
  | 'messages'
  | 'centers'
  | 'site'
  | 'system';

export interface AdminNavItem {
  href: string;
  labelAr: string;
  icon: LucideIcon;
  /** Rendered only if the session holds this. The API re-checks regardless. */
  permission: string;
  /**
   * الفيتشر اللي القسم ده بيعيش جوّاها، لو كان جوّه واحدة.
   *
   * مفيش قيمة = القسم ده المنصة نفسها ومابيتقفلش على حد (الكورسات، الطلبة،
   * الإعدادات). وفيه قيمة = المدرّس اللي الفيتشر دي مقفولة عنده مايشوفش
   * الصف ده خالص — لا في السايدبار، ولا في جريد `/admin`.
   *
   * ⚠️ ودي عكس `aymanOnly` تحت، مش نسخة تانية منها: `aymanOnly` بتقول «ده
   * لصاحب السوفتوير بس»، ودي بتقول «ده لكل مدرّس فتحهاله». وعشان كده
   * `aymanOnly` بتتقرا من `TENANT_KEY` المحقون وقت البناء، ودي بتتقرا من
   * `GET /api/entitlements` — قيمة وقت تشغيل، عشان مستند جديد يوصل
   * بإعادة تشغيل مش بإعادة بناء.
   *
   * وزي `aymanOnly` بالظبط: ده إخفاء مش قفل. القفل `@RequireFeature` على
   * الكونترولر في الـAPI.
   */
  feature?: FeatureKey;
  group: AdminNavGroup;
  /**
   * Rendered on Ayman's stack and nowhere else — the control plane, and
   * anything else that is about the OTHER stacks rather than about this one.
   *
   * ## Why this is not a permission
   *
   * Every instructor stack creates its first account with `role: 'admin'`
   * (`apps/api/src/scripts/create-admin.ts`, run from `docker-entrypoint.sh`
   * on every boot with the `ADMIN_*` pair that `deploy/tenant.env.example`
   * hands to EVERY tenant), and `admin` is `'*'` in `permissions.ts` — it
   * picks up any new permission the moment the string is written. So a
   * `control:sign` invented for this row would be held by Mohamed and by
   * Adel, on their own stacks, the day it shipped. `IS_AYMAN` is the gate;
   * a permission here would be a green test guarding nothing.
   *
   * ## And why the row stays in the table
   *
   * `activeNavItem()` below is what `admin-header.tsx` resolves the breadcrumb
   * from, so a row removed from `ADMIN_NAV` is a page with a blank title
   * rather than a page that does not exist. The hiding happens where the list
   * is RENDERED — `admin-nav-list.tsx` and `/admin`'s section grid — and the
   * route itself calls `notFound()` on its own.
   */
  aymanOnly?: true;
}

/**
 * One table, consumed by the sidebar, the breadcrumb resolver AND the
 * command palette (Task 16). Three copies of this list would drift within a
 * week. Icons are lucide components — never emoji (Global Constraint 9).
 *
 * Order within the array is the render order; `ADMIN_NAV_GROUPS` below fixes
 * the order the groups themselves appear in, so neither is inferred from the
 * other.
 */
export const ADMIN_NAV: readonly AdminNavItem[] = [
  {
    href: '/admin',
    labelAr: copy.admin.nav.overview,
    icon: LayoutDashboard,
    permission: 'admin:access',
    group: 'overview',
  },

  {
    href: '/admin/courses',
    labelAr: copy.admin.nav.courses,
    icon: BookMarked,
    // `course:read-admin`, NOT `course:read` — the latter is a STUDENT
    // permission (the player/catalog read path holds it), so gating this link
    // on it would render the admin courses link for every signed-in student
    // whose session reached this component. The route itself requires
    // `course:read-admin`; the sidebar must ask for the same thing.
    permission: 'course:read-admin',
    group: 'content',
  },
  {
    // «الفيديوهات» — every uploaded lecture and what storing it costs. Same
    // `feature` as the upload itself: a stack that cannot upload has nothing
    // to list, and the route 404s there anyway.
    href: '/admin/videos',
    labelAr: copy.admin.nav.videos,
    icon: Film,
    permission: 'course:read-admin',
    feature: 'video.upload',
    group: 'content',
  },
  {
    href: '/admin/students',
    labelAr: copy.admin.nav.students,
    icon: Users,
    permission: 'student:read',
    group: 'students',
  },
  {
    // Vodafone Cash review queue. Beside «الطلبة»: it is a per-student
    // decision (approve/reject a claim), same shape as the record it opens
    // from, but its own screen because it is a QUEUE — someone waiting on a
    // decision, like the inbox below it.
    href: '/admin/payments',
    labelAr: copy.admin.nav.payments,
    icon: Wallet,
    permission: 'payment:read',
    group: 'money',
  },
  {
    // «مراجعة سريعة» — the same queue, one card at a time, for the phone a
    // push lands on. Right under the table it is a second view of, and gated
    // like the page itself (`adminMobile`), which also 404s on its own.
    href: '/admin/review',
    labelAr: copy.admin.nav.review,
    icon: Smartphone,
    permission: 'payment:read',
    feature: 'adminMobile',
    group: 'money',
  },
  {
    // «التحويلات الواردة» — the evidence behind the queue above it. Its own
    // entry rather than a tab inside `/admin/payments` because it answers a
    // different question: that screen is "who is asking", this is "what
    // actually arrived", and most of the time the two are matched by the
    // piastre code with nobody reading either.
    href: '/admin/transfers',
    labelAr: copy.admin.nav.transfers,
    icon: ArrowDownLeft,
    permission: 'payment:read',
    feature: 'transfers',
    group: 'money',
  },
  {
    // «الاشتراكات والإيرادات» — directly under the review queue: `payments`
    // decides a CLAIM, this reports the subscriptions those decisions
    // produced. Same `payment:read`, deliberately — see the controller's own
    // note on why this is not a second permission. The overview it lands on is
    // `expense:read`; an account without that is sent on to «الاشتراكات»
    // (`finance/page.tsx`) instead of a 403.
    href: '/admin/finance',
    labelAr: copy.admin.nav.finance,
    icon: Coins,
    permission: 'payment:read',
    group: 'money',
  },
  {
    // «أكواد الفتح» — under the money pair because it IS a sale, just one
    // agreed on WhatsApp instead of claimed through the checkout: the price
    // on each code is what the student paid. `payment:read` to see the list,
    // like the two above; creating and pulling a code is `payment:review`,
    // checked by the API and by the page before it renders the controls.
    href: '/admin/unlock-codes',
    labelAr: copy.admin.nav.unlockCodes,
    icon: TicketCheck,
    permission: 'payment:read',
    group: 'money',
  },
  {
    // «كوبونات الخصم» — beside the codes: both decide what a student pays
    // (or does not) for a subscription. `payment:read` to look, like the
    // rows around it; making and stopping a code is `payment:review`, checked
    // by the API and by the page before it draws the form. Gated like its
    // controller (`@RequireFeature('coupons')`).
    href: '/admin/coupons',
    labelAr: copy.admin.nav.coupons,
    icon: TicketPercent,
    permission: 'payment:read',
    feature: 'coupons',
    group: 'money',
  },
  {
    // «شحن المحفظة» — find a student, see the balance, put money in (or take
    // a wrong credit back out). Beside the codes: a wallet code is made on
    // that screen, and both are money that reaches a student without a
    // checkout. `payment:read` to look; moving money is `payment:review`,
    // checked by the API and by the page before it draws the forms.
    href: '/admin/wallet',
    labelAr: copy.admin.nav.wallet,
    icon: PiggyBank,
    permission: 'payment:read',
    group: 'money',
  },
  {
    // «طلبات الشحن» — the live queue of InstaPay / Vodafone Cash top-ups, with
    // its own badge. Its own row and not a tab of the desk above because it is
    // a QUEUE, like «المدفوعات»: someone is waiting on a decision.
    href: '/admin/wallet/requests',
    labelAr: copy.admin.nav.walletRequests,
    icon: BanknoteArrowUp,
    permission: 'payment:read',
    group: 'money',
  },
  {
    // «الكتب» — the shelf: every title, its cover, its course, its term and
    // its price. It was only ever the second TAB of the queue below, and the
    // owner asked for «صفحة في الداشبورد أختار فيها الكتاب» while standing one
    // tab away from it. Its own row, above the queue it feeds.
    //
    // `book:read` and not `book-order:read`: what is on sale and what somebody
    // bought are separate permissions in `permissions.ts`, and this screen is
    // the first one. `activeNavItem` takes the LONGEST matching prefix, so on
    // `/admin/books/catalog` this row lights up and the queue's does not.
    href: '/admin/books/catalog',
    labelAr: copy.admin.nav.bookCatalog,
    icon: LibraryBig,
    permission: 'book:read',
    feature: 'books',
    group: 'books',
  },
  {
    // الكتاب الورقي — a shipping queue, same shape as the payment review
    // queue above but its own permission: shipping a book decides nothing
    // about money or platform access, so it never needed `payment:*`.
    href: '/admin/books',
    labelAr: copy.admin.nav.books,
    icon: PackageOpen,
    permission: 'book-order:read',
    feature: 'books',
    group: 'books',
  },
  {
    // الواجب — the review queue. Beside «أوراق الامتحانات» because the two are
    // the same act on two kinds of work: something a student handed in that is
    // waiting on a mark. Its own permission, so a role that may look at exam
    // papers does not silently gain the ability to delete a student's uploads.
    href: '/admin/homework',
    labelAr: copy.admin.nav.homework,
    icon: NotebookPen,
    permission: 'homework:read',
    feature: 'homework',
    group: 'exams',
  },
  {
    // «السؤال المقالي اليومي» — the schedule and its marking queue, directly
    // under الواجب: the same act (written work waiting on a mark) and the same
    // permission, so whoever may open one may open the other.
    href: '/admin/essays',
    labelAr: copy.admin.nav.essays,
    icon: PenLine,
    permission: 'homework:read',
    feature: 'dailyEssay',
    group: 'exams',
  },
  {
    // «ركن الأسئلة» — بنك الأسئلة. The page has existed since the quiz engine
    // shipped and had NO row here: the only ways in were a link at the foot of
    // the exam builder and the games screen. It is where every quiz, exam and
    // game question is written, pasted and deleted, so it gets its own door,
    // directly above the exams it feeds. `question:write` — the permission
    // `AdminQuestionsController` carries, and the one «أسئلة الألعاب» below
    // already asks for. No feature flag: every stack has a bank.
    href: '/admin/questions',
    labelAr: copy.admin.nav.questions,
    icon: FileQuestion,
    permission: 'question:write',
    group: 'questions',
  },
  {
    // «اختبارات مجانية» — the public no-account self-test per lesson. Right
    // under the bank because it is the same act (writing questions) for a
    // different audience. `question:write`, like the bank: the API guards the
    // whole `/api/admin/practice` surface with the question permissions, and
    // the screen exists to write. No `feature`: `practice.enabled` is a runtime
    // FLAG, not an entitlement this table can read, and while it is off the
    // page says so and links to «الفلاجات» instead of hiding the door to it.
    href: '/admin/practice',
    labelAr: adminPractice.nav,
    icon: ClipboardCheck,
    permission: 'question:write',
    group: 'questions',
  },
  {
    // امتحانات الشهر — and the ONLY door to a monthly exam. `LESSON_KINDS` in
    // the lesson panel is `['video','text','attachment']` on purpose, so there
    // is no path through the course editor that can author one; without this
    // row the screen exists and cannot be reached.
    //
    // ⚠️ `quiz:write`, NOT `quiz:read`. `quiz:read` is in the STUDENT
    // permission set (`apps/api/src/auth/permissions.ts`), so gating this on it
    // would render an admin link for every signed-in student whose session
    // reached the sidebar — the exact bug the courses row above documents for
    // `course:read` vs `course:read-admin`. `AdminExamsController` carries
    // `quiz:write`; the sidebar asks for the same thing.
    href: '/admin/exams',
    labelAr: copy.admin.nav.monthlyExams,
    icon: CalendarClock,
    permission: 'quiz:write',
    feature: 'exams',
    group: 'exams',
  },
  {
    // تصحيح الورق — the essay queue. Directly under «امتحانات الشهر» because it
    // is the other half of one paper: what he sets, and what comes back needing
    // a human. Its own permission, `attempt:grade`, so a role that may author a
    // paper does not automatically hold the pen that moves a student's score.
    // ⚠️ ومن غير `feature: 'exams'` عن قصد. الشاشة دي بتصحّح **كل** سؤال
    // مقالي على المنصة — كويزات المحاضرات وامتحان نهاية الكورس كمان، مش
    // امتحان الشهر بس. والسؤال المقالي اللي ماتصحّحش بيتحسب صفر في مجموع
    // الطالب، فإخفاؤها مع فيتشر الامتحانات الشهرية كان هيصفّر درجات على
    // ستاك مالوش امتحانات شهرية أصلًا.
    href: '/admin/grading',
    labelAr: copy.admin.nav.grading,
    icon: SquarePen,
    permission: 'attempt:grade',
    group: 'exams',
  },
  {
    // لوحة الشرف — تحت التصحيح مباشرة، وده مقصود: الورقة بتتثبّت من الشاشة
    // اللي فوق، والصف اليدوي بيتحط من دي، والاتنين بيطلعوا على نفس اللوحة
    // العامة. حد بيدوّر على «مين على اللوحة» بيلاقي الشاشتين جنب بعض.
    //
    // `feature: 'honorBoard'` زي الراوت بالظبط: ستاك مقفول فيه الفيتشر مالوش
    // لوحة ولا أرشيف، والشاشة كانت هتبقى زرار بيكتب في جدول مالوش قارئ.
    href: '/admin/honor-board',
    labelAr: copy.admin.nav.honorBoard,
    icon: Trophy,
    permission: 'honor:read',
    feature: 'honorBoard',
    group: 'students',
  },
  {
    // «أسئلة الألعاب» — `quizGame` مقفولة افتراضيًا على أي ستاك غير أيمن،
    // والأسئلة بتتكتب ببنك الأسئلة فنفس صلاحيته.
    href: '/admin/games',
    labelAr: copy.admin.nav.games,
    icon: Gamepad2,
    permission: 'question:write',
    feature: 'quizGame',
    group: 'questions',
  },
  {
    // «أسئلة كتب خارجية» — نفس `question:write` بالظبط، زي «أسئلة الألعاب»
    // فوقها. مفيش فيتشر فلاج: دي للكل مش أيمن بس.
    href: '/admin/question-books',
    labelAr: copy.admin.nav.questionBooks,
    icon: Library,
    permission: 'question:write',
    group: 'questions',
  },
  {
    href: '/admin/attempts',
    labelAr: copy.admin.nav.attempts,
    icon: ClipboardList,
    permission: 'attempt:read',
    group: 'exams',
  },
  {
    // `analytics:read` — the same permission the per-quiz item analysis
    // carries, so a role that may read one may read the other. In `teaching`
    // rather than `system`: it is about students and lessons, not about how
    // the platform is configured.
    href: '/admin/analytics',
    labelAr: copy.analytics.title,
    icon: ChartColumn,
    permission: 'analytics:read',
    group: 'students',
  },
  {
    // «الأوائل» — تحت التحليلات مباشرة وبنفس صلاحيتها: الاتنين قراية على
    // الدفعة كلها ومفيهمش كتابة. `Medal` مش `Trophy`: الكاس بتاع «لوحة
    // الشرف» فوق، ودي الشاشتين اللي أكتر حاجة محتاجين يتفرّقوا من بعيد — دي
    // الترتيب الداخلي بالنقط، ودي اللي بتتنشر للعامة.
    //
    // من غير `feature`: الترتيب شغّال عند كل مدرّس (صفحة «ترتيبي» عند
    // الطالب مش ورا فيتشر)، فالشاشة اللي بتوريه للمدرّس ماينفعش تبقى ورا فيتشر.
    href: '/admin/leaderboard',
    labelAr: copy.admin.nav.leaderboard,
    icon: Medal,
    permission: 'analytics:read',
    group: 'students',
  },
  {
    // المساعد's inbox. In `teaching`, not `system`: it is student contact,
    // and it belongs beside the attempts list — the other screen where
    // someone is waiting on an answer.
    href: '/admin/inbox',
    labelAr: copy.admin.nav.inbox,
    icon: Inbox,
    permission: 'conversation:read',
    feature: 'assistant',
    group: 'messages',
  },
  {
    // «رسايل م. أيمن». Directly under the inbox because the two screens are
    // the two directions of one conversation — and `outreach:read`, not
    // `conversation:read`, so a support role that answers questions does not
    // silently gain an audit of everything sent in the instructor's name.
    href: '/admin/outreach',
    labelAr: copy.admin.nav.outreach,
    icon: Send,
    permission: 'outreach:read',
    group: 'messages',
  },
  {
    // The one deliberate exception to «مفيش زرار إرسال للكل» — its own link,
    // its own icon, right beside the automated log so the two are never
    // mistaken for one feature. `conversation:reply`, the same authority
    // `AdminInboxController` already guards a reply with.
    //
    // NOT `Megaphone`: «التسويق» below already owns that icon, and these two
    // are the pair most worth telling apart at a glance — one writes into a
    // conversation the student already has with the instructor, the other
    // sends a message out to a phone.
    href: '/admin/broadcast',
    labelAr: copy.admin.nav.broadcast,
    icon: MessagesSquare,
    permission: 'conversation:reply',
    feature: 'broadcast',
    group: 'messages',
  },
  {
    // «متابعة الطلبة» — between the log and the send button, because it is the
    // screen that produces the REASON to send. `student:read`, not
    // `outreach:read`: the rows are students and their progress, and every one
    // of them links to a record that same permission already opens. The send
    // routes under it carry `conversation:reply` on their own.
    href: '/admin/follow-up',
    labelAr: copy.admin.nav.followUp,
    icon: UserRoundSearch,
    permission: 'student:read',
    group: 'students',
  },
  {
    // «المشتركين» — beside «متابعة الطلبة», on the same `student:read`: both
    // are lists of students with their numbers, and this one is where the
    // ads file comes from. `feature` like the API, so a stack without the
    // report has no row pointing at a 404.
    href: '/admin/subscribers',
    labelAr: subscribersCopy.nav,
    icon: UserRoundCheck,
    permission: 'student:read',
    feature: 'subscribersReport',
    group: 'students',
  },
  {
    // «متابعة التنزيل» — accounts that opened many lectures in a day. With the
    // students, on the same `student:read`: every row is a student to look at,
    // linking to the record that permission opens. `feature` like the API.
    href: '/admin/video-watch',
    labelAr: videoWatchCopy.nav,
    icon: ShieldAlert,
    permission: 'student:read',
    feature: 'videoKeyWatch',
    group: 'students',
  },
  {
    href: '/admin/taxonomy',
    labelAr: copy.admin.nav.taxonomy,
    icon: GraduationCap,
    permission: 'taxonomy:read',
    group: 'content',
  },

  {
    // «السناتر» — the centres and their weekly slots. A group of its own and
    // not three more rows under «التدريس»: the person who opens these is often
    // not the one who teaches — whoever stands at a centre's door holds
    // `center:attendance` and may hold nothing else, and a sidebar that buries
    // their one screen inside a list of teaching tools is one they cannot find.
    //
    // No `feature` on purpose. A stack with no centre simply has an empty
    // list here; the student side hides the question by data, not by a flag.
    href: '/admin/centers',
    labelAr: copy.admin.nav.centers,
    icon: School,
    permission: 'center:read',
    group: 'centers',
  },
  {
    // The door. `center:attendance` alone, deliberately — the one permission
    // an assistant at the door is given, so this row must not ask for
    // `center:read` on top of it.
    href: '/admin/centers/scan',
    labelAr: copy.admin.nav.centersScan,
    icon: ScanLine,
    permission: 'center:attendance',
    group: 'centers',
  },
  {
    // Here and not under «الاشتراكات والإيرادات»: `/admin/finance` is
    // `payment:read`, and a role that may read the centre money is not
    // thereby a role that may read subscription revenue.
    href: '/admin/centers/finance',
    labelAr: copy.admin.nav.centersFinance,
    icon: HandCoins,
    permission: 'center:read',
    group: 'centers',
  },
  {
    // «حجوزات السناتر» — the public reservation page's inbox. `center:read`
    // like the rest of the group; the decisions on it ask `center:write`.
    href: '/admin/centers/reservations',
    labelAr: reservationsCopy.admin.nav,
    icon: ClipboardList,
    permission: 'center:read',
    feature: 'centerReservations',
    group: 'centers',
  },
  {
    href: '/admin/centers/reservations/setup',
    labelAr: reservationsCopy.admin.navSetup,
    icon: Settings,
    permission: 'center:write',
    feature: 'centerReservations',
    group: 'centers',
  },

  {
    // التسويق — الرسايل اللي بتخرج برّه المنصة. مجموعتها لوحدها ومش تحت
    // «التدريس»: دي مش رسالة بمناسبة حصلت للطالب جوه المنصة (ده outreach
    // فوق) — دي حملة بتتبعت لحد أصلاً برّه.
    href: '/admin/marketing/campaigns',
    labelAr: copy.admin.nav.marketing,
    icon: Megaphone,
    permission: 'marketing:read',
    feature: 'marketing.whatsapp',
    group: 'messages',
  },
  {
    // «استوديو البوستات». Its own row and not only a tab under «التسويق»:
    // that row is gated on WhatsApp, and a stack can have the studio without
    // it.
    href: '/admin/marketing/posts',
    labelAr: socialPostsCopy.nav,
    icon: Share2,
    permission: 'social:read',
    feature: 'socialPosts',
    group: 'messages',
  },
  {
    // «يوتيوب» — the teacher's channel, beside the social studio: the same
    // permission family, its own entitlement.
    href: '/admin/youtube',
    labelAr: youtubeStudioCopy.nav,
    icon: MonitorPlay,
    permission: 'social:read',
    feature: 'youtubeStudio',
    group: 'messages',
  },
  {
    // «البث المباشر» — beside «يوتيوب»: the same channel, its own entitlement,
    // so a stack can have the live screen without the editing studio.
    href: '/admin/live',
    labelAr: liveCopy.nav,
    icon: Radio,
    permission: 'social:read',
    feature: 'live',
    group: 'messages',
  },

  {
    href: '/admin/home',
    labelAr: copy.admin.nav.home,
    icon: Home,
    permission: 'home:read',
    group: 'site',
  },
  {
    // «البانرات الترويجية» — under «الصفحة الرئيسية» and on its permissions:
    // both decide what a reader sees first on a page. `feature` like the
    // routes, so a stack without the strip has no screen feeding it.
    href: '/admin/promo-banners',
    labelAr: promoBannersCopy.admin.nav,
    icon: GalleryHorizontalEnd,
    permission: 'home:read',
    feature: 'promoBanners',
    group: 'site',
  },
  {
    href: '/admin/navigation',
    labelAr: copy.admin.nav.navigation,
    icon: ListTree,
    permission: 'nav:read',
    group: 'site',
  },
  {
    href: '/admin/media',
    labelAr: copy.admin.nav.media,
    icon: FileImage,
    permission: 'media:read',
    group: 'site',
  },

  {
    // Branding, SEO and contact all live on this one screen (Task 8's stub
    // grew into the real settings editor) — the label and icon are the
    // generic "settings" pair, not the branding-only ones, now that saving a
    // logo is one section among three rather than the whole page.
    href: '/admin/settings/branding',
    labelAr: copy.admin.nav.settings,
    icon: Settings,
    permission: 'settings:read',
    group: 'system',
  },
  {
    href: '/admin/news',
    labelAr: copy.admin.nav.news,
    icon: Newspaper,
    permission: 'news:read',
    group: 'site',
  },
  {
    // «ملفات PDF» — public downloads with their own indexed page. Beside the
    // articles and on their permissions: the same kind of published content,
    // by the same people. Ayman's stack only (the API 404s it elsewhere).
    href: '/admin/pdfs',
    labelAr: pdfsCopy.admin.title,
    icon: FileDown,
    permission: 'news:read',
    group: 'site',
    aymanOnly: true,
  },
  {
    // «التصميمات» — the graphic designer's folders. Beside the other things
    // the site shows; Ayman's stack only (the API 404s it elsewhere).
    href: '/admin/designs',
    labelAr: designsCopy.nav,
    icon: Brush,
    permission: 'design:read',
    group: 'site',
    aymanOnly: true,
  },
  {
    // «المونتاج» — the video editor's hand-overs. Behind its entitlement, not
    // `aymanOnly`: a teacher's stack can be given it from the platforms screen.
    href: '/admin/montage',
    labelAr: montageCopy.nav,
    icon: Clapperboard,
    permission: 'montage:read',
    feature: 'montage',
    group: 'site',
  },
  {
    // «المساعد يقدر يعمل إيه». في `system` جنب الفلاجات وسجل التدقيق: التلاتة
    // بيتسألوا عن المنصة نفسها مش عن التدريس.
    //
    // ⚠️ `staff:manage` مش `role:read`. كانت `role:read`، وهي محجوبة عن المدرّس
    // (`OWNER_WITHHELD`) — فالصفحة اللي بيضيف منها مساعد ويحدد صلاحياته
    // ماكانتش بتظهر له في السايدبار خالص، مع إن الـAPI وراها بيقبل منه، والصفحة
    // نفسها بتخبّي جدول الرول عنه وبتسيب قسم الفريق. فدوّر على طريق تاني، ولقى
    // «تغيير الدور» في صفحة الطالب — باب الأدمن — وخد 403.
    //
    // والأمان ماتغيّرش: كل كتابة على الشاشة دي بتعدّي على فحوصات السيرفر
    // (مايعدّلش نفسه، ولا صاحب المنصة، ولا حد معاه أكتر منه، ولا يفتح حاجة
    // مش معاه). والجدول بتاع الرول لسه `role:read`.
    href: '/admin/roles',
    labelAr: copy.admin.nav.roles,
    icon: ShieldCheck,
    permission: 'staff:manage',
    group: 'system',
  },
  {
    // «ربط Claude» — keys an AI assistant calls the admin API with.
    // `admin:access` like the API: every staff account makes keys for itself,
    // and a key never carries more than its creator holds.
    href: '/admin/agent-tokens',
    labelAr: agentTokensCopy.nav,
    icon: KeyRound,
    permission: 'admin:access',
    feature: 'agentTokens',
    group: 'system',
  },
  {
    href: '/admin/flags',
    labelAr: copy.admin.nav.flags,
    icon: Flag,
    permission: 'flags:read',
    group: 'system',
  },
  {
    // The error log. In `system`, beside the audit trail, because both answer
    // "what happened" rather than "what should I teach" — and because during
    // an incident it is the first screen to open, so it wants to be next to
    // the other one that is read the same way.
    href: '/admin/errors',
    labelAr: copy.admin.nav.errors,
    icon: AlertTriangle,
    permission: 'diagnostics:read',
    group: 'system',
  },
  {
    href: '/admin/audit',
    labelAr: copy.admin.nav.audit,
    icon: ScrollText,
    permission: 'audit:read',
    group: 'system',
  },
  {
    href: '/admin/profile',
    labelAr: copy.admin.nav.profile,
    icon: UserCog,
    permission: 'admin:access',
    group: 'system',
  },
  {
    // منصات المدرّسين. `system`, at the end: it is the only section that is
    // about stacks OTHER than this one, so it reads last rather than beside
    // the screens that configure the stack you are standing on.
    //
    // `admin:access` is the permission every admin session already holds —
    // it is here because the field is required and the three consumers filter
    // on it, NOT because it gates anything. `aymanOnly` is the gate; see the
    // note on the field.
    href: '/admin/platforms',
    labelAr: copy.admin.nav.platforms,
    icon: Building2,
    permission: 'admin:access',
    group: 'system',
    aymanOnly: true,
  },
] as const;

/**
 * Render order of the sidebar blocks, and the heading each one carries.
 *
 * «التدريس» used to hold 28 of the 40 rows — courses, money, books, exams and
 * messages in one run — and the owner could not find anything in it. Each
 * block is now one job: what you teach, what you ask, what comes back to be
 * marked, who the students are, the money, the books, and the messages.
 */
export const ADMIN_NAV_GROUPS: readonly { id: AdminNavGroup; labelAr: string | null }[] = [
  { id: 'overview', labelAr: null },
  { id: 'content', labelAr: copy.admin.nav.groupContent },
  { id: 'questions', labelAr: copy.admin.nav.groupQuestions },
  { id: 'exams', labelAr: copy.admin.nav.groupExams },
  { id: 'students', labelAr: copy.admin.nav.groupStudents },
  { id: 'money', labelAr: copy.admin.nav.groupMoney },
  { id: 'books', labelAr: copy.admin.nav.groupBooks },
  { id: 'messages', labelAr: copy.admin.nav.groupMessages },
  { id: 'centers', labelAr: copy.admin.nav.groupCenters },
  { id: 'site', labelAr: copy.admin.nav.groupSite },
  { id: 'system', labelAr: copy.admin.nav.groupSystem },
] as const;

/**
 * The rows a given session may see — the one rule, for every surface.
 *
 * Both callers used to spell `ADMIN_NAV.filter((item) =>
 * permissions.includes(item.permission))` out by hand: the sidebar and the
 * mobile sheet through `admin-nav-list.tsx`, and `/admin`'s section grid. Two
 * copies of a visibility rule is how a section ends up hidden from the
 * sidebar and still sitting as a tile on the overview — which is exactly what
 * `aymanOnly` would have caused on the day it was added.
 *
 * `activeNavItem` deliberately does NOT go through this: the breadcrumb has
 * to resolve a title for a page you are already standing on, and a route that
 * renders is a route whose name should appear at the top of it.
 */
export function visibleNavItems(
  permissions: readonly string[],
  features: Entitlements,
): readonly AdminNavItem[] {
  return ADMIN_NAV.filter(
    (item) =>
      permissions.includes(item.permission) &&
      (!item.aymanOnly || IS_AYMAN) &&
      // مطلوب عن قصد ومالوش قيمة افتراضية: سطح جديد ينسى يمرّره يبقى خطأ
      // كومبايل، مش قسم بيظهر على ستاك مقفول عنده.
      (item.feature === undefined || features[item.feature]),
  );
}

/**
 * The active link for a path. Longest matching `href` wins, so
 * `/admin/settings/branding` beats `/admin` — the sidebar, the breadcrumb and
 * the mobile sheet all have to agree on this or two things look "current" at
 * once.
 */
export function activeNavItem(pathname: string): AdminNavItem | null {
  return (
    [...ADMIN_NAV]
      .filter((item) =>
        item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href),
      )
      .sort((a, b) => b.href.length - a.href.length)[0] ?? null
  );
}
