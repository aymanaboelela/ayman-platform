/**
 * The admin half of the Arabic string table: the course builder, the exam and
 * question-bank editors, and the «نيوز» editor.
 *
 * These three namespaces used to sit in `copy/ar.ts` next to everything else,
 * and that cost every student a download they could never use. A bundler
 * cannot tree-shake properties off a single object literal — `copy.dashboard`
 * and `copy.admin` are two keys of one value, so whatever imports the value
 * imports both. Measured on the shipped build: the table was its own 28 KB
 * gzip client chunk on 64 of 65 routes, and 36,919 of its 110,857 characters
 * — a full third — were `admin` + `quizAdmin` + `adminNews`, screens a student
 * account cannot reach at all.
 *
 * So this is a dependency direction, not a file move. This module knows about
 * the student table; the student table knows nothing about this one. Only a
 * module that names `@ayman/contracts/copy/admin` pulls these strings into a
 * chunk.
 *
 * ⚠️ The `copy` exported below is the WHOLE table — every student namespace
 * plus the three admin ones — so an admin call site still reads
 * `copy.admin.save` next to `copy.nav.courses` and `copy.common.empty`, and
 * the only thing that changed for it is the import specifier. That also means
 * this object must never be re-exported from `copy/ar.ts` or from the
 * `@ayman/contracts` root barrel. Doing so puts the admin table back on every
 * student route and nothing fails — no error, no type break, the chunk just
 * quietly grows a third again.
 *
 * Five strings are aliased out of `student.common` rather than defined here,
 * each marked at its key. They are read from student-facing components, and a
 * student component reaching into `copy.admin.*` is precisely what would drag
 * this module back onto /dashboard. `copy/ar.ts` owns them; these are aliases,
 * so the admin wording and the student wording cannot drift apart.
 */
// The self-reference, not `./ar`. apps/api reaches these strings at RUNTIME —
// `lesson.service.ts` throws with `copy.admin.lesson.*` — and Node loading this
// file would then choke on an extensionless relative specifier, exactly the way
// it already refuses to load `src/index.ts`. Every other cross-module import
// inside this package goes through the exports map for that reason.
import { copy as student } from '@ayman/contracts/copy';

const admin = {
  nav: {
    dashboard: 'لوحة التحكم',
    content: 'المحتوى',
    courses: 'الكورسات',
    questions: 'بنك الأسئلة',
    monthlyExams: 'امتحانات الشهر',
    grading: 'تصحيح الورق',
    // ── Plan 6 appends below. Plan 3 owns this sub-namespace; entries are
    // ADDED here, never rewritten, or every existing admin link breaks.
    overview: 'نظرة عامة',
    students: 'الطلبة',
    attempts: 'المحاولات',
    taxonomy: 'الهيكل الدراسي',
    home: 'الصفحة الرئيسية',
    navigation: 'القوائم',
    branding: 'الهوية البصرية',
    flags: 'خصائص التشغيل',
    // «الفريق» أولًا: ده اللي المدرّس بيدوّر عليه لما عايز يضيف مساعد.
    roles: 'الفريق والصلاحيات',
    /** زرار «ادخل كطالب» في أسفل سايد بار الأدمن — بيوديه `/dashboard` بنفس
     *  جلسته هو، مش انتحال شخصية حد. أيمن بس: شوف `aymanOnly` في `app-sidebar.tsx`. */
    studentView: 'الصفحة كطالب',
    news: 'نيوز',
    media: 'مكتبة الوسائط',
    videos: 'الفيديوهات',
    errors: 'الأعطال',
    audit: 'سجل النشاط',
    settings: 'الإعدادات',
    profile: 'الملف الشخصي',
    /** المساعد's inbox. Sits in the teaching group — it is student contact,
     *  not site configuration. */
    inbox: 'صندوق الوارد',
    /** «رسايل م. أيمن». Teaching group too, and directly under the inbox: the
     *  two screens are the two directions of the same conversation. */
    assistantQuestions: 'أسئلة الطلبة',
    outreach: 'رسايلي للطلبة',
    /** Vodafone Cash review queue. */
    payments: 'المدفوعات',
    /** «التحويلات الواردة» — the ledger under the review queue. */
    transfers: 'التحويلات الواردة',
    /** «مين دفع، قد إيه، وهيخلص إمتى» — the money side of `payments` above:
     *  that screen reviews a CLAIM, this one reports the SUBSCRIPTIONS it
     *  produced. */
    finance: 'الاشتراكات والإيرادات',
    /** «أكواد الفتح» — a six-character code that opens a lecture, a unit, a
     *  term or the whole course for the one student who types it. */
    unlockCodes: 'أكواد الفتح',
    coupons: 'كوبونات الخصم',
    /** «المحفظة» — the desk (find a student, credit or debit) and the live
     *  queue of InstaPay / Vodafone Cash top-up requests. */
    wallet: 'شحن المحفظة',
    walletRequests: 'طلبات الشحن',
    /** «لوحة التحكم على الموبايل» — the one-at-a-time review card. */
    review: 'مراجعة سريعة',
    /** الكتاب الورقي — the shipping queue. */
    books: 'طلبات الكتب',
    /**
     * «الكتب» — the SHELF: every title, its cover, its course, its term and its
     * price. It used to be reachable only as the second tab inside «طلبات
     * الكتب», and «عايز صفحة في الداشبورد أختار فيها الكتاب» was asked by the
     * person who had been one tab away from it for weeks. A sidebar row of its
     * own, directly above the queue it feeds.
     */
    bookCatalog: 'الكتب',
    /**
     * الواجب — the review queue. In the teaching group, directly under the
     * inbox pair: it is the third screen where somebody is waiting on an
     * answer from him, and the only one where the answer is a mark.
     */
    homework: 'الواجبات',
    /** «السؤال المقالي اليومي» — the schedule and the marking queue. */
    essays: 'الأسئلة المقالية',
    /**
     * لوحة الشرف — تحت «تصحيح الورق» في مجموعة التدريس.
     *
     * جنبه مش بالصدفة: الورقة المثبّتة بتتحط من شاشة التصحيح، والصف اليدوي
     * بيتحط من هنا، والاتنين بيطلعوا على نفس اللوحة. الشاشتين جنب بعض عشان
     * حد بيدوّر على «مين على اللوحة» مايفضلش يلف.
     */
    honorBoard: 'لوحة الشرف',
    games: 'أسئلة الألعاب',
    questionBooks: 'أسئلة كتب خارجية',
    // ── قسم التسويق — واتساب برة المنصة، لأول مرة. غير من «رسايلي للطلبة»
    // (outreach) اللي بتتبعت جوه المنصة نفسها لكل طالب بمناسبة حصلت له.
    marketing: 'التسويق',

    /** The one deliberate exception to «مفيش زرار إرسال للكل» in
     *  `outreach.settingsNote` — its own screen, so the two are never read as
     *  the same feature. See `AdminBroadcastController`'s header. */
    broadcast: 'رسالة للطلبة',
    /**
     * «متابعة الطلبة» — the queue of people who stopped, and the people who
     * signed up and never started. Sits between the inbox pair and the two
     * send screens, because it is the one that CREATES the reason to send.
     */
    followUp: 'متابعة الطلبة',
    /**
     * «الأوائل» — ترتيب كل دفعة بالنقط، نفس أرقام صفحة «ترتيبي» عند الطالب.
     * جنب «التحليلات» في التدريس: الاتنين قراية على الدفعة كلها.
     */
    leaderboard: 'الأوائل',
    /**
     * «منصات المدرّسين» — the control plane, and the ONLY admin section that
     * is not gated on a permission. Every instructor holds `role: 'admin'`
     * (= `'*'`) on their own stack, so a permission would render this link for
     * them too; `aymanOnly` on the nav row is the gate. See `nav-items.ts`.
     */
    platforms: 'منصات المدرّسين',
    /** «السناتر» — the physical centres: their weekly slots, who booked
     *  which, the door scanner and the money the classes brought in. Its own
     *  group: it is run by different people (whoever stands at the door) and
     *  read for a different reason than anything under «التدريس». */
    centers: 'السناتر',
    centersScan: 'تسجيل الحضور',
    centersFinance: 'فلوس السناتر',
    // ── Sidebar group headings. The nav is eleven links long; ungrouped,
    //    it reads as one undifferentiated list and nobody scans it.
    groupContent: 'الكورسات والمحتوى',
    groupQuestions: 'بنك الأسئلة',
    groupExams: 'الامتحانات والتصحيح',
    groupStudents: 'الطلبة',
    groupMoney: 'الفلوس والاشتراكات',
    groupBooks: 'الكتب',
    groupMessages: 'الرسايل والتسويق',
    groupCenters: 'السناتر',
    groupSite: 'الموقع',
    groupSystem: 'النظام',
  },
  common: {
    create: 'إضافة',
    save: 'حفظ',
    saving: 'جارٍ الحفظ',
    saved: 'اتحفظ',
    /** Aliased: the student quiz runner toasts this when an answer fails to save. */
    saveFailed: student.common.saveFailed,
    cancel: 'إلغاء',
    /** Aliased: the accessible name of every `DialogContent`/`SheetContent`
     *  close button, student side included — the mobile nav sheet, the exam
     *  gate, the submit dialog. */
    close: student.common.close,
    delete: 'حذف',
    deleteConfirm: 'الإجراء ده مش هيترجع.',
    required: 'الحقل ده مطلوب',
    publish: 'نشر',
    /** The course editor's generic refusal — in place of the API's own
     *  «PATCH /api/admin/… failed with 400: {…}», which used to reach the
     *  toast, the inline error and the sticky save indicator verbatim. */
    actionFailed: 'مااتنفّذش — حاول تاني.',
    /** A 429 from the API's per-session throttle: the press was fine, it was
     *  just the eleventh in a second. */
    rateLimited: 'طلبات كتير ورا بعض — استنى ثواني وجرّب تاني.',
  },
  /**
   * The course editor's ONE status read-out, which replaced the «حفظ» button
   * that used to sit under every block on the page.
   *
   * The wording carries the rule, because the rule is the reassurance: nothing
   * here has to be saved, and nothing here is visible to a student until it is
   * published. An editor who does not know that reads a page with no save
   * button as a page that is losing their work.
   */
  autosave: {
    idle: 'كل حاجة بتتحفظ لوحدها كمسودة',
    saving: 'بيحفظ…',
    saved: 'اتحفظ',
    error: 'مااتحفظش',
    retry: 'نجرّب تاني',
    /** `aria-label` on the read-out, which is otherwise three words of status
     *  with no clue what they describe. */
    region: 'حالة حفظ الكورس',
  },
  /**
   * `app/(admin)/error.tsx` — the staff-side error boundary.
   *
   * Terser than the three student- and visitor-facing ones in
   * `copy.errors.*`, and it is allowed to be, because the audience is the
   * person who can actually go and read the log. So it skips the reassurance
   * those need («المشكلة عندنا مش عندك», «مفيش حاجة ضاعت») and says the one
   * thing an editor needs to know instead: whether the write they were in the
   * middle of landed.
   *
   * It cannot answer that honestly either way — a render can throw after a
   * Server Action has already committed — so it says exactly that and tells
   * them to reload and look, rather than guessing.
   *
   * `digestLabel` is NOT redefined here. It is `copy.errors.digestLabel` and
   * it resolves from this module too, because the export below spreads the
   * whole student table in; one product, one name for that number.
   */
  error: {
    title: 'الصفحة وقعت',
    body: 'حصل خطأ على السيرفر والصفحة مااتعرضتش. ولو كان فيه حفظ في نصه، مش مضمون إنه عدّى — تحميل الصفحة تاني وتأكيد من آخر تغيير قبل الكمالة.',
    /** Sits beside the digest. The number is only useful to someone who knows
     *  it also appears in the server log, and nothing else on this screen
     *  says so. */
    digestHint: 'الكود ده موجود جنب تفاصيل الخطأ في لوج السيرفر',
    /** The API refused one of the page's reads with 403 — `ADMIN_FORBIDDEN_DIGEST`. */
    forbiddenTitle: 'الصفحة دي مش ضمن صلاحيات حسابك',
    forbiddenBody:
      'الحساب ده مش متاح له يشوف كل اللي في الصفحة دي. لو محتاجها، صاحب المنصة يقدر يفتحهالك من «الفريق والصلاحيات».',
  },
  course: {
    /* ── ترتيب وفلترة الكورسات ────────────────────────────────────────
     * ٥٦٤ من ٥٦٨ كورس على position = 0، فالترتيب اليدوي بينهار للأقدم أولاً
     * والكورس اللي عملته النهاردة بيبقى الكارت رقم ٥٦٨. */
    listSortLabel: 'الترتيب',
    listSortPosition: 'الترتيب اليدوي',
    listSortNewest: 'الأحدث',
    listSortOldest: 'الأقدم',
    listSortTitle: 'بالاسم',
    listStatusLabel: 'الحالة',
    listStatusAll: 'الكل',
    listStatusPublished: 'منشور',
    listStatusDraft: 'مسوّدة',
    listStatusArchived: 'مؤرشف',
    listSearchLabel: 'دوّر في الكورسات',
    listSearchPlaceholder: 'اسم الكورس أو الرابط…',
    listSearchSubmit: 'دوّر',
    /** `{n}` — عشان حجم القايمة يبقى باين بدل ما يتقدّر. */
    listCount: '{n} كورس',
    listTitle: 'الكورسات',
    /** Under the title on the list. The grid shows covers, so it says what a
     *  missing one means — otherwise the generated scene reads as a bug. */
    listLead: 'كل الكورسات — المنشور والمسودة. اللي مالوش صورة بياخد شكل تلقائي من لون المادة.',
    new: 'كورس جديد',
    /** On a card, before the date. */
    lastUpdated: 'آخر تعديل',
    /** The card's badge for `requiresGrant`. The switch that sets it is worded
     *  as the ACT («قفل الكورس ده»); this is the STATE, so it is one word. */
    lockedBadge: 'مقفول',
    /** The per-card action, next to «معاينة». */
    open: 'افتح',
    /** Only on a published course — the public page it links to is a 404
     *  while it is still a draft. */
    preview: 'معاينة',
    title: 'اسم الكورس',
    edit: 'تعديل الكورس',
    /**
     * The six blocks the editor's form is cut into (`FormSection`).
     *
     * Each `…Note` is ONE sentence and says what the block decides, not what
     * the fields are — the labels already name those. «الكتاب الورقي» is its
     * own block rather than two inputs at the end of the pricing one because
     * it is a different product with a different price and a different
     * fulfilment (a delivery, not an unlock), and sharing a heading with the
     * subscription plans is exactly how a book price gets read as one.
     */
    sectionBasics: 'المعلومات الأساسية',
    sectionBasicsNote: 'الاسم والرابط والوصف — ده اللي بيظهر في قوايم الكورسات وفي نتايج البحث.',
    sectionTaxonomy: 'التصنيف والمنهج',
    sectionTaxonomyNote: 'النظام والصف والمسار والمادة، ومين شايف الكورس من الشُّعَب.',
    sectionCover: 'صورة الكورس',
    sectionCoverNote: 'بتظهر على كارت الكورس وفي لوحة الطالب.',
    sectionPricing: 'الاشتراك والتسعير',
    sectionPricingNote: 'أسعار الاشتراك بالجنيه. أي سعر بتحطه بيقفل الكورس تلقائيًا.',
    sectionBook: 'الكتاب الورقي',
    sectionBookNote: 'كتاب المادة اللي الطالب يطلبه ويتشحنله. مالوش علاقة خالص بسعر الاشتراك.',
    sectionExtras: 'الشارة والملاحظات',
    sectionExtrasNote: 'سطور بتظهر على الكارت وصفحة الكورس — مش بتتحكم في وصول حد.',
    /**
     * The switch that lets the platform say «خلصت الكورس» at all.
     *
     * Worded as a statement about the CONTENT, not about the student: what it
     * answers is «نزل كل المنهج ولا لسه؟», and nothing about access or grading
     * moves when it flips.
     */
    contentComplete: 'المنهج نزل كله',
    /** The switch beside the name drawn over a lecture — uploaded or on YouTube, since both wear our player now. */
    watermarkPhone: 'اظهر رقم الطالب على الفيديو',
    watermarkPhoneHint:
      'علّمها لو عايز رقم الطالب يظهر جنب اسمه — عشان لو حد صوّر الشاشة ونزّلها يبان مين.',
    watermarkName: 'اظهر اسم الطالب على الفيديو',
    watermarkNameHint:
      'اسم الطالب بيتحرك على الفيديو — المرفوع واللي على يوتيوب — فلو حد صوّر الشاشة يبان الفيديو خرج من حساب مين. شيل العلامة لو مش عايزه يظهر في الكورس ده.',
    contentCompleteHint:
      'سيبها فاضية طول ما لسه فيه محاضرات جاية. لغاية ما تعلّمها، الطالب اللي خلّص اللي نازل هيقرا «خلّصنا اللي نزل» مش «خلّصنا الكورس».',
    /** The «⋯» trigger in the editor bar: archive, delete, and the video check. */
    moreActions: 'إجراءات تانية',
    slug: 'المُعرّف في الرابط',
    slugHint: 'حروف إنجليزي صغيرة وأرقام وشرطات — ده اللي بيظهر في العنوان',
    /** The 409 from `updateCourseAction`, which is always the slug. */
    slugTaken: 'الرابط ده مستخدم في كورس تاني. غيّره وجرّب تاني.',
    /**
     * A new course is created with these two already in it, so the instructor
     * lands on a lecture to fill in rather than on an empty page whose only
     * control makes a section. Both are ordinary draft rows and both rename in
     * place — they are a starting point, not a decision.
     */
    firstSectionTitle: 'المقدمة',
    firstLessonTitle: 'المحاضرة الأولى',
    /**
     * The 400 from `updateCourseAction`, which is effectively always
     * `assertOfferingExists`: the (نظام، صف، مسار، مادة) combination has no row
     * in `subject_offerings`, so the course cannot be saved at all until one of
     * the four is changed.
     *
     * It used to arrive as the generic «الحفظ فشل — التغييرات اترجعت زي ما
     * كانت», which names neither the cause nor anything to do about it — and
     * says something untrue besides, since nothing is reverted.
     */
    offeringMissing:
      'التركيبة دي (نظام + صف + مسار + مادة) مش موجودة في المناهج، فمينفعش الكورس يتحفظ بيها. لازم واحد منهم يتغيّر.',
    /**
     * The option that HOLDS a course's existing subject when the picker's
     * list does not contain it. Unnamed on purpose — the taxonomy no longer
     * offers this subject here, so there is no `nameAr` to show, and
     * inventing one would be worse than saying plainly that this is what the
     * course has now.
     */
    subjectCurrent: 'المادة الحالية (تفضل زي ما هي)',
    subtitle: 'وصف مختصر',
    description: 'الوصف',
    system: 'النظام الدراسي',
    year: 'الصف الدراسي',
    track: 'المسار',
    trackNoneYear1: 'الصف الأول مالوش مسار',
    subject: 'المادة',
    subjectEmpty: 'مفيش مواد متاحة للاختيار ده — نظام أو صف أو مسار تاني',
    status: 'الحالة',
    statusDraft: 'مسودة',
    statusPublished: 'منشور',
    statusArchived: 'مؤرشف',
    publish: 'نشر',
    unpublish: 'رجّعه مسودة',
    /** Asked before the course leaves the catalog — every enrolled student,
     *  paying ones included, gets a 404 on it until it is published again. */
    unpublishConfirm: 'لو رجّعت الكورس مسودة، كل الطلبة المشتركين فيه مش هيقدروا يفتحوه لحد ما تنشره تاني. تمام؟',
    publishBlocked: 'لازم يكون فيه محاضرة منشورة واحدة على الأقل',
    /**
     * THE one button.
     *
     * Publishing used to be four independent flags — the course, every section,
     * every lesson, and a quiz's own — so finishing a course meant hunting down
     * and pressing each of them in the right order, and getting it wrong
     * published a course that showed students nothing.
     *
     * Everything else on the page saves itself as a draft, which is «حتى لو ما
     * كملتش، اتخزنت بس ما اتنشرتش». This is the only press that changes what a
     * student can see, so it says so out loud.
     */
    publishAll: 'انشر الكورس كله',
    publishAllHint: 'هينشر الكورس وكل محاضرة جاهزة جواه. اللي لسه ناقص هيفضل مسودة.',
    publishAllConfirm: 'الكورس وكل المحاضرات الجاهزة هيبقوا ظاهرين للطلبة. تمام؟',
    /** Rendered as «اتنشرت ٧ محاضرة». */
    publishAllDone: 'اتنشرت',
    publishAllLessons: 'محاضرة',
    /** The heading over the list of what stayed a draft, and why. */
    publishAllSkipped: 'ما اتنشرتش عشان لسه ناقصة:',
    publishSkipNoVideo: 'مافيهاش فيديو',
    publishSkipNoText: 'مافيهاش محتوى',
    publishSkipNoResources: 'مافيهاش مواد مرفوعة',
    publishSkipQuizNotPublished: 'الاختبار بتاعها لسه مش منشور',
    /**
     * The whole-course video check.
     *
     * The per-lecture check answers when a link is pasted; this answers for a
     * course that is already live, where a video can go private months later
     * and the first report is a student saying «مش شغال». Named lectures, not a
     * count — the point is knowing WHICH one to go and fix.
     */
    videoCheck: 'افحص فيديوهات الكورس',
    videoCheckHint: 'بيسأل يوتيوب عن كل فيديو في الكورس ويقول لك المكسور منهم.',
    videoCheckRunning: 'بنسأل يوتيوب…',
    /** Rendered as «كل الفيديوهات شغالة (٧)». */
    videoCheckAllGood: 'كل الفيديوهات شغالة',
    videoCheckProblems: 'الفيديوهات دي فيها مشكلة:',
    videoCheckNoVideo: 'مافيهاش فيديو أصلاً',
    videoCheckBlocked: 'التضمين مقفول — شغّال على يوتيوب بس',
    videoCheckUnavailable: 'يوتيوب بيقول مش متاح (private أو متمسوح)',
    videoCheckUnknown: 'مقدرناش نتأكد منه',
    videoCheckFailed: 'الفحص مانجحش — نجرّب تاني',
    // I4 (audit): a course with student quiz attempts can never be
    // hard-deleted — attempt_events is append-only at the database level,
    // by design, forever. Archiving (not unpublishing back to draft) is
    // the correct action: it is a distinct, permanent retirement state,
    // not "still being worked on".
    deleteBlockedAttempts: 'الكورس ده فيه محاولات امتحانات لطلبة، فمينفعش يتمسح خالص — أرشفه بدل ما تمسحه',
    archiveConfirm: 'نأرشف الكورس ده؟ هيتشال من واجهة الطلبة.',
    restoreConfirm: 'نرجّع الكورس ده مسودة؟',
    deleteConfirm: 'نمسح الكورس ده؟ الإجراء ده مش هيترجع.',
    empty: 'مفيش كورسات لسه',
    cover: 'صورة الكورس',
    coverHint: 'بتظهر في صفحة الكورسات وفي لوحة الطالب. أحسن مقاس ١٦:٩.',
    /**
     * The course's access policy, in the instructor's words.
     *
     * Still not «مدفوع» here — the checkbox itself only closes the course to
     * new students; it says nothing about money. Once a price is set below it
     * closes automatically, and THAT is what makes it paid — see
     * `priceHint`.
     */
    requiresGrant: 'قفل الكورس ده',
    requiresGrantHint:
      'الكورس هيبقى مقفول على أي حد جديد لحد ما تفتحه له بنفسك. الطلبة المشتركين قبل كده هيكمّلوا عادي، والمحاضرات اللي عليها «معاينة مجانية» هتفضل مفتوحة للكل.',
    priceMonthly: 'اشتراك شهري (جنيه)',
    /**
     * ⚠️ HISTORY ONLY — there is no «٣ شهور» field on the course form any
     * more, and `CourseService` refuses a non-null value for it. The string
     * stays because the label is still needed wherever a PAST quarterly
     * subscription is listed.
     */
    priceQuarterly: 'اشتراك ٣ شهور (جنيه)',
    priceYearly: 'اشتراك سنة كاملة (جنيه)',
    /** Sits under `priceMonthly` on a course that sells by curriculum month:
     *  the one price buys ONE month, whichever the student picks. */
    priceMonthlyPerMonth: 'السعر ده لشهر واحد من اللي تحت.',
    /**
     * «العرض» — a sale on the course, to everyone. See
     * `Course.saleMonthlyPriceCents`. The block says whether it is live NOW,
     * because a sale with a past end date is still sitting in the fields.
     */
    saleTitle: 'العرض / الخصم',
    saleNote: 'سعر أقل لكل الطلبة لوقت محدد أو مفتوح. الطالب بيشوف السعر الأصلي متشطّب وسعر العرض جنبه.',
    priceSaleMonthly: 'سعر الشهر في العرض (جنيه)',
    priceSaleYearly: 'سعر السنة في العرض (جنيه)',
    saleNone: 'من غير عرض',
    saleEndsAt: 'العرض لحد',
    saleEndsAtHint: 'سيبه فاضي والعرض يفضل مفتوح لحد ما تمسح سعره.',
    saleNotBelow: 'سعر العرض لازم يبقى أقل من السعر الأصلي — ماتحفظش.',
    saleLiveOpen: 'العرض شغال دلوقتي، ومفتوح.',
    /** `{date}` — when the live sale ends. */
    saleLiveUntil: 'العرض شغال دلوقتي لحد {date}.',
    /** `{date}` — the end date already passed: the fields still hold the
     *  prices, and he should know nobody is being charged them. */
    saleEnded: 'العرض خلص {date} — الطلبة بيدفعوا السعر الأصلي. غيّر التاريخ أو امسحه عشان يرجع.',
    saleClear: 'شيل العرض',
    priceNotForSale: 'مش للبيع',
    /** A price field holding something that is not a number. It used to save
     *  as «مش للبيع» and take the plan off sale under a «اتحفظ». */
    priceInvalid: 'السعر لازم يبقى رقم بس — ماتحفظش.',
    /** Under «قفل الكورس ده» while any price is set: the box is checked and
     *  cannot be unchecked, because a priced course is closed by definition. */
    requiresGrantByPrice: 'مقفول تلقائي عشان فيه سعر — امسح الأسعار الأول لو عايزه مجاني.',
    priceHint:
      'سيبهم فاضيين لو الكورس مجاني. أول ما تحط سعر لأي باقة — شهر أو سنة أو ترم — الكورس بيتقفل أوتوماتيك على أي حد جديد لحد ما يدفع ويتعمله موافقة.',
    /** الكتاب الورقي — entirely independent of the subscription prices
     *  above; a free course can sell a book, and a priced one can sell none. */
    bookTitle: 'اسم الكتاب',
    bookPrice: 'سعر الكتاب (جنيه)',
    bookNone: 'من غير كتاب',
    /** The chip in the book block's heading. It reads the PAIR, not one
     *  field: a title with no price sells nothing (`formDataOf` drops both),
     *  so «مفيش كتاب» beside a filled-in title is the warning. */
    bookOn: 'الكتاب متاح للطلب',
    bookOff: 'مفيش كتاب',
    bookHint:
      'سيبهم فاضيين لو الكورس ده مالوش كتاب ورقي. أول ما تحط اسم وسعر، هيظهر «اطلب الكتاب» في صفحة الكورس.',
    /**
     * The card's badge. NOT an access control, and the hint says so out loud —
     * the switch above it IS one, they sit in the same form, and an instructor
     * who confuses the two would think «اختياري» had closed a course.
     */
    emphasis: 'شارة الكورس',
    emphasisHint:
      'بتظهر على كارت الكورس للطالب. دي بتقوله الكورس ده مهم قد إيه بالنسباله — مابتقفلش ولا بتفتح حاجة، الكورس يفضل مفتوح زي ما هو.',
    emphasisNone: 'من غير شارة',
    emphasisNote: 'سطر تحت الشارة',
    emphasisNotePlaceholder: 'أساسي لأولى بكالوريا · اختياري لتانية',
    emphasisNoteHint: 'اختياري. اكتب فيه الشارة دي بتخص مين — بيظهر تحتها على الكارت.',
    /**
     * Independent of the emphasis badge above — this shows on the public
     * course page (and the enrolled-course card) whenever the course has
     * ZERO real lectures published yet, badge or no badge. Left blank, the
     * page falls back to the platform's own stock sentence — see the
     * field's own note on `Course.comingSoonNote` in schema.prisma.
     */
    comingSoonNote: 'رسالة «لسه هننزل قريبًا»',
    comingSoonNotePlaceholder: 'المحاضرات بتتصور دلوقتي، هتتنزل الأسبوع الجاي',
    comingSoonNoteHint:
      'بتظهر بدل الدروس لو الكورس لسه مفيهوش محاضرة حقيقية منشورة، وميمنعش الاشتراك خالص. سيبها فاضية عشان تستخدم الجملة الافتراضية.',
    /**
     * «ميعاد المحاضرة» — a plain text input on purpose, NOT a day picker and
     * not a clock. The hint has to say two things or the field gets used
     * wrong: WHERE it lands (the student's own dashboard band, not a hidden
     * settings page) and that it is a sentence he writes, so «السبت والتلات ٨
     * م» and «الأسبوع ده استثناءً الأحد» are both allowed. The placeholder is
     * his own wording from the ask — a real example beats «مثال: …».
     */
    scheduleNote: 'ميعاد المحاضرة',
    schedulePlaceholder: 'السبت الساعة ٨ مساءً',
    scheduleHint:
      'بتظهر للطالب في أول صفحته، فوق خالص جنب اسمه، عشان يعرف محاضرته إمتى من غير ما يسأل. اكتبها زي ما بتقولها — «السبت الساعة ٨ مساءً» أو «السبت والتلات ٨ م». سيبها فاضية لو الكورس ده لسه مالوش ميعاد معلن.',
    /**
     * «جروب الدفعة» — the per-course WhatsApp group, NOT the one official
     * group in `/admin/settings`. The hint says so out loud, because the two
     * fields look identical and putting the big group's link here would send
     * every course's students to the same place.
     */
    whatsappGroup: 'جروب الواتساب بتاع الكورس',
    whatsappGroupPlaceholder: 'https://chat.whatsapp.com/…',
    whatsappGroupHint:
      'ده جروب الدفعة بتاعة الكورس ده لوحده — غير الجروب الرسمي الكبير اللي في الإعدادات. الطالب المشترك بس هو اللي بيشوفه، وبيلاقيه وهو بيتفرج على المحاضرة. سيبه فاضي لو الكورس ده مالوش جروب.',
  },
  /**
   * الترم الأول / الترم الثاني — a division of the course's own content, not
   * a pricing concept bolted on top of it. See `CourseTerm`'s model doc.
   */
  term: {
    title: 'الترمين',
    lead: 'كل قسم في الكورس بيتحط في ترم. السعر بتاع كل ترم في «الاشتراك والتسعير».',
    empty: 'الكورس ده لسه من غير ترمات.',
    titleLabel: 'اسم الترم',
    priceLabel: 'سعر الترم',
    /** `{term}` — the label of each term's price field in the pricing block,
     *  e.g. «سعر الترم الأول (جنيه)». */
    priceOf: 'سعر {term} (جنيه)',
    /** `{term}` — the term's sale price, beside its price. See `saleTitle`. */
    saleOf: 'سعر {term} في العرض (جنيه)',
    open: 'مفتوح للبيع',
    /** Open, but with no price: the storefront lists only priced terms, so
     *  «مفتوح» alone read as «بيتباع» and it was not. */
    openNoPrice: 'مفتوح — بس من غير سعر',
    closed: 'مقفول',
    toggleLabel: 'فتح/قفل الترم',
    addTerm: 'ترم جديد',
    /** The two school terms are one press each, named for him. */
    firstTitle: 'الترم الأول',
    secondTitle: 'الترم التاني',
    /** `{term}` — «ضيف «الترم التاني»». */
    addNamed: 'ضيف «{term}»',
    addAnother: '+ ترم تالت باسم تاني',
    /**
     * The close confirmation. Closing revokes every live grant behind the term
     * and reopening does NOT restore them — it used to be one click on a
     * switch, with the count arriving afterwards in a toast.
     */
    closeTitle: 'نقفل «{term}»؟',
    closeBody: 'قفل الترم بيوقف بيعه، وبيسحب الوصول من كل اللي اشتروه — ولو فتحته تاني الوصول ده مش بيرجع لوحده.',
    /** `{n}` — live term grants, i.e. exactly what the close will revoke. */
    closeHolders: '{n} طالب هيتسحب منهم الترم ده دلوقتي.',
    closeHoldersNone: 'محدش مشترك في الترم ده لسه.',
    closeHoldersUnknown: 'اللي اشتروا الترم ده هيتسحب منهم.',
    closeConfirm: 'اقفل الترم',
    /** `{n}` — how many students just lost live access. Shown the instant a
     *  term closes, so the admin sees the cascade actually happened rather
     *  than trusting a switch that flipped silently. */
    closedRevoked: 'اتقفل الترم، وسحبنا الوصول من {n} طالب كان مشترك فيه.',
    closedNoOne: 'اتقفل الترم — محدش كان مشترك فيه لسه.',
    /** «كارت الترم» — what the student sees on the subscribe page. */
    cardToggle: 'شكل الكارت في صفحة الاشتراك',
    cover: 'صورة الترم',
    coverHint: 'بتظهر فوق كارت الترم في صفحة الاشتراك. أحسن مقاس ١٢٠٠ × ٦٠٠. لو مفيش صورة، الكارت بيظهر من غيرها.',
    subtitleLabel: 'السطر اللي تحت اسم الترم',
    subtitlePlaceholder: 'مثلًا: الوحدات ١ – ٤ + مراجعة الترم الأول',
    /** «يظهر للمشتركين» — off = the term still sells on the public page, but
     *  a student already in the course doesn't get it offered from inside. */
    offerToEnrolledLabel: 'يظهر للمشتركين من جوه',
    offerToEnrolledHint:
      'لو مقفول: الترم بيتباع عادي من صفحة الكورس برّه، بس الطالب المشترك مش هيشوف شهوره في «شهور جديدة اتفتحت» ولا جوه الكورس لحد ما تفتحه.',
    offerShown: 'شهور الترم بقت بتظهر للمشتركين.',
    offerHidden: 'شهور الترم اتخفت من المشتركين — لسه بتتباع من برّه.',
    reopened: 'اتفتح الترم تاني للاشتراك.',
    actionFailed: 'حصل خطأ، حاول تاني',
    /** The section editor's own "which term" dropdown. */
    assignLabel: 'الترم',
    unassigned: 'بدون ترم',
  },
  /**
   * «شهور المنهج» — the panel that turns a course's monthly plan from thirty
   * days into a slice of the syllabus.
   *
   * Sibling of `term` above and deliberately NOT folded into it: a term groups
   * sections and a month groups lectures, closing a term revokes access and
   * closing a month only takes it off sale. Two panels, because they are two
   * different promises to the student.
   */
  month: {
    title: 'شهور المنهج',
    lead: 'الطالب بيشترك في شهر من المنهج، مش ٣٠ يوم. افتح الشهر اللي عايز تبيعه — المقفول محدش بيشوفه.',
    empty: 'الكورس ده بيتباع بالاشتراك الشهري العادي — ٣٠ يوم بتفتح الكورس كله.',
    add: '+ شهر جديد',
    titleLabel: 'اسم الشهر',
    termLabel: 'تبع أنهي ترم',
    termNone: 'مش تبع ترم',
    ownPriceLabel: 'سعر الشهر ده (جنيه)',
    ownPriceNone: 'زي سعر الشهر في الكورس',
    /** «صورة الشهر» — a month with one gets its own card on the course page
     *  («مراجعة الترم الأول») with a direct subscribe button. */
    coverLabel: 'صورة الشهر',
    coverHint: 'اختياري. الشهر اللي ليه صورة بيظهر في صفحة الكورس ككارت لوحده بزرار اشتراك مباشر. أحسن مقاس ١٢٠٠ × ٦٠٠.',
    ownPriceBadge: '{price} جنيه',
    open: 'مفتوح للاشتراك',
    closed: 'مقفول',
    toggleLabel: 'فتح/قفل الاشتراك في الشهر',
    /** `{month}` — the tile's own name, so ten identical «اتحفظ» toasts in a
     *  row still say which switch moved. Closing says what it does NOT do,
     *  because the term switch next door revokes and this one never has. */
    openedToast: '«{month}» اتفتح للاشتراك.',
    closedToast: '«{month}» اتقفل للاشتراك — اللي معاهم يفضلوا شايفينه.',
    /** `{month}` — «الشهر العاشر». The one press that fills the school
     *  year in, closed. */
    fillCta: 'كمّل الشهور لحد {month}',
    /** The months block's head chip — how many are on sale, at a glance. */
    openCount: 'مفتوح {open} من {total}',
    fillDone: 'تمام — الشهور الناقصة اتعملت، ومقفولة لحد ما تفتحها.',
    /** Rename, delete and «شهر جديد» live behind this — rare acts, and ten
     *  delete buttons on ten tiles was the wall he called «مليانة بوكس». */
    edit: 'تعديل الأسماء والحذف',
    editDone: 'خلصت',
    /**
     * ⚠️ The sentence that keeps the whole feature honest, and the one place
     * this panel refuses to do what it is asked.
     *
     * `{n}` — published lectures carrying no month. Opening a month for sale
     * while any exist means the FIRST person to buy the cheapest month gets
     * the entire untagged back-catalogue, and every screen looks correct while
     * it happens. So the switch refuses, names the number, and the admin has a
     * link to the lectures in question.
     */
    /** `{n}` — كل درس منشور من غير شهر، **والكويزات جوّاهم**: السيرفر بيعدّهم
     *  في `countUntagged`، والشاشة بقت تعدّهم زيه. عشان كده «درس» مش
     *  «محاضرة» — الرقم كان بيقول محاضرات وبيشمل كويزات. */
    blockedByUntagged: 'فيه {n} درس منشور من غير شهر. لازم يتحطوا في شهورهم الأول، وإلا اللي هيشترك شهر واحد هيشوفهم كلهم.',
    untaggedLink: 'ورّيني الدروس دي',
    /** `{n}` — live, unrevoked subscriptions to THIS month. Not «كام واحد
     *  دفع»: a refunded or cancelled subscription is money that happened and
     *  access that did not, and this counts who is reading. */
    subscribers: '{n} مشترك',
    subscribersNone: 'لسه محدش مشترك',
    lessons: '{n} محاضرة',
    lessonsNone: 'لسه من غير محاضرات',
    /** `{n}` — lectures in the month still in draft; the count before it is
     *  the published ones, which is what the student sees. */
    lessonsDrafts: '{n} مسودة',
    /** The refusal when the month still has money pointing at it — a
     *  `payment_submission_months` row. Permanent, so it must not read as
     *  "try again later". */
    deleteBlockedPaid:
      'فيه اشتراكات اتدفعت على الشهر ده، فمينفعش يتمسح — اقفله للاشتراك بدل كده والمشتركين الحاليين يفضلوا شايفينه.',
    delete: 'حذف الشهر',
    deleteConfirm: 'هيتشال الشهر من كل المحاضرات اللي فيه. الإجراء ده مش هيترجع.',
    /** The lesson form's own control — the answer to «دي تابعة اشتراك أنهي
     *  شهر؟», asked at the moment the lecture is written. */
    assignLabel: 'الشهر',
    assignNone: 'من غير شهر',
    /** `{n}` — live subscribers to the month just picked, rendered next to the
     *  select. The instructor asked for this by name: «تقولي دي المشتركين
     *  مين؟ المشتركين شهري كام؟» */
    assignSubscribers: '{n} مشترك هيشوفوا المحاضرة دي',
    assignSubscribersNone: 'لسه محدش مشترك في الشهر ده',
    /** «اداها كمان لشهر ٢ و٣» — the extra months, a separate control from the
     *  primary one because they answer a different question. */
    extraLabel: 'كمان لشهور',
    extraHint: 'المحاضرة هتبان كمان لمشتركين الشهور دي، من غير ما تتنقل من شهرها.',
    /** The link «كمان لشهور» folds behind — nine checkboxes under every
     *  lecture is a lot of page for a choice most lectures never make. */
    extraShow: '+ تفتح كمان في شهور تانية؟',
    /** The warning next to a published lecture with no month on a course that
     *  DOES sell by month — the single lecture version of `blockedByUntagged`. */
    untaggedWarning: 'من غير شهر — مشتركين الشهر مش هيشوفوها.',
    /**
     * `{month}` — which month opens this lecture, ON THE OUTLINE ROW.
     *
     * «دي تبقى في الدرس نفسه، يبقى في مكان يبقى المحاضرة دي مفتوحة في الشهر
     * الفلاني». The panel already knows; the row is where he reads it, because
     * scanning forty lectures for «دي في شهر كام؟» is the actual question and
     * opening forty panels is not an answer to it.
     */
    rowMonth: 'مفتوحة في {month}',
    /** `{n}` — how many EXTRA months also open it, on top of the one named.
     *  Appended rather than listed: the row has one line, and «+٢» is enough
     *  to tell him to open the lecture and look. */
    rowMonthExtra: '+{n}',
    /** The panel's own generic failure, the twin of `term.actionFailed`.
     *  `common.saveFailed` («التغييرات اترجعت زي ما كانت») is the wrong
     *  sentence here: a refused open or a refused delete rolled nothing back,
     *  it simply did not happen. */
    actionFailed: 'مااتنفّذش، حاول تاني',

    // ── تظبيط كورس شغّال ─────────────────────────────────────────────────
    /**
     * Every course on the platform predates curriculum months, so turning one
     * over is two presses and they must be done in this order: tag the
     * lectures, then open the month for the people already paying.
     *
     * Both say plainly that nothing is taken from anybody, because «تحويل» is
     * what an instructor will assume and it would be the opposite of the truth.
     */
    /**
     * The one press for a course that has NO months at all — which is every
     * course on the platform on the day this ships.
     *
     * It makes «الشهر الأول» and puts every lecture in it, because that is the only
     * shape the first month can have on a course that has been running: all
     * the content that exists is content the current cohort already paid to
     * see, and a second month does not exist yet. «كل ده شهر أول.»
     *
     * The subscriber step stays separate and counted — this one touches no
     * access at all, so it needs no number in front of it.
     */
    /** The name the first month is given, not asked for — the instructor
     *  renames it in place a second later if he wants «الشهر الأول — أكتوبر».
     *  Asking first would put a form between him and the one press. Same
     *  string `defaultMonthTitle(1)` makes (`@ayman/contracts/month-title`). */
    firstMonthTitle: 'الشهر الأول',
    /** The 409 when «كمّل الشهور» is pressed on a course with no months at
     *  all — filling the year in must never be what turns a course over. */
    fillNeedsFirst: 'الكورس ده لسه مش بيتباع بالشهور — ابدأ بالشهر الأول.',
    startCta: 'خلّي الكورس بالشهور',
    /** `{n}` — lessons adopted into «الشهر الأول». The other nine months are made
     *  in the same press, closed, and the sentence says so. */
    startDone: 'تمام — ١٠ شهور اتعملوا مقفولين، و{n} محاضرة اتحطت في «الشهر الأول». افتح «الشهر الأول» عشان الاشتراك الشهري يتباع.',
    /** The fill after it failed: month 1 exists, the other nine do not yet. */
    startDoneFirstOnly: 'اتعمل «الشهر الأول» و{n} محاضرة اتحطت فيه، بس باقي الشهور ما اتعملتش — دوس «كمّل الشهور» تحت.',
    startConfirm: 'هنعمل ١٠ شهور مقفولين ونحط كل محاضرات الكورس في «الشهر الأول». الاشتراك الشهري بعدها بيفتح شهر مش ٣٠ يوم، ومش هيتباع لحد ما تفتح شهر. تمام؟',
    /** Every month closed on a course with a monthly price. */
    noneOpenWarning: 'مفيش ولا شهر مفتوح — يعني الاشتراك الشهري مش متاح للطلبة دلوقتي. افتح الشهر اللي عايز تبيعه.',
    setupNote: 'مفيش حاجة بتتسحب من حد — ده بيزوّد بس.',
    /** The untagged notice's own fix: the select's label and the button. No
     *  number on the button — adopting takes drafts too, and the count above it
     *  is published lessons only. */
    adoptInto: 'حطهم في',
    adoptCtaShort: 'حط كل الدروس اللي من غير شهر',
    /** The fold at the bottom of the panel — the one-time tool for moving an
     *  EXISTING course's subscribers onto months. Needed once per course. */
    toolsTitle: 'أدوات لكورس كان شغّال قبل الشهور',
    toolsLead:
      'لو الكورس ده كان بيتباع بالاشتراك القديم قبل ما يبقى بالشهور، الأداة دي بتدّي الناس اللي مشتركة فيه دلوقتي الشهر اللي تختاره — عشان محدش يحس إن حاجة اتغيّرت. مش محتاجها غير مرة واحدة.',
    adoptDone: 'تمام — {n} محاضرة بقت في الشهر ده.',
    adoptNone: 'كل المحاضرات متحطّة في شهورها خلاص.',
    /**
     * Says out loud that a quiz is a lesson here, because the instructor does
     * not think of it as one — and a quiz left with no month is a lecture the
     * student can watch and then cannot sit.
     */
    adoptNote: 'الكويزات والمسودّات بتتحط معاها، عشان الكويز اللي من غير شهر بيتقفل هو كمان.',
    subscribersCheck: 'شوف هيأثر على كام طالب',
    /** `{n}` — students with a live paid subscription to this course. */
    subscribersFound: '{n} طالب مشتركين على الكورس ده دلوقتي.',
    subscribersNoneFound: 'محدش مشترك على الكورس ده دلوقتي.',
    subscribersOpen: 'افتح لهم الشهر ده',
    /** `{n}` — grants actually written, below the student count whenever
     *  somebody already held this month. */
    subscribersDone: 'تمام — الشهر اتفتح لـ{n} طالب.',
    subscribersAlreadyDone: 'كلهم الشهر ده معاهم خلاص.',
    /** ⚠️ Names who is NOT in it, because «كل المشتركين» is what the sentence
     *  above reads as. A term buyer's access is its own slice with its own
     *  cutoff and nothing here changes it. */
    subscribersScope: 'ده بيشمل اللي مشتركين بالشهر أو الـ٣ شهور أو السنة. مشتركين الترم مالهمش علاقة.',

    /**
     * ⚠️ Required, on a course that sells by month, at the moment the lecture
     * is created — «لما اجي اعمل محاضرة كمان يبقى فيها ريكويرد».
     *
     * Not politeness. A lecture born with no month is invisible to every
     * monthly subscriber AND blocks every month on the course from being
     * opened for sale (`blockedByUntagged`), and both of those are discovered
     * later, by somebody else. The refusal at the point of creation is the
     * only one that costs nothing to obey.
     */
    /** Beside a disabled «محاضرة جديدة» when the month list could not be read
     *  — creating then would put the lecture in no month, silently. */
    unknownRefresh: 'مقدرناش نقرا شهور الكورس — اعمل ريفرش للصفحة قبل ما تضيف محاضرة.',
    assignRequired: 'اختار الشهر الأول — من غيره المحاضرة مش هتوصل لمشتركين الشهر.',
  },
  section: {
    new: 'قسم جديد',
    title: 'اسم القسم',
    summary: 'نبذة',
    /** «صورة الوحدة» — the picture on the unit's card in the student's outline.
     *  Optional: a unit without one gets a generated tile in the subject's hue. */
    cover: 'صورة الوحدة',
    coverHint: 'بتظهر للطالب على كارت الوحدة في محتوى الكورس وصفحة الكورس. لو مفيش صورة، بنرسم كارت بلون المادة.',
    empty: 'مفيش أقسام لسه',
    edit: 'تعديل',
    delete: 'حذف القسم',
    deleteConfirm: 'هيتمسح القسم وكل المحاضرات اللي جواه. الإجراء ده مش هيترجع.',
    // The refusal is PERMANENT — attempt history can never be deleted — so
    // this must not read like "try again later". It names the real reason
    // and points at the action that actually achieves what the admin wanted.
    deleteBlockedAttempts:
      'القسم ده فيه محاضرة عليها محاولات امتحان لطلبة، فمينفعش يتمسح خالص — رجّعه مسودة عشان يختفي من الطلبة ودرجاتهم تفضل محفوظة',
    lessonCount: 'محاضرة',
    // The disclosure button in a section header. It is an icon-only control
    // whose chevron is `aria-hidden`, so without a label it announces nothing —
    // and it is the only thing in that row that opens the section, now that the
    // header is no longer a `<summary>`.
    expand: 'فتح القسم',
    collapse: 'اطوِ القسم',
    /**
     * The header's own «+», beside the section's name — visible whether the
     * section is open or not. «كلمة محاضرة جديدة أصلًا مش ظاهرة، مقفول عليا»:
     * the only way in was a form at the bottom of a body that starts closed.
     *
     * ⚠️ Not «محاضرة جديدة». That is the create button's name inside the same
     * `.unit`, and the e2e presses it by role and name, scoped to the section —
     * a second button answering to it would fail strict mode.
     */
    addLesson: 'ضيف محاضرة',
    /** Inside the «امتحانات الشهر» shelf, where the lecture form used to be. */
    shelfNote: 'هنا امتحانات نص وآخر الشهر — بتتعمل وتتعدّل من صفحة «امتحانات الشهر».',
  },
  lesson: {
    new: 'محاضرة جديدة',
    /** The create landed and the month write after it did not. The lecture
     *  is on the page — this must not read as «nothing happened», or the
     *  next press makes a duplicate. */
    createdWithoutMonth: 'المحاضرة اتعملت، بس الشهر بتاعها ماتحطّش — افتحها واختار الشهر.',

    /* ── ينزل الساعة ٨ ─────────────────────────────────────────────────────
     *
     * محاضرة تنشر نفسها. المدرّس بيحدد اليوم والساعة، والمحاضرة بتفضل مسودة
     * لحد ما الميعاد يجي فتتنشر لوحدها.
     *
     * الوقت بتوقيتك إنت — الـ input بياخد ساعة الجهاز، والمتصفح بيحوّلها
     * للحظة الحقيقية قبل ما تتبعت. فـ«٨ مساءً» بتفضل ٨ مساءً حتى بعد ما
     * التوقيت الصيفي يتغيّر في أكتوبر.
     */
    publishAt: 'ينشر تلقائيًا في',
    publishAtClear: 'إلغاء الموعد',
    publishAtEmpty: 'سيبها فاضية والمحاضرة تفضل مسودة لحد ما تنشرها بإيدك.',
    publishAtHint: 'المحاضرة هتفضل مسودة لحد الميعاد ده، وبعدين تتنشر لوحدها. الوقت بتوقيتك.',
    /** الجملة اللي بتوفر سهرة: جدولة على محاضرة منشورة أصلاً مش هتعمل حاجة. */
    publishAtAlreadyLive: 'المحاضرة منشورة خلاص — الموعد ده مش هيعمل حاجة. لو عايز تجدولها، اعملها مسودة الأول.',

    /* ── فاضل كام ─────────────────────────────────────────────────────────
     *
     * التاريخ لوحده حقيقة لازم تحسبها بنفسك، في اللحظة اللي مش فاضي تحسب
     * فيها: بالليل وإنت بتتأكد إن المحاضرة هتنزل. «فاضل ٤ ساعات» هي نفس
     * الحقيقة بس متحسوبة.
     *
     * أكبر وحدة صح + اللي تحتها، مش تلاتة: «يوم و٤ ساعات» بتتقري بنظرة،
     * و«يوم و٤ ساعات و١٢ دقيقة» بتتقري مرتين.
     */
    publishAtInDays: 'فاضل {days} يوم و{hours} ساعة',
    publishAtInHours: 'فاضل {hours} ساعة و{minutes} دقيقة',
    publishAtInMinutes: 'فاضل {minutes} دقيقة',
    /** الميعاد عدّى بثواني. الـsweeper بيلف كل دقيقة، فده وضع طبيعي مش عُطل. */
    publishAtDueNow: 'الميعاد جه — بتتنشر خلال دقيقة',
    /** عدّى بأكتر من كده وهي لسه مسودة. القراءة الأمينة إن الجدولة ما اشتغلتش،
     *  ومدرّس بيبص على محاضرة المفروض نزلت محتاج يتقاله مش يتطمّن. */
    publishAtOverdue: 'الميعاد عدّى والمحاضرة لسه مسودة — انشرها بإيدك',

    /* ── وصف المحاضرة ─────────────────────────────────────────────────── */
    description: 'وصف المحاضرة (بعد المشاهدة)',
    descriptionHint:
      'ملخص قصير الطالب بيشوفه مقفول، وبيفتحه بنفسه بعد ما يخلّص الدرس. كلام عادي من غير تنسيق.',

    /* ── الرفع المباشر ──────────────────────────────────────────────────
     *
     * The default way a lecture gets on the platform now. The YouTube field
     * below it is still there — the courses already published use it — but a
     * new lecture is a file, and the wording says so without making the
     * older path look broken.
     */
    videoSourceUpload: 'ارفع الفيديو',
    videoSourceYouTube: 'رابط يوتيوب',
    videoUploadPick: 'اختار ملف الفيديو أو اسحبه هنا',
    /** Shown in the box while a file is dragged over it. */
    videoUploadDrop: 'سيبه هنا وهيبدأ يترفع',
    /**
     * «اختار فيديو متروفع قبل كده» — same lecture in a second course (عربي
     * ولغات). The file is already in the bucket, so the lesson points at it:
     * no second upload, no second bill.
     */
    videoReuseOpen: 'أو اختار فيديو متروفع قبل كده',
    videoReuseTitle: 'فيديو متروفع قبل كده',
    videoReuseHint: 'نفس الملف بيتعرض في المحاضرة دي من غير ما يترفع تاني ولا ياخد مساحة زيادة.',
    videoReuseSearch: 'دوّر باسم المحاضرة أو الكورس أو الملف',
    videoReuseEmpty: 'مفيش فيديوهات جاهزة لسه',
    videoReuseNoMatch: 'مفيش فيديو بالاسم ده',
    videoReuseLoadFailed: 'مقدرناش نجيب الفيديوهات — جرّب تاني',
    videoReuseKept: 'محفوظ',
    videoReuseHere: 'على المحاضرة دي',
    videoReuseAlsoOn: 'وعلى {n} محاضرة كمان',
    videoReuseReplaceNote: 'الفيديو اللي على المحاضرة دلوقتي هيتحفظ في «الفيديوهات»، مش هيتمسح.',
    videoReuseConfirm: 'حطه في المحاضرة دي',
    videoReuseDone: 'الفيديو اتحط في المحاضرة',
    /**
     * Names the two things an instructor actually wants to know before
     * committing an hour of uplink: what it will take, and that it does not
     * have to be perfect.
     *
     * The second sentence is the one place codecs are named (2026-10-04): a
     * file that meets it is published in seconds with no encode at all —
     * `canPassThrough` in the API, whose limits these words must match
     * (H.264, ≤1080p, `PASSTHROUGH_MAX_KBPS` ≈ 2 GB an hour). Anything else
     * still works; it just waits for the server.
     */
    videoUploadHint:
      'أي فيديو من الكاميرا أو الموبايل بيشتغل. ولو عايزه يتنشر في ثواني من غير تجهيز: صدّره MP4 بـ H.264 (مش H.265/HEVC)، 1080 أو أقل، وأقل من ٢ جيجا للساعة.',
    videoUploadTooBig: 'الملف أكبر من ٨ جيجا — لازم يتقسّم أو يتضغط الأول',
    videoUploadWrongType: 'ده مش ملف فيديو',
    videoUploading: 'بيترفع…',
    /** After the last part lands and before the encoder is done with it. */
    videoUploadProcessing: 'بيتجهّز على السيرفر… المحاضرة الطويلة ممكن تاخد ساعة أو أكتر، وتقدر تقفل الصفحة',
    videoUploadDone: 'خلصت، والمحاضرة شغالة عند الطلبة',
    videoUploadFailed: 'الرفع وقع',
    videoUploadRetry: 'حاول تاني',
    videoUploadCancel: 'إلغاء',
    /**
     * ⚠️ Says what cancelling COSTS, because it is not obvious: the previous
     * video comes back, so cancelling is safe — and an instructor who thinks
     * it is not will sit through an upload they no longer want.
     */
    videoUploadCancelHint: 'لو ألغيت، الفيديو القديم هيرجع زي ما كان',
    videoUploadKeepOpen: 'تقدر تتنقل في لوحة التحكم والرفع شغال — بس متقفلش التاب.',
    /** «٣٫٢ ميجا/ث · فاضل ٤ دقايق · ١٢٠ من ٤٠٠ ميجا» — what YouTube Studio shows. */
    videoUploadSpeed: '{speed}/ث',
    videoUploadEta: 'فاضل {time}',
    videoUploadOf: '{sent} من {total}',
    videoUploadEtaSeconds: '{n} ثانية',
    videoUploadEtaMinutes: '{n} دقيقة',
    videoUploadEtaHours: '{h} ساعة و{m} دقيقة',
    /**
     * «كمّل الرفع». The tab closed, the laptop slept, the line dropped — and
     * the parts already in the bucket are still there. Picking the SAME file
     * sends only the rest.
     */
    videoUploadResumeTitle: 'الرفع اتقطع عند {percent}٪',
    videoUploadInterrupted: 'الرفع ده اتقطع قبل ما يخلص',
    videoUploadResumeHint: 'اختار نفس الملف تاني وهنكمّل من اللي وقف عنده، مش من الأول.',
    videoUploadResumePick: 'اختار نفس الملف وكمّل',
    videoUploadNotSameFile: 'ده مش نفس الملف اللي كان بيترفع — اختار نفس الملف، أو ابدأ رفع جديد.',
    videoUploadStartOver: 'ابدأ رفع جديد',
    // «حسّن الجودات» — بيظهر على منصة أيمن بس.
    ladderTitle: 'الجودات',
    ladderNow: 'الجودات الحالية: {heights}',
    ladderPick: 'الجودات اللي تتعمل:',
    ladderButton: 'حسّن الجودات',
    ladderButtonAll: 'حسّن الجودات (الكل)',
    ladderButtonSome: 'اعمل {heights}',
    ladderHint: 'بتشتغل على السيرفر بأقل أولوية، وبتقف لوحدها لو السيرفر مشغول. المحاضرة بتفضل شغّالة للطلبة طول الوقت.',
    ladderQueued: 'في الطابور ({heights}) — هتبدأ في خلال دقيقة',
    ladderRunning: 'بتتحوّل ({heights})… {percent}%',
    ladderWaiting: 'السيرفر مشغول دلوقتي، فوقّفت لحد ما يهدى وهكمّل لوحدي ({percent}%)',
    ladderDone: 'خلصت. الطالب اللي فتح المحاضرة قبل كده هيشوفها بعد ما يفتحها تاني.',
    ladderFailed: 'وقعت: {error}',
    ladderRetry: 'جرّب تاني',
    ladderAllThere: 'كل الجودات موجودة',
    /** The corner card that follows the upload around the whole dashboard. */
    videoUploadDockTitle: 'رفع الفيديو',
    videoUploadDockProcessing: 'اترفع — بيتجهّز دلوقتي',
    videoUploadDockOpen: 'افتح الكورس',
    /**
     * «امسحه خالص ولا استبدله بس» — asked every time an uploaded video leaves
     * its lesson, by a new upload or by «شيل الفيديو». Keep is the default:
     * a choice nobody made must never be the one that cannot be undone.
     */
    videoReplaceKeepTitle: 'الفيديو اللي عليها دلوقتي:',
    videoKeepOld: 'احتفظ بيه في «الفيديوهات» — أقدر أرجّعه بعدين',
    videoDeleteOld: 'امسحه خالص من السيرفر',
    /**
     * ثابت طول عمر الفيديو ده — اختيار بيتاخد مرة واحدة وقت الرفع، ومش
     * قابل للتغيير بعدين من غير ما يترفع تاني من الأول.
     */
    videoEncryptTitle: 'حماية الفيديو من التنزيل',
    videoEncryptOn: 'شفّره — محدش يقدر ينزّله (الافتراضي)',
    videoEncryptOff: 'من غير تشفير',
    removeUploadedTitle: 'تشيل الفيديو ده من المحاضرة؟',
    removeUploadedBody:
      'المحاضرة هتفضل موجودة من غير فيديو. الفيديو نفسه تحب نعمل فيه إيه؟',
    removeUploadedKeep: 'شيله واحتفظ بيه',
    removeUploadedDelete: 'شيله وامسحه خالص',
    /**
     * «قص الفيديو» — YouTube Studio's trim, for an uploaded lecture. The file
     * is never touched: the player skips what is cut, so every cut undoes.
     */
    trimTitle: 'قص الفيديو',
    trimHint: 'شغّل الفيديو ووقّفه عند المكان اللي عايزه، وبعدين دوس الزرار. الفيديو الأصلي مش بيتمسح منه حاجة — تقدر ترجّعه كامل في أي وقت.',
    trimSetStart: 'البداية من هنا',
    trimSetEnd: 'النهاية هنا',
    trimCutFrom: 'اقطع من هنا',
    trimCutTo: 'لحد هنا',
    trimCutCancel: 'إلغاء القطع',
    trimCutItem: 'مقطوع من {from} لـ {to}',
    trimRemoveCut: 'رجّع الجزء ده',
    trimResult: 'الطالب هيشوف {after} من أصل {before}',
    trimSave: 'احفظ القص',
    trimReset: 'رجّع الفيديو كامل',
    trimSaved: 'القص اتحفظ',
    trimResetDone: 'الفيديو رجع كامل',
    videoUploadSource: 'الملف الأصلي',
    title: 'عنوان المحاضرة',
    kind: 'النوع',
    freePreview: 'معاينة مجانية',
    estimatedSeconds: 'المدة التقديرية بالثواني',
    videoUrl: 'رابط يوتيوب',
    videoUrlHint: 'بناخد كود الفيديو (11 حرف) بس — الباقي بيتشال ومحدش بيفتح الرابط',
    videoUrlInvalid: 'الرابط ده مش رابط يوتيوب صالح',
    /** Only ever a LABEL now — the field it used to name is gone. */
    duration: 'مدة الفيديو',
    /**
     * The manual field, which appears ONLY after both probes came back empty.
     * It is the escape hatch, not the interface: «المدة دي الكود اللي
     * يعرفها، مش أنا».
     */
    durationSeconds: 'مدة الفيديو بالثواني',
    /** Under the link while YouTube is being asked. */
    durationProbing: 'بنجيب المدة من يوتيوب…',
    /** At rest — so nobody goes hunting for a number that arrives on its
     *  own. Short on purpose: it sits in a 10rem column beside the link. */
    durationAuto: 'بتتجاب من يوتيوب',
    /**
     * Both probes came back empty: the server asked YouTube's watch page and
     * the browser asked the player, and neither answered. Private, deleted,
     * region-blocked or un-embeddable videos do this. The manual field below
     * is what unblocks the save.
     */
    durationFailed: 'يوتيوب مارضيش يقول مدة الفيديو ده — اكتبها بالثواني.',
    durationRetry: 'نجرّب تاني',
    /** The API's own refusal, when a save arrives with no duration and the
     *  server's probe could not find one either. */
    /**
     * ⚠️ It does NOT say «اتأكد إن الفيديو متاح للعامة» any more.
     *
     * That sentence blamed the video, and the commonest cause is the opposite:
     * YouTube served our SERVER a bot challenge instead of the page. Sending an
     * instructor to check a video that was never the problem is the same false
     * accusation the embed check had to be fixed for.
     */
    durationUnavailable:
      'يوتيوب مارضيش يقول مدة الفيديو للسيرفر دلوقتي — ده بيحصل أحياناً ومالوش علاقة بالفيديو. المدة تتكتب بالثواني، أو نجرّب تاني بعد شوية.',
    /**
     * The embed check, which the duration alone could never answer.
     *
     * A video whose «السماح بالتضمين» is off still has a watch page, so the
     * duration probe succeeds and the lecture saves looking perfect — and then
     * every student who taps it gets «الفيديو مش متاح دلوقتي». These are the
     * instructor's copy of that message, said BEFORE it reaches a student, and
     * `embedBlocked` names the exact switch to go and flip.
     */
    embedChecking: 'بنتأكد إن الفيديو هيشتغل جوه المنصة…',
    embedOk: 'الفيديو هيشتغل جوه المنصة',
    embedBlocked:
      'الفيديو ده متقفول عليه التضمين، يعني هيشتغل على يوتيوب بس ومش هيشتغل جوه المنصة. افتحه في YouTube Studio ← تفاصيل ← اختيارات أخرى، وفعّل «السماح بالتضمين».',
    embedUnavailable:
      'يوتيوب بيقول إن الفيديو ده مش متاح — يا إما private، يا إما اتمسح، يا إما عليه قيد سن أو بلد. الطلبة مش هيعرفوا يشوفوه.',
    embedUnknown: 'مقدرناش نتأكد إن الفيديو هيشتغل — راجعه بنفسك قبل ما تنشر.',
    /**
     * Watching the lecture from the admin, which was impossible: the only
     * player is the student route, and that one is gated on an active enrolment
     * with no role bypass — so an instructor checking their own video got a 404.
     */
    preview: 'معاينة المحاضرة',
    previewPlay: 'تشغيل الفيديو',
    previewClose: 'قفل المعاينة',
    previewOnYouTube: 'افتحه على يوتيوب',
    previewFailed: 'الفيديو واقف ومش بيشتغل — جرّب تاني.',
    previewRetry: 'جرّب تاني',
    /** Wipes the `lesson_videos` row. The action existed with NO caller at all,
     *  so a wrong link could be replaced but never removed. */
    removeVideoDone: 'الفيديو اتشال',
    body: 'محتوى الدرس',
    empty: 'مفيش محاضرات في القسم ده',
    edit: 'تعديل',
    delete: 'حذف',
    deleteConfirm: 'هتتمسح المحاضرة وكل اللي جواها — الفيديو والمواد. الإجراء ده مش هيترجع.',
    deleteBlockedAttempts:
      'المحاضرة دي عليها محاولات امتحان لطلبة، فمينفعش تتمسح خالص — رجّعها مسودة عشان تختفي من الطلبة ودرجاتهم تفضل محفوظة',
    /** Rendered as `{deleteWithProgress} ٧` — only when the count is not zero. */
    deleteWithProgress: 'تقدّم الطلبة دول في المحاضرة هيتمسح معاها:',
    removeVideo: 'شيل الفيديو',
    removeVideoConfirm: 'هيتشال الفيديو من المحاضرة. المحاضرة نفسها هتفضل موجودة.',
    settings: 'إعدادات المحاضرة',
    completionMode: 'قاعدة الإتمام',
    completionNone: 'من غير قاعدة',
    completionManual: 'الطالب بيعلّمها خلصت',
    completionOnView: 'بعد مشاهدة مدة معيّنة',
    completionOnGrade: 'بعد ما ياخد درجة',
    completionOnPass: 'بعد ما ينجح',
    minViewSeconds: 'أقل مدة مشاهدة بالثواني',
    passGrade: 'درجة النجاح ٪',
    poster: 'صورة المحاضرة',
    posterHint: 'بتظهر قبل ما الفيديو يشتغل. لو سيبتها فاضية هتظهر صورة يوتيوب.',
    /** The same picker on an UPLOADED lecture — empty means the encoder's own frame. */
    posterUploadHint: 'بتظهر للطالب قبل ما يدوس تشغيل. لو سيبتها فاضية هتظهر لقطة من الفيديو نفسه.',
    posterSaved: 'اتحفظت صورة المحاضرة',
    // The quiz link is no longer gated on `kind === 'quiz'`, so it has to say
    // which of the two situations it is: open the quiz, or start one.
    addQuiz: 'إضافة اختبار للمحاضرة',
  },
  /**
   * الواجب — both halves: the block inside the lesson panel where the exercise
   * is written, and the queue at `/admin/homework` where the answers arrive.
   *
   * One copy block for two screens on purpose. They are the same object seen
   * twice, and the words for «مقبول» / «محتاج شغل تاني» have to be identical in
   * the panel's summary and on the review card or the two screens read as two
   * features.
   */
  homework: {
    // ── the lesson panel ─────────────────────────────────────────────────
    title: 'واجب المحاضرة',
    hint: 'اكتب المطلوب زي ما بتقوله في الحصة. الطالب هيقراه هنا ويرفع صور الحل بتاعه، وهتلاقيها في «الواجبات».',
    add: 'أضف واجب على المحاضرة دي',
    body: 'المطلوب',
    /** A multi-line example, because the field IS multi-line: the questions
     *  arrive as «١- … ٢- … ٣- …» and a one-line placeholder would suggest
     *  otherwise. Rendered by the student's card with `whitespace-pre-line`. */
    bodyPlaceholder: '١- حل تمرين ٣ صفحة ٤٠\n٢- ارسم المنحنى\n٣- اكتب الخلاصة في سطرين',
    maxImages: 'أقصى عدد صور للحل',
    published: 'اظهر الواجب للطلبة',
    /** Under the switch. It is the difference between a draft and a thing
     *  every enrolled student is looking at, so it says which. */
    publishedHint: 'وهو مقفول محدش بيشوفه — تقدر تكتب وتسيبه لبعدين.',
    remove: 'شيل الواجب',
    removeConfirm: 'أشيل الواجب من المحاضرة دي؟ الحلول اللي اتسلّمت هتفضل موجودة.',
    /** «فيه ٤ مستنيين» — rendered with the number between the two. */
    pendingBefore: 'فيه',
    pendingAfter: 'حل مستني مراجعة',
    openQueue: 'شوف الحلول',

    // ── the queue ────────────────────────────────────────────────────────
    /* ── «أضيف واجب» from the queue ────────────────────────────────────
     * The queue was read-only and the only way to SET a واجب was four clicks
     * deep in the course editor. These are the two questions that screen
     * answered implicitly — which course, which lecture — asked out loud. */
    createTrigger: 'أضف واجب',
    createTitle: 'واجب جديد',
    createCourseLabel: 'الكورس',
    createCoursePlaceholder: 'اختار الكورس',
    createLessonLabel: 'المحاضرة',
    createLessonPlaceholder: 'اختار المحاضرة',
    createLessonsLoading: 'بنجيب المحاضرات…',
    createNoLessons: 'الكورس ده لسه مفيهوش محاضرات',
    createLessonsFailed: 'مقدرناش نجيب محاضرات الكورس ده',
    /** The chosen lecture already carries an exercise — the write is an
     *  upsert, so this is an edit and the field opened filled from it. */
    createAlreadyHas: 'المحاضرة دي عليها واجب بالفعل — اللي مكتوب تحت هو نصّه، وأي تعديل هيستبدله.',
    /** The trap worth naming: a PUBLISHED homework on an UNPUBLISHED lecture
     *  reaches nobody, and nothing else on this screen would say so. */
    createLessonUnpublished: 'المحاضرة دي لسه مش منشورة — الواجب مش هيوصل لحد غير لما تنشرها.',
    createConfirm: 'أضف الواجب',
    createUpdate: 'حدّث الواجب',
    createSaving: 'بنحفظ…',
    createBack: 'إلغاء',
    createPublished: 'الواجب اتنشر للطلبة',
    createSavedDraft: 'الواجب اتحفظ — لسه مقفول عن الطلبة',
    createFailed: 'مقدرناش نحفظ الواجب',
    queueTitle: 'الواجبات',
    queueLead: 'الحلول اللي الطلبة رفعوها. افتح أي واحد، شوف الصور، وابعت رد بضغطة.',
    empty: 'مفيش حلول مستنية دلوقتي.',
    emptyHint: 'أول ما طالب يرفع حل واجب، هتلاقيه هنا.',
    filterPending: 'مستني مراجعة',
    filterAccepted: 'مقبول',
    filterNeedsWork: 'رجع للطالب',
    filterAll: 'الكل',
    student: 'الطالب',
    lesson: 'المحاضرة',
    course: 'الكورس',
    submittedAt: 'اتسلّم',
    /** «المحاولة ٢» — a resubmission after «فكّر أكتر». */
    attempt: 'المحاولة',
    /** «٣ صور» — rendered with the number before it. */
    imageUnit: 'صورة',
    openProfile: 'ملف الطالب',
    openLesson: 'المحاضرة',
    openThread: 'افتح المحادثة',
    /** On the thread button: what it is FOR, since the review form already
     *  sends a written reply. */
    openThreadHint: 'لو عايز تبعتله صوت أو تكمّل كلام',
    prompt: 'المطلوب في الواجب',
    noPrompt: 'الواجب اتشال من المحاضرة، والحل ده فضل.',
    /** On the per-image rotate button — many phone photos land sideways. */
    rotateImage: 'لفّ الصورة',

    // ── the decision ─────────────────────────────────────────────────────
    accept: 'مقبول',
    needsWork: 'يفكّر تاني ويبعته',
    grade: 'الدرجة من ١٠٠',
    gradeOptional: 'اختياري — سيبها فاضية لو مش بتدّي درجة على الواجب ده.',
    message: 'الرد اللي هيوصله',
    /** The canned notes. «اختار من دول» rather than «اقتراحات» — they are a
     *  shortcut he picks from, not advice. */
    suggestions: 'اختار من دول',
    send: 'ابعت الرد',
    sending: 'بنبعت…',
    /** What accepting DOES, said before he does it — the photographs go. */
    acceptWarning: 'أول ما تقبله، صور الحل بتتمسح خالص وبيفضل إنه سلّم والدرجة والرد.',
    failed: 'مقدرناش نبعت الرد. نجرّب تاني.',
    /** The verdict already on a reviewed submission. */
    reviewedAccepted: 'اتقبل',
    reviewedNeedsWork: 'رجع للطالب',
    pending: 'مستني مراجعة',
    /** Where the pictures went. Never «اتمسحت» alone — the point is that the
     *  submission itself is intact. */
    imagesGone: 'الصور اتمسحت بعد المراجعة — التسليم نفسه لسه متسجّل.',
    imagesExpired: 'الصور اتمسحت بعد ٣٠ يوم — التسليم نفسه لسه متسجّل.',
    /** «اكتب الحل» — a typed answer, in place of «٣ صور» on the queue row. */
    typed: 'مكتوب',
    /** The heading over a typed answer on the review screen. */
    typedAnswer: 'الحل مكتوب',
    /** Under it, followed by the model the browser reported («SM-X205»),
     *  which the screen isolates as LTR so it does not flip the sentence. */
    typedDevice: 'اتكتب من تابلت',
    yourNote: 'اللي بعتّه',
    editGrade: 'تعديل الدرجة والرد',
    saveEdit: 'حفظ التعديل',
    cancelEdit: 'إلغاء',
    noGradeGiven: 'من غير درجة',
    /** The `sr-only` sentence beside the sidebar badge. `{n}` is the count. */
    pendingBadgeLabel: '{n} حل مستني مراجعة',

    // ── the overview, one line per lecture ───────────────────────────────
    overviewLead: 'كل محاضرة عليها واجب، مترتّبة زي الكورس. افتح أي محاضرة تشوف مين سلّم.',
    /** On a course's header: what is waiting across all its lectures. */
    coursePending: '{n} مستني مراجعة',
    courseAllDone: 'كله اتراجع',
    countPending: 'مستني',
    countAccepted: 'مقبول',
    countNeedsWork: 'رجع',
    lastSubmission: 'آخر تسليم',
    openSubmissions: 'افتح الحلول',
    backToLessons: 'كل المحاضرات',
    /** The lecture's own list, when a tab has nothing in it. */
    lessonEmpty: 'مفيش حلول هنا في التبويب ده.',
    pagePrev: 'اللي قبله',
    pageNext: 'اللي بعده',
    pageOf: '{from}–{to} من {total}',
  },
  exam: {
    title: 'امتحان الكورس النهائي',
    none: 'من غير امتحان',
    save: 'حفظ',
    current: 'الامتحان الحالي',
    scaffold: 'أضف امتحان الكورس',
    open: 'فتح الامتحان',
    scaffoldFailed: 'مقدرناش نعمل الامتحان — نجرّب تاني',
    advanced: 'اختيارات متقدمة',
    /** Rendered as `١٢ سؤال`. */
    questionCount: 'سؤال',
    noQuestions: 'لسه من غير أسئلة',
    /**
     * The line when the course has NO final exam — which is most courses, and
     * a legitimate state rather than a gap.
     *
     * It used to state a gate rule anyway: «هيتفتح للطالب بعد ما يخلّص ٦
     * محاضرة», for an exam that did not exist, at the top of the page in the
     * loudest band on it. «امتحان الكورس هيفتح بعد ست محاضرات. طب دي ليه؟».
     * Now it says what the thing is and that it is optional, and points at
     * the monthly exams — the ones he actually sets.
     */
    noneYet: 'مفيش امتحان نهائي للكورس ده — ده اختياري.',
    /** Appended only on stacks with the `exams` feature. */
    noneYetMonthly: 'امتحانات نص وآخر الشهر ليها صفحتها لوحدها.',
    /** The link to `/admin/exams`, shown only on stacks with the feature. */
    monthlyLink: 'امتحانات الشهر',
    /**
     * The gate, stated true. `{n}` counts what `gate-rule.ts` actually waits
     * on: published LECTURES in published sections — quizzes excluded, which
     * is why the number used to read higher than anything he could count.
     */
    gateRule: 'بيتفتح للطالب لما يخلّص كل محاضرات الكورس المنشورة — دلوقتي {n} محاضرة (الكويزات مش محسوبة).',
    /** Appended on a course sold by month or term: an unowned lecture can
     *  never be cleared, so a one-slice buyer never reaches the final. */
    gateSliceNote: 'واللي مشترك شهر أو ترم لوحده مش هيوصله غير لما يبقى معاه الكورس كله.',
    gateNoLessons: 'مفيش محاضرات منشورة لسه، فالامتحان هيتفتح للطالب أول ما تنشره.',
    draft: 'لسه مسودة',
    /** The exam is live only when its quiz, its lesson AND its section are
     *  all published — the gate never sees a lesson in a draft section. */
    hidden: 'مش ظاهر للطلبة لسه — انشره من القسم بتاعه.',
  },
  /**
   * امتحانات نص/آخر الشهر — its own namespace, deliberately NOT folded into
   * `exam` above. That one is «امتحان الكورس»: the single final, reached
   * through `courses.exam_lesson_id`, gated on finishing every lecture. This is
   * a different object with a different rule (a chosen subset of lessons, its
   * own window, several per course per month), and sharing a namespace would
   * make every string ambiguous at the call site.
   */
  monthlyExams: {
    title: 'امتحانات الشهر',
    lead: 'امتحانات نص الشهر وآخر الشهر — انت اللي بتحدد على أنهي دروس، وامتى تفتح وتقفل، وقد إيه مدتها.',
    create: 'امتحان جديد',
    empty: 'لسه مفيش امتحانات. اعمل واحد وحدد الدروس والميعاد.',

    // ── the form ────────────────────────────────────────────────────────────
    courseLabel: 'الكورس',
    titleLabel: 'اسم الامتحان',
    titlePlaceholder: 'امتحان نص شهر سبتمبر',
    coverageLabel: 'الامتحان على أنهي دروس؟',
    coverageHint: 'اختار درس على الأقل. الطالب هيشوف الأسامي دي في الكارت بتاعه، فهي اللي بتقوله يذاكر إيه.',
    coverageEmpty: 'الكورس ده لسه من غير دروس.',
    opensAtLabel: 'يفتح',
    closesAtLabel: 'يقفل',
    /**
     * «يفضل مفتوح قد إيه؟» — the window as a LENGTH. He thinks «٢٤ ساعة» or
     * «يومين», not a second date; typing one fills «يقفل» from «يفتح».
     */
    windowLengthLabel: 'يفضل مفتوح قد إيه؟',
    windowLengthHint: 'اكتب المدة وميعاد القفل بيتحسب لوحده من ميعاد الفتح — أو عدّل «يقفل» بإيدك.',
    unitHours: 'ساعة',
    unitDays: 'يوم',
    /**
     * «يفضل متاح جوه الكورس بعد الميعاد». Past the deadline the exam leaves
     * the dashboard but stays sittable from the course; those papers are
     * graded and marked late (out of «الأوائل» and the honour board).
     */
    keepOpenLabel: 'يفضل متاح جوه الكورس بعد الميعاد',
    keepOpenHint: 'بعد ما الوقت يخلص الامتحان بيختفي من الصفحة الرئيسية، بس اللي فاته يقدر يمتحنه من جوه الكورس. ورقته بتتصحح عادي، بس بتتعلّم «بعد الميعاد» ومابتدخلش الأوائل ولا لوحة الشرف.',
    keptOpenBadge: 'متاح جوه الكورس بعد الميعاد',
    keepOpenOn: 'سيبه متاح بعد الميعاد',
    keepOpenOff: 'اقفله بعد الميعاد',
    openToAllLabel: 'مفتوح لغير المشتركين',
    openToAllHint: 'أي طالب سنته وشعبته (عربي/لغات) زي الكورس ده يقدر يمتحنه من غير اشتراك، وبيظهرله في الصفحة الرئيسية وبيدخل الترتيب ولوحة الشرف عادي. اللي ملفه مش مكتوب فيه السنة أو الشعبة مش هيظهرله.',
    openToAllBadge: 'مفتوح لكل طلاب السنة',
    openToAllOn: 'افتحه لغير المشتركين',
    openToAllOff: 'خليه للمشتركين بس',
    durationLabel: 'مدة الامتحان (بالدقيقة)',
    gradeOutOfLabel: 'الدرجة من',
    passPercentLabel: 'نسبة النجاح %',
    /**
     * ⚠️ The echo line under the two date fields, rendered back in CAIRO wall
     * clock before he submits — `{when}` is a formatted Arabic datetime.
     *
     * This is the cheapest defence against the one mistake that cannot be
     * recovered at 19:45. A `datetime-local` input shows the browser's local
     * time, and an exam that opens at 5pm or 11pm instead of 8 is
     * indistinguishable from a broken deploy.
     */
    windowEcho: 'يعني {when} بتوقيت القاهرة',
    save: 'حفظ',
    saved: 'اتحفظ',
    saveFailed: 'مقدرناش نحفظ — نجرّب تاني',

    // ── the row ─────────────────────────────────────────────────────────────
    phaseUpcoming: 'لسه هيفتح',
    phaseOpen: 'مفتوح دلوقتي',
    phaseClosed: 'قفل',
    /** Rendered as `١٢ سؤال`. */
    questionCount: 'سؤال',
    noQuestions: 'لسه من غير أسئلة',
    /** `{n}` — sittings so far. */
    attempts: '{n} طالب دخل',
    addQuestions: 'حط الأسئلة',
    publish: 'انشر',
    unpublish: 'اوقف النشر',
    published: 'منشور',
    draft: 'لسه مسودة',
    /**
     * `{n}` — papers with an ungraded essay. Loud, because until they are
     * marked every one of them scores that question ZERO — and that is the
     * score the platform believes, everywhere.
     */
    needsGrading: '{n} ورقة محتاجة تصحيح',
    duplicate: 'كرره على كورسات تانية',
    delete: 'امسح',
    /** Delete cascades the quiz, the attempts and the coverage, permanently. */
    deleteConfirm: 'هيتمسح الامتحان وكل حاجة فيه، ومفيش رجوع. متأكد؟',
    deleteHasAttempts: 'فيه طلبة دخلوا الامتحان ده، فمينفعش يتمسح. لو عايزه يختفي، اوقف النشر.',

    // ── the two states that read like a broken site ─────────────────────────
    /**
     * ⚠️ Surfaced because `LessonAccessService.resolve` does NOT check
     * `section.isPublished` while `LessonGateService.resolveCourse` DOES — an
     * unpublished shelf 404s the intro page for everyone while attempts still
     * start. Total, silent, and only visible if the row says so.
     */
    shelfUnpublished: '⚠️ قسم «امتحانات الشهر» في الكورس ده موقوف — الطلبة مش هيشوفوا الامتحان.',
    publishNeedsQuestions: 'مينفعش تنشر امتحان من غير أسئلة.',
    /**
     * The publish preflight's SECOND refusal (`sum_marks_must_be_positive`),
     * and the one that looks like nothing is wrong: the paper HAS questions,
     * every one of them is worth zero, so the exam is out of nothing and every
     * student scores 0/0. Split from `publishNeedsQuestions` because the fix is
     * a different field on a different screen — the per-slot marks in the quiz
     * builder, not "write more questions".
     */
    publishNeedsMarks: 'كل أسئلة الامتحان بدرجة صفر. حط درجة لكل سؤال في الورقة الأول.',
    /**
     * `exam_window_inverted` — «يقفل» landing on or before «يفتح».
     *
     * Rendered ON the closing field, because that is the one to move: the
     * opening instant is the thing he decided. The API re-checks the pair
     * against what is already stored, so a PATCH that moves only «يفتح» past a
     * stored «يقفل» is refused with the same code and reads the same here.
     */
    windowInverted: 'ميعاد القفل لازم يكون بعد ميعاد الفتح.',
    /** The edit screen's heading. «امتحان جديد» (`create`) is the other one. */
    edit: 'تعديل الامتحان',
  },

  /**
   * التصحيح اليدوي — the screen that did not exist.
   *
   * Until this shipped there was NO way to mark an essay: `gradeQuestion`
   * returns `needs_grading`, `needs_grading` sits inside `GRADED_STATES` so the
   * paper counts as graded everywhere, and `recomputeScore` had zero callers.
   * Every essay anyone ever answered scored zero, silently.
   */
  /**
   * لوحة الشرف — «حط حد بإيدك».
   *
   * الشاشة بتعرض المصدرين: الصف اللي المدرّس كتبه (بيتعدّل ويتمسح من هنا)،
   * والورقة المثبّتة من شاشة التصحيح (للعرض، وبتتفك من مكانها). الكوبي كلها
   * بتفرّق بينهم بالكلام مش بلون، عشان اللي بيبص يعرف إيه اللي يقدر يغيّره
   * من هنا.
   */
  /** «أسئلة الألعاب» — `/admin/games`. */
  games: {
    title: 'أسئلة الألعاب',
    lead: 'أسئلة لكل كورس بتدخل الألعاب («من سيربح المليون» والسباق والبقاء) مع أسئلة الكويزات. الطالب بيشوفها عشوائي، وكل ما تزيد الجولات تبقى مختلفة أكتر.',
    how: 'لصق أسئلة كتير مرة واحدة بنفس شكل «لصق أسئلة» في بنك الأسئلة — الإجابة الصح عليها علامة، والأسئلة بتتنشر على طول.',
    ready: '{n} سؤال جاهز',
    none: 'لسه مفيش أسئلة',
    prepare: 'تجهيز أسئلة الكورس',
    preparing: 'بيتجهّز…',
    view: 'عرض وتعديل',
    failed: 'مقدرناش نجهّز الكورس. نجرّب تاني.',
    empty: 'مفيش كورسات لسه.',
    // ── التبويبات ────────────────────────────────────────────────────────
    tabQuestions: 'الأسئلة والإعدادات',
    tabStats: 'الإحصائيات',
    // ── صف الكورس في القايمة ─────────────────────────────────────────────
    general: 'عامة',
    lessonsReady: '{n} سؤال في {lessons} درس',
    lessonsNone: 'مفيش أسئلة دروس',
    customized: 'إعدادات خاصة',
    manage: 'الدروس والإعدادات',
    // ── كورس واحد ─────────────────────────────────────────────────────────
    back: 'كل الكورسات',
    detailLead: 'الأسئلة العامة للكورس، وأسئلة كل درس لوحده، وكل لعبة بتسحب منين. الطالب بيختار يلعب المنهج كله، أو وحدة، أو درس.',
    generalTitle: 'أسئلة عامة للكورس',
    generalHint: 'بتدخل لما الطالب يلعب «المنهج كله». مالهاش وحدة ولا درس.',
    quizTotal: '{n} سؤال من كويزات الكورس',
    quizTotalHint: 'أسئلة الكويزات بتدخل الألعاب لوحدها للطالب اللي امتحن الكويز — مش محتاجة تتضاف هنا.',
    lessonsTitle: 'أسئلة لكل درس',
    lessonsHint: 'أسئلة الدرس بتتلعب مع أسئلة كويزه. «أسئلة للدرس» بتعمل تصنيفه في بنك الأسئلة أول مرة، وبعدها لصق أو سؤال سؤال.',
    quizCount: '{n} من الكويز',
    bankCount: '{n} سؤال ألعاب',
    noBank: 'مفيش أسئلة ألعاب',
    noLessons: 'الكورس ده مافيهوش دروس لسه.',
    prepareLesson: 'أسئلة للدرس',
    newQuestion: 'سؤال جديد',
    kindQuiz: 'كويز',
    lessonsWithBank: 'دروس ليها أسئلة ألعاب',
    ofLessons: 'من {n} درس',
    // ── كل لعبة بتسحب منين ───────────────────────────────────────────────
    modesTitle: 'كل لعبة بتسحب منين',
    modesHint: 'من غير أي تغيير كل لعبة بتسحب من الاتنين ومن كل الدروس — زي ما كانت.',
    modeRace: 'سباق الوقت',
    modeMillionaire: 'من سيربح المليون',
    modeSurvival: 'البقاء',
    useQuizzes: 'أسئلة الكويزات',
    useQuizzesHint: 'من الكويزات اللي الطالب امتحنها',
    useBank: 'أسئلة الألعاب',
    useBankHint: 'العامة وأسئلة الدروس اللي هنا',
    lessonsAll: 'كل الدروس',
    lessonsSome: 'دروس معيّنة',
    lessonsPicked: '{n} درس متحدد',
    lessonsSomeHint: 'لما تتحدد دروس، الأسئلة العامة مابتدخلش اللعبة دي.',
    lessonsPickEmpty: 'مفيش درس متحدد — اللعبة مش هتلاقي أسئلة.',
    modeOff: 'مقفولة في الكورس ده',
    save: 'حفظ الإعدادات',
    saving: 'بيتحفظ…',
    saved: 'اتحفظت الإعدادات',
    saveFailed: 'الإعدادات ماتحفظتش. نجرّب تاني.',
    unsaved: 'فيه تغييرات لسه ماتحفظتش',
    // ── الإحصائيات ────────────────────────────────────────────────────────
    statsTitle: 'إحصائيات الألعاب',
    statsLead: 'مين بيلعب، وبيقعد قد إيه، وبيجيب إيه — من كل جولة اتلعبت.',
    course: 'الكورس',
    allCourses: 'كل الكورسات',
    plays: 'جولات',
    players: 'طلبة لعبوا',
    playsPerPlayer: '{n} جولة للطالب',
    playTime: 'وقت اللعب',
    avgPlay: 'متوسط الجولة',
    perPlayer: '{n} للطالب',
    correctRate: 'إجابات صح',
    answersOf: '{n} من {total} إجابة',
    finished: 'جولات اكتملت',
    finishedOf: '{n} من {total}',
    playsPerDay: 'الجولات يوم بيوم',
    playsUnit: 'جولة',
    byMode: 'كل لعبة',
    byModeHint: 'الجولات، والوقت، ونسبة الصح، وأعلى نتيجة — وتحتها المستويات.',
    levelEasy: 'سهل',
    levelMedium: 'متوسط',
    levelHard: 'صعب',
    best: 'أعلى نتيجة',
    byHour: 'بيلعبوا إمتى',
    byCourse: 'الكورسات',
    topPlays: 'الأكتر لعبًا',
    topTime: 'الأكتر وقتًا',
    topScore: 'أعلى نتيجة',
    topScoreHint: 'أحسن جولة لكل طالب في كل لعبة.',
    recent: 'آخر الجولات',
    hardest: 'أصعب الأسئلة',
    hardestHint: 'أقل نسبة صح في الألعاب — على الأقل {n} إجابات على السؤال.',
    hardestAnswers: '{n} إجابة',
    editQuestion: 'فتح السؤال',
    noPlays: 'مفيش جولات في الفترة دي.',
    noneYet: 'لسه',
    colStudent: 'الطالب',
    colGame: 'اللعبة',
    colScope: 'الأسئلة من',
    colWhen: 'إمتى',
    colDuration: 'المدة',
    colResult: 'النتيجة',
    colScore: 'النقط',
    colPlays: 'جولات',
    colTime: 'وقت',
    scopeWhole: 'المنهج كله',
    allCoursesRound: 'كل الكورسات',
    resultCorrect: '{n} من {total} صح',
    outcomeWon: 'فوز',
    outcomeWalked: 'انسحاب',
    outcomeLost: 'خسارة',
    outcomeFinished: 'اكتملت',
    outcomeOpen: 'ناقصة',
    definition:
      'جولة = اتجاوب فيها سؤال واحد على الأقل. الوقت من ساعة السيرفر، من أول ما الأسئلة اتوزّعت لآخر إجابة، ومقصوص على أطول جولة ممكنة — تاب اتساب مفتوح مابيتحسبش ساعات. الطلبة بس؛ المدرّس وهو بيجرّب مش لاعب.',
    // ── على صفحة الطالب ───────────────────────────────────────────────────
    studentTitle: 'الألعاب',
    studentLead: 'كل الجولات من أول يوم.',
    studentNone: 'مفيش جولات لسه.',
    studentLast: 'آخر جولة {date}',
    studentAllStats: 'إحصائيات الألعاب',
  },
  /**
   * «قسم التحديات» — على صفحة كورس واحد في «أسئلة الألعاب». كل تحدّي = اسم +
   * وحدات و/أو دروس، والطالب بيختار منهم (واحد أو أكتر) بدل «الكورس كله».
   */
  challenges: {
    title: 'قسم التحديات',
    lead: 'مواضيع بأسماء يختار منها الطلبة — «الوحدة الأولى»، «الدرس التالت بس». الأسئلة من دروس التحدّي كلها: كويزاتها (حتى لو الطالب لسه ماامتحنهاش)، وأسئلة الألعاب، والأسئلة المربوطة بالدرس من «لصق أسئلة». المتشغّل بس بيظهر للطلبة.',
    foundation: 'الكورس التأسيسي مالوش تحديات — مابيظهرش في الألعاب ولا الساحة خالص.',
    none: 'لسه مفيش تحديات في الكورس ده. أول تحدّي بيقلب صفحة الألعاب للكورس ده من «المنهج كله / وحدة / درس» للتحديات.',
    add: 'تحدّي جديد',
    edit: 'تعديل',
    remove: 'مسح',
    removeConfirm: 'مسح «{title}»؟ الأسئلة نفسها مش هتتمسح.',
    up: 'لفوق',
    down: 'لتحت',
    active: 'متشغّل',
    inactive: 'متوقف',
    activeHint: 'الطلبة بيشوفوه',
    inactiveHint: 'مستخبي عن الطلبة',
    // «تحدّي الساحة» — واحد لكل كورس، والطالب مابيختارش: بيلعب عليه هو.
    arenaBadge: 'تحدّي الساحة',
    arenaSet: 'خليه تحدّي الساحة',
    arenaUnset: 'شيله من الساحة',
    arenaHint: 'الطلبة المشتركين في الكورس بيتقابلوا في «ساحة التحدي» على ده بس — حتى لو مستخبي من الألعاب.',
    arenaNone: 'لسه مفيش تحدّي ساحة للكورس ده — الساحة مقفولة عليه لحد ما تدوس «خليه تحدّي الساحة» على واحد.',
    nameLabel: 'اسم التحدّي',
    namePlaceholder: 'مثلًا: الوحدة الأولى',
    scopeLabel: 'الوحدات والدروس',
    scopeHint: 'وحدة كاملة بتجيب كل دروسها (وكويزاتها). أو دروس معيّنة بس.',
    wholeUnit: 'الوحدة كلها',
    lessonsOnly: 'دروس معيّنة',
    pickedUnits: '{n} وحدة',
    pickedLessons: '{n} درس',
    readyTotal: '{n} سؤال جاهز',
    readyStreams: 'عربي {general} · لغات {languages}',
    lessonReady: '{n} سؤال',
    missing: '{n} وحدة/درس مابقوش في الكورس — بيتشالوا مع أول حفظ',
    enough: 'يكفي كل الألعاب',
    shortFor: 'قليل على: {modes}',
    modeMillionaire: 'المليون ({n})',
    modeRace: 'السباق ({n})',
    modeSurvival: 'البقاء ({n})',
    modePractice: 'التدريب ({n})',
    modeArena: 'الساحة ({n})',
    save: 'حفظ التحدّي',
    create: 'إضافة التحدّي',
    cancel: 'إلغاء',
    saving: 'بيتحفظ…',
    saved: 'اتحفظ',
    failed: 'ماتحفظش. نجرّب تاني.',
    needScope: 'اختار وحدة أو درس واحد على الأقل',
    needName: 'اكتب اسم للتحدّي',
    howCount: 'العدّ هنا من غير طالب: أسئلة امتحان مفتوح لسه بتتحسب برّه. كل طالب بيشوف أسئلة نظامه بس (عربي/لغات)، وأسئلة امتحان الشهر بترجعله بعد ما يسلّمه.',
  },
  /** «أسئلة كتب خارجية» — `/admin/question-books`. شجرة كتاب ← وحدة ← درس،
   *  بنفس شكل «أسئلة الألعاب» تمامًا. */
  questionBooks: {
    title: 'أسئلة كتب خارجية',
    lead: 'قسّم أسئلة البنك على كتاب مرجعي — وحدة، وجوّاها درس، وأضف أسئلة على أي مستوى: الدرس، الوحدة كلها، أو الكتاب كله.',
    empty: 'مفيش كتب لسه.',
    addBook: 'كتاب جديد',
    titlePlaceholder: 'اسم الكتاب',
    add: 'ضيف',
    adding: 'بتتضاف…',
    failed: 'مقدرناش نضيف. نجرّب تاني.',
    archived: 'متأرشف',
    archive: 'أرشفة',
    restore: 'رجّعه',
    rename: 'غيّر الاسم',
    ready: '{n} سؤال',
    none: 'لسه مفيش أسئلة',
    unitsCount: '{n} وحدة',
    manage: 'الوحدات والدروس',
    back: 'كل الكتب',
    bookGeneral: 'أسئلة على الكتاب كله',
    bookGeneralHint: 'بتدخل لما الطالب يختار «المنهج كله» — مالهاش وحدة ولا درس.',
    addUnit: 'وحدة جديدة',
    unitPlaceholder: 'اسم الوحدة',
    addLesson: 'درس جديد',
    lessonPlaceholder: 'اسم الدرس',
    noUnits: 'لسه مفيش وحدات.',
    noLessons: 'لسه مفيش دروس في الوحدة دي.',
    newQuestion: 'سؤال جديد',
    view: 'عرض وتعديل',
    deleteCategory: 'مسح',
    deleteConfirm: 'متأكد إنك عايز تمسح «{name}»؟ ده مش بيتراجع.',
    deleteNotEmpty: 'فيه أسئلة أو دروس جوّاه — فضّيه الأول.',
    deleteFailed: 'مقدرناش نمسحه. نجرّب تاني.',
    renamePrompt: 'الاسم الجديد',
    renameFailed: 'مقدرناش نغيّر الاسم. نجرّب تاني.',
    /* ── «التحديات» — الكتاب بيغذّي كورس ─────────────────────────────── */
    courseLabel: 'بيغذّي تحديات كورس',
    courseNone: 'مش مربوط بكورس',
    courseHint:
      'دروس الكتاب بتتربط بمحاضرات الكورس بالترتيب: أول درس على أول محاضرة، وهكذا. محاضرة جديدة بتاخد أسئلة الدرس اللي بعده لوحدها. فيديوهات الحلول والمراجعة والامتحانات مش بتتعدّ.',
    courseFailed: 'مقدرناش نربط الكورس. نجرّب تاني.',
    /** على كل درس — `{title}` اسم المحاضرة اللي بياخد أسئلته. */
    linkedTo: 'على: {title}',
    notLinkedYet: 'لسه مفيش محاضرة ليه',
    /* ── تقسيم الكتب على الصف والشعبة (من الكورس المربوط) ─────────────── */
    /** `{year}` من `yearNames`، و`{system}` اسم النظام — «تانية بكالوريا». */
    yearGroup: '{year} {system}',
    yearNames: ['أولى', 'تانية', 'تالتة'],
    streams: { general: 'عربي', languages: 'لغات', both: 'عربي ولغات' },
    noCourseGroup: 'كتب مش مربوطة بكورس',
    booksCount: '{n} كتاب',
    newBookCourse: 'الصف والشعبة',
  },
  honorBoard: {
    title: 'لوحة الشرف',
    lead: 'مين على اللوحة دلوقتي، ومين كان عليها قبل كده. تقدر تحط حد بإيدك بتاريخه ومركزه.',
    empty: 'مفيش حد على اللوحة لسه.',
    /** الزرار اللي بيفتح الديالوج. */
    add: 'ضيف طالب للوحة',
    /** عنوان الديالوج وهو بيضيف، وهو بيعدّل. */
    addTitle: 'ضيف طالب للوحة الشرف',
    editTitle: 'عدّل التكريم',
    /** ⚠️ السطر ده بيتقري قبل أول دوسة تنشر اسم طالب على صفحة عامة. */
    publishWarning:
      'الاسم والصورة دول بيظهروا على الصفحة الرئيسية لأي حد يفتح الموقع.',

    /* ── البحث عن الطالب ─────────────────────────────────────────────────── */
    searchLabel: 'الطالب',
    searchPlaceholder: 'اكتب اسمه أو رقم تليفونه',
    /** بيتعرض قبل ما يكتب حاجة — حرفين هو الحد الأدنى للبحث. */
    searchHint: 'اكتب حرفين على الأقل.',
    searching: 'بندوّر…',
    searchEmpty: 'مفيش حد بالاسم ده.',
    searchFailed: 'البحث مشتغلش — نجرّب تاني',
    /** تحت اسم الطالب في نتيجة البحث — `{n}` عدد مرات تكريمه قبل كده. */
    searchPinned: 'اتكرّم {n} مرة قبل كده',
    /** الزرار اللي بيشيل الطالب المختار ويرجّع البحث. */
    changeStudent: 'غيّر الطالب',

    /* ── الفورم ──────────────────────────────────────────────────────────── */
    dayLabel: 'تاريخ اللوحة',
    /** ليه التاريخ مش «النهاردة» أوتوماتيك. */
    dayHint: 'اللي في نفس اليوم بيطلعوا على لوحة واحدة.',
    rankLabel: 'المركز',
    /** تحت المركز — ليه الرقم مش محسوب. */
    rankHint: 'إنت اللي بتقوله. المركز بيتحسب جوّه الكورس، مش على اللوحة كلها.',
    /** ⚠️ بيتعرض لما المركز ده متاخد في نفس الدور ونفس الكورس. */
    rankTaken: 'المركز ده متاخد في اللوحة دي — اللي عليه هيتزحزح للّي بعده.',
    courseLabel: 'الكورس',
    /** الاختيار الفاضي في قايمة الكورسات. */
    courseNone: 'من غير كورس',
    courseHint: 'من غير كورس، الشارة بتتكتب من سنة الطالب وشعبته.',
    reasonLabel: 'سبب التكريم',
    reasonPlaceholder: 'الأول على الدفعة',
    reasonHint: 'السطر ده بيتطبع تحت اسمه على الكارت.',
    photoLabel: 'صورة التكريم',
    photoHint: 'لو سيبتها فاضية، بتتستعمل صورة لوحة الشرف اللي في ملفه — ولو مفيش، بيظهر أول حرفين من اسمه.',

    save: 'احفظ',
    saving: 'بنحفظ…',
    saveFailed: 'مقدرناش نحفظ — نجرّب تاني',
    saved: 'اتحفظ',
    cancel: 'إلغاء',

    /* ── اللي على الشاشة ─────────────────────────────────────────────────── */
    /** عنوان القسم اليدوي جوّه الدور. */
    manualTitle: 'متحطّين بالإيد',
    /** عنوان قسم الورق المثبّت جوّه الدور. */
    examTitle: 'من امتحانات مثبّتة',
    /** تحت عنوان قسم الورق — ليه مفيش زرار مسح جنبه. */
    examHint: 'دول بيتحطوا ويتشالوا من شاشة تصحيح الورق.',
    /** الرابط اللي بيودّي على الورقة نفسها. */
    examOpen: 'افتح الورقة',
    edit: 'عدّل',
    remove: 'شيله من اللوحة',
    /** ⚠️ السؤال اللي بيتسأل قبل المسح — `{name}` اسم الطالب. */
    removeConfirm: 'تشيل {name} من لوحة الشرف؟',
    removeConfirmHint: 'هيختفي من الصفحة الرئيسية ومن الأرشيف. الإشعار اللي وصله قبل كده بيختفي كمان.',
    /** تأكيد شيل ورقة امتحان من اللوحة. مختلف عن `removeConfirmHint` عن
     *  قصد: هناك التكريم نفسه بيتمسح، وهنا الورقة والدرجة مابيحصلهمش حاجة —
     *  اللي بيتشال هو الاسم من الصفحة العامة، والقرار أخف ولازم يقول كده. */
    examRemoveHint: 'الورقة والدرجة هيفضلوا زي ما هما — اللي هيتشال هو اسمه من اللوحة بس. تقدر ترجّعه من شاشة تصحيح الورق.',
    removing: 'بنشيله…',
    removeFailed: 'مقدرناش نشيله — نجرّب تاني',
    /** تحت عنوان الدور — `{n}` عدد الأسماء عليه. */
    roundCount: '{n} اسم',
    /** الشارة اللي جنب الاسم لما مايكونش فيه كورس ولا سنة. */
    noCourse: 'من غير شارة',
    /** زرار «عرض اللوحة» اللي بيفتح الصفحة العامة على الدور ده. */
    viewPublic: 'شوفها على الموقع',

    /* ── الأوائل من امتحان الشهر ─────────────────────────────────────────── */
    fromExam: 'الأوائل من امتحان الشهر',
    fromExamLead:
      'اختار الامتحان، وحدّد مين الأول لحد العاشر. اللي بيتحط جديد بيوصله إشعار «مبروك! اسمك على لوحة الشرف».',
    /** The badge on a pin that came from this screen. */
    fromExamBadge: 'من امتحان الشهر',
    back: 'رجوع للوحة الشرف',
    examsTitle: 'اختار الامتحان',
    examsEmpty: 'مفيش امتحان شهر حد امتحنه لسه.',
    /** `{n}` — students who finished on time. */
    examSat: '{n} طالب امتحن',
    /** `{n}` — papers of this exam on the board now. */
    examPinned: '{n} على اللوحة',
    examNotPinned: 'لسه مش على اللوحة',
    candidatesTitle: 'أحسن الدرجات',
    candidatesHint:
      'مترتّبين بتقييمك وبعدين بالدرجة. دوس على المركز جنب كل طالب — لو المركز متاخد، اللي عليه بيتبدّل معاه.',
    candidatesEmpty: 'مفيش ورق خلص في الامتحان ده.',
    rankFor: 'مركز {name}',
    rankNone: 'مش على اللوحة',
    /** `{n}` picked out of ten — Western digits. */
    pickedCount: '{n} / 10',
    autoFill: 'رتّب أول ١٠ بالدرجة',
    clearAll: 'امسح الاختيار',
    podiumPreview: 'كده هتظهر على الموقع',
    photo: 'صورة',
    photoTitle: 'صورة {name} على اللوحة',
    examPhotoHint: 'بتتحفظ في ملفه مع النشر، وبتظهر في كل دور يطلع فيه بعد كده.',
    photoDone: 'تمام',
    publish: 'انشر الأوائل',
    publishing: 'بننشر…',
    published: 'اتنشرت ✓ — {added} جديد، {updated} اتعدّل، {removed} اتشال',
    publishFailed: 'مقدرناش ننشر — نجرّب تاني',
    publishEmpty: 'هتشيل الامتحان ده من اللوحة كله',
  },
  grading: {
    title: 'تصحيح الورق',
    /** The `sr-only` sentence beside the sidebar badge. `{n}` is the number of
     *  PAPERS, the same one the «محتاج تصحيح» tab prints. */
    pendingBadgeLabel: '{n} ورقة محتاجة تصحيح',
    lead: 'الأسئلة المقالية اللي لسه مستنية درجة. لحد ما تتصحّح، درجتها في مجموع الورقة صفر.',
    empty: 'مفيش ورق مستني تصحيح.',
    /** `{n}` — ungraded answers on one paper. */
    pending: '{n} سؤال',
    studentAnswer: 'إجابة الطالب',
    noAnswer: 'السؤال اتساب فاضي',
    markLabel: 'الدرجة',
    /** `{n}` — the question's own maximum. Typing more is clamped, not refused. */
    markOutOf: 'من {n}',
    feedbackLabel: 'ملاحظتك للطالب (اختياري)',
    save: 'حفظ الدرجة',
    saved: 'اتحفظت',
    saveFailed: 'مقدرناش نحفظ — نجرّب تاني',
    /** `{score}` `{outOf}` — recomputed and shown after every save, because the
     *  whole point is that marking one answer moves the paper's total. */
    totalNow: 'المجموع دلوقتي {score} من {outOf}',
    open: 'تصحيح',

    /* ── الشاشة بقت تلات أقسام ──────────────────────────────────────────────
     *
     * الطابور لوحده كان بيجاوب سؤال واحد: «مين مستني؟». وبعد ما تصحّح الورقة
     * كانت بتختفي من على الشاشة وما بتظهرش في أي مكان تاني — فمفيش طريقة
     * تراجع درجة إديتها، ولا تشوف الفصل عمل إيه.
     */
    /** التبويبات. أسماء قصيرة عشان تعدّي على موبايل من غير ما تلف. */
    tabQueue: 'محتاج تصحيح',
    tabMarked: 'اتصحّح خلاص',
    tabTop: 'الأوائل',
    /** «اللي امتحنوا بعد الميعاد». تبويب لوحدهم مش بادچ جوه الأوائل — الورقة
     *  المتأخرة بتتصحّح عادي والطالب بيشوف درجته، بس هي مش في السباق، وسيبها
     *  في لستة عنوانها «الأوائل» معناه إنها فيه. */
    tabLate: 'متأخرين',
    leadLate:
      'الورق اللي اتحلّ بعد ما الامتحان قفل. بيتصحّح عادي والطالب بيشوف درجته، بس مش داخل في الترتيب ولا لوحة الشرف.',
    emptyLate: 'مفيش ورق اتحلّ بعد الميعاد.',
    /** على الصف نفسه في تبويب المتأخرين. */
    rowLate: 'بعد الميعاد',
    /** تحت كل تبويب — بيقول التبويب ده بيجاوب على إيه. */
    leadMarked: 'الورق اللي اتصحّح يدوي. أي ورقة هنا بتتفتح وتتعدّل درجتها.',
    leadTop: 'ترتيب الطلبة على الامتحانات اللي اتصحّحت. الترتيب بالنسبة المئوية عشان الامتحانات المختلفة تتقارن صح.',
    emptyMarked: 'لسه مفيش ورق اتصحّح.',
    emptyTop: 'مفيش امتحانات متصحّحة لسه.',

    /* ── الفلاتر ───────────────────────────────────────────────────────── */
    filterExam: 'الامتحان',
    filterExamAll: 'كل الامتحانات',
    filterSort: 'الترتيب',
    sortScore: 'الأعلى درجة',
    sortFastest: 'الأسرع تسليم',
    sortLatest: 'آخر تسليم',
    sortEarliest: 'أول تسليم',
    sortName: 'بالاسم',
    filterApply: 'ترتيب',
    /** البحث — اسم أو رقم موبايل، على نفس التبويب والفلاتر. */
    filterSearch: 'دوّر على طالب',
    filterSearchPlaceholder: 'دوّر باسم الطالب أو رقم الموبايل',
    filterSearchSubmit: 'بحث',
    filterSearchClear: 'مسح',
    /** لما البحث ما يلاقيش — مش «لسه مفيش ورق»، لأن فيه ورق بس مش للاسم ده. */
    emptySearch: 'مفيش ورق بالاسم أو الرقم ده.',

    /* ── الصفوف ───────────────────────────────────────────────────────── */
    /** `{marks}` `{outOf}` — على الطابور، جنب عدد الأسئلة. «٢ سؤال» مش بيقول
     *  ده تقيل ولا خفيف؛ ده اللي بيقول. */
    pendingMarks: '{marks} درجة معلّقة من {outOf}',
    /** `{score}` `{outOf}` على صف نتيجة. */
    rowScore: '{score} من {outOf}',
    /** `{n}` بالدقايق. */
    rowDuration: 'خلّص في {n} دقيقة',
    /** `{n}` بالتواني — لأقل من دقيقة. */
    rowDurationSeconds: 'خلّص في {n} ثانية',
    rowHandMarked: 'اتصحّحت يدوي',
    rowRank: '#{n}',
    /** على اسم الطالب في أي صف — بيروح لملفه، واللي فيه المحادثة معاه. */
    openProfile: 'ملف الطالب',
    openPaper: 'فتح الورقة',

    /* ── الإحصائية فوق اللستة ────────────────────────────────────────────
     *
     * «كام واحد دخل، كام جاب ١٠٠، كام رسب». بتتحسب على نفس الفلتر اللي
     * قدامك — امتحان واحد أو يوم واحد — مش على المنصة كلها.
     */
    statSat: 'دخلوا الامتحان',
    statPerfect: 'جابوا الدرجة كاملة',
    statFailed: 'تحت درجة النجاح',
    statAverage: 'المتوسط',

    /* ── فلتر اليوم ─────────────────────────────────────────────────────
     *
     * أيام فيها امتحانات فعلاً، مش تقويم فاضي — عشان ما ينفعش تختار يوم
     * وتلاقي الشاشة فاضية وتفتكرها بايظة.
     */
    dayFilterTitle: 'الأيام',
    dayFilterAll: 'كل الأيام',
    /** `{n}` عدد الورق في اليوم ده. */
    dayFilterCount: '{n} ورقة',

    /* ── التقييم ولوحة الشرف ────────────────────────────────────────────
     *
     * الدرجة مش بتفصل بين عشرة جابوا ١٠٠. التقييم هو اللي بيفصل، وهو اللي
     * لوحة الشرف بترتّب بيه.
     */
    ratingLabel: 'تقييمك',
    ratingHint: 'من ١ لـ ٥ — ده اللي بيفصل بين اللي جابوا نفس الدرجة.',
    ratingClear: 'إزالة التقييم',
    honorAdd: 'إضافة للوحة الشرف',
    honorRemove: 'إزالة من لوحة الشرف',
    honorOn: 'في لوحة الشرف',
    /** بيتقال قبل ما اسم الطالب وصورته يظهروا على الصفحة الرئيسية. */
    honorConfirm: 'اسم {name} وصورة الحساب هيظهروا في لوحة الشرف على الصفحة الرئيسية. تمام؟',
    honorFailed: 'مقدرناش نحفظ — نجرّب تاني',
  },

  resource: {
    title: 'مواد الدرس',
    hint: 'المواد بتتعلّق على أي نوع محاضرة — فيديو، نص، أو مرفقات.',
    add: 'أضف مادة',
    /**
     * The disclosure that keeps the add form FOLDED until it is wanted.
     *
     * «كله واخد مساحة كبيرة». The form is a kind picker, a file drop, a
     * description box and a button — four controls' worth of height under
     * every lecture, permanently, on a screen whose actual job is the outline.
     * Adding a material is something an instructor does once per lecture;
     * reading the outline is what they do all day.
     */
    addOpen: '+ أضف مادة',
    addCancel: 'إلغاء',
    kind: 'النوع',
    kindPresentation: 'بريزنتيشن أساسي',
    /**
     * The partial unique index `lesson_resources_one_presentation` — one
     * «بريزنتيشن أساسي» per lecture — reaching the instructor as a sentence
     * instead of a 500.
     *
     * It arrived as a raw `POST /api/admin/lessons/…/resources failed with
     * 500: {"statusCode":500,…}` printed into an RTL panel, which is both
     * unreadable and unactionable. The rule itself is fine and deliberate; it
     * simply had no voice.
     */
    presentationExists:
      'المحاضرة دي فيها بريزنتيشن أساسي واحد خلاص. القديم يتمسح الأول، أو ده يتضاف كـ«ملف».',
    /** Any other refusal from the add endpoint — never the transport's own
     *  English, which is what used to be shown. */
    addFailed: 'مقدرناش نضيف المادة دي. نجرّب تاني.',
    kindVideo: 'فيديو شرح',
    kindDocument: 'ملف',
    kindLink: 'رابط',
    resourceTitle: 'الاسم',
    description: 'وصف مختصر',
    file: 'الملف',
    /**
     * ⚠️ The number here MUST equal `MAX_DOCUMENT_BYTES`, which is 95 MiB.
     *
     * It said «٢٠٠ ميجا» and nothing enforced 200 anywhere — a promise the
     * product could not keep, on the one screen where being wrong costs the
     * instructor a long upload before the refusal. See the constant's own
     * note for why 95 is Cloudflare's number rather than ours.
     */
    fileHint: 'PDF أو PowerPoint أو Word أو Excel — ٩٥ ميجا كحد أقصى',
    /**
     * «رفع فيديو» — the lecture's own pipeline, so the lecture's own ceiling
     * (`MAX_UPLOAD_VIDEO_BYTES`, 8 GB), not the 95 MB a single request can
     * carry: the file goes up in parts, straight to the bucket.
     */
    videoFileHint: 'أي فيديو لحد ٨ جيجا — بيترفع على أجزاء، ولو النت قطع بيكمّل من مكانه',
    /** After «أضف مادة» with a video: the row exists, the bytes are on their way. */
    videoUploadStarted: 'المادة اتضافت والفيديو بيترفع — اللوحة دي ممكن تتقفل، الكارت اللي تحت بيكمّل الرفع.',
    /** The four states an uploaded material can be in, on its row. */
    videoStatusUploading: 'بيترفع',
    videoStatusProcessing: 'بيتجهّز على السيرفر',
    videoStatusReady: 'جاهز للطلبة',
    videoStatusFailed: 'التجهيز وقع',
    /** A material whose upload stopped in another tab — its own file picker resumes it. */
    videoStatusInterrupted: 'الرفع وقف قبل ما يخلص — نفس الملف بيكمّله من مكانه',
    videoResumePick: 'اختيار نفس الملف',
    videoCancelUpload: 'إلغاء الرفع',
    fileDropHint: 'سحب الملف هنا، أو دوسة للاختيار',
    /** التبويب فوق فيديو الدرس — رابط يوتيوب، أو رفع الفيديو نفسه على السيرفر. */
    videoSourceYoutube: 'رابط يوتيوب',
    videoSourceUpload: 'رفع فيديو',
    videoUrl: 'رابط يوتيوب',
    linkUrl: 'الرابط',
    linkUrlHint: 'لازم يبدأ بـ https',
    uploading: 'بنرفع…',
    /**
     * Why an upload was refused, in words an instructor can act on.
     *
     * There used to be one line for all of them — «مقدرناش نرفع الملف» — and
     * it was shown in a toast that faded, so a deck that was simply too big
     * looked identical to a broken server. `uploadFailed` stays as the
     * fallback for a refusal we did not anticipate.
     */
    uploadFailed: 'مقدرناش نرفع الملف',
    uploadTooLarge: 'الملف كبير أوي — الحد الأقصى ٩٥ ميجا.',
    uploadBadType: 'النوع ده مش مدعوم. المسموح: PDF أو PowerPoint أو Word أو Excel.',
    uploadUnreadable: 'الملف ده مش سليم أو نوعه الحقيقي مش زي امتداده.',
    uploadNetwork: 'النت قطع في نص الرفع. نجرّب تاني.',
    uploaded: 'الملف اترفع',
    /** Why «أضف مادة» is greyed out — shown right next to it, never alone. */
    needsFile: 'الملف الأول',
    remove: 'حذف',
    empty: 'لسه مفيش مواد. نبدأ بالبريزنتيشن الأساسي.',
    onePresentationOnly: 'فيه بريزنتيشن أساسي واحد بس لكل محاضرة.',
    edit: 'تعديل',
    /** The file the instructor uploaded, saved under the material's title. */
    download: 'تحميل',
    save: 'حفظ',
    cancel: 'إلغاء',
  },
  reorder: {
    hint: 'سحب لإعادة الترتيب، أو زر المسافة والأسهم من الكيبورد',
    handle: 'مقبض السحب',
    /**
     * ⚠️ Says «المحاضرة» and is read by FOUR sortable lists, three of which
     * are not lectures at all: `admin/home/block-composer.tsx`,
     * `admin/navigation/nav-editor.tsx` and `admin/quiz/slot-list.tsx`
     * announce a home block, a nav item and a quiz question as "the lecture"
     * to a screen reader.
     *
     * That is a real defect and it PREDATES this work. Fixing it means
     * editing three files this change set does not otherwise touch, so it is
     * recorded here instead of fixed in passing. Do NOT rename this key —
     * four call sites read it.
     */
    pickedUp: 'اتمسكت المحاضرة في الترتيب رقم',
    pickedUpSection: 'اتمسك القسم في الترتيب رقم',
    pickedUpResource: 'اتمسكت المادة في الترتيب رقم',
    movedOver: 'بقت في الترتيب رقم',
    dropped: 'اتسابت في الترتيب رقم',
    cancelled: 'اتلغى السحب والترتيب رجع زي ما كان',
  },
  // ── Plan 6 owns everything from here down inside `admin` ───────────────
  title: 'لوحة التحكم',
  signedInAs: 'داخل باسم',
  openMenu: 'فتح القائمة',
  /** The header's eye: every money figure starts blurred (`money-privacy.tsx`). */
  moneyShow: 'اظهر الفلوس',
  moneyHide: 'اخفي الفلوس',
  overviewLead: 'كل حاجة بتظهر للطالب بتتظبط من هنا.',
  /** The redesigned overview: a stat strip, then the section grid. */
  overview: {
    greeting: 'أهلًا وسهلاً',
    statStudents: 'طالب مسجّل',
    statPublished: 'كورس منشور',
    statDrafts: 'كورس مسودة',
    statsUnavailable: 'الأرقام مش متاحة دلوقتي — تحديث الصفحة',
    sectionsTitle: 'أقسام اللوحة',
    sectionsLead: 'كل قسم بيتحكّم في حتة من اللي الطالب بيشوفه.',
    quickTitle: 'إجراءات سريعة',
    quickNewCourse: 'كورس جديد',
    quickHomeBlocks: 'أقسام الصفحة الرئيسية',
    quickMedia: 'رفع صورة',
    /** Above the section grid, beside the group heading. */
    statPendingPayments: 'دفعة مستنية مراجعة',
    statUnshippedBooks: 'كتاب لسه ما اتشحنش',
    statUnreadInbox: 'رسالة مستنية رد',
    /** The heading over the live queues, which only render when non-zero. */
    waitingTitle: 'محتاج تصرّف',
    waitingNone: 'مفيش حاجة مستنياك دلوقتي.',
    /** The `/admin/platforms` video-usage teaser — owner-only, link-wrapped tile. */
    videoUsageTitle: 'استهلاك سيرفر الفيديوهات',
    videoUsageLead: 'مساحة {{n}} مدرّس — {{stored}}. التفاصيل والفاتورة في منصات المدرّسين.',
    /** «كام واحد مشترك في كل كورس» — the per-course headcount strip. */
    coursesTitle: 'الطلبة في كل كورس',
    coursesLead: 'كام واحد داخل كل كورس، وكام اشتراك شغال.',
    /** The number every row leads with. */
    coursesEnrolled: 'طالب',
    /** Second line on a closed course only — a free course has no subscribers
     *  of its own, every مسجّل can enter it. */
    coursesSubscribed: 'اشتراك شغال',
    /** A closed course nobody has bought yet, and a free one nobody opened. */
    coursesEmpty: 'لسه محدش',
    /** The badge that separates مقفول from مفتوح للكل at a glance. */
    coursesPaid: 'مقفول',
    coursesFree: 'مفتوح للكل',
    /** Per-row button. The `For` variant is its accessible name — «تحليلات
     *  الكورس» eight times over is a screen reader reading the same label
     *  eight times and never saying which course. */
    coursesOpen: 'تحليلات الكورس',
    coursesOpenFor: 'تحليلات كورس {title}',
    /** The card's second button — straight into the course editor. */
    coursesEdit: 'تعديل',
    coursesEditFor: 'تعديل كورس {title}',
    /** The tail line when the strip is capped. */
    coursesMore: 'و{n} كورس كمان',
    coursesNone: 'مفيش كورسات لسه.',
    coursesUnavailable: 'أرقام الكورسات مش متاحة دلوقتي.',
  },

  /**
   * One line per admin section, shown under its name on `/admin`.
   *
   * The overview used to be twenty identical dark rectangles carrying an icon
   * and a word — a menu drawn twice, once in the sidebar and once in the page,
   * with the page's copy adding nothing the sidebar had not already said. A
   * sentence per tile is what makes it a directory instead: it answers «القسم
   * ده بيعمل إيه» for someone who has not opened it in a month.
   *
   * Keyed by `href` so the table and this map cannot drift apart silently —
   * `navBlurb[item.href]` is `undefined` for a section with no line yet, and
   * the tile simply renders without one.
   */
  navBlurb: {
    '/admin/videos': 'كل محاضرة اترفعت، ومساحتها بتكلّف كام.',
    '/admin/pdfs': 'ملفات للتحميل المجاني، كل واحد بصفحة في جوجل ولينك لليوتيوب.',
    '/admin/questions': 'كل أسئلة الكويزات والامتحانات — اكتب، الصق، وعدّل.',
    '/admin/practice': 'اختبار مجاني على كل درس، من غير حساب.',
    '/admin/games': 'أسئلة تحدّي الأسئلة والساحة.',
    '/admin/homework': 'الواجبات اللي اتسلّمت ومستنية تصحيح.',
    '/admin/honor-board': 'مين على لوحة الشرف، ومين يتضاف عليها.',
    '/admin/wallet': 'دوّر على طالب، شوف رصيده، واشحنله.',
    '/admin/wallet/requests': 'طلبات شحن المحفظة اللي مستنية قرار.',
    '/admin/broadcast': 'رسالة واحدة توصل لطلبة كورس أو سنة.',
    '/admin/roles': 'المساعدين وصلاحيات كل واحد.',
    '/admin/profile': 'اسمك وصورتك وكلمة السر.',
    '/admin/exams': 'امتحانات نص الشهر وآخر الشهر — مواعيدها والدروس اللي عليها.',
    '/admin/grading': 'الأسئلة المقالية اللي مستنية درجة منك.',
    '/admin/courses': 'اعمل كورس، رتّب محاضراته، وانشره.',
    '/admin/students': 'دوّر على طالب، افتح سجله، أو اقفل حسابه.',
    '/admin/payments': 'راجع تحويلات إنستاباي واقبلها أو ارفضها.',
    '/admin/transfers': 'الفلوس اللي وصلت فعلاً على إنستاباي.',
    '/admin/finance': 'الإيرادات والمصروفات وصافي الربح.',
    '/admin/unlock-codes': 'كود لطالب بيفتح محاضرة أو وحدة أو الكورس كله — ومين استخدم إيه.',
    '/admin/books/catalog': 'كل كتاب: غلافه وسعره، تبع أنهي كورس، والترم بتاعه.',
    '/admin/books': 'طلبات الكتاب المدفوعة اللي لسه ما اتشحنتش.',
    '/admin/attempts': 'محاولات الامتحانات ودرجاتها.',
    '/admin/analytics': 'أداء الطلبة وأصعب الأسئلة.',
    '/admin/leaderboard': 'مين الأوائل في كل دفعة، وترتيب كل طالب عندك.',
    '/admin/inbox': 'رسايل الطلبة والرد عليها.',
    '/admin/outreach': 'سجل الرسايل اللي اتبعتت باسمك.',
    '/admin/follow-up': 'مين وقف في نص الكورس، ومين دخل ومشترَكش.',
    '/admin/assistant': 'الأسئلة اللي الطلبة بيسألوها للمساعد.',
    '/admin/taxonomy': 'الأنظمة والصفوف والمسارات والمواد.',
    '/admin/question-books': 'أسئلة مقسّمة على كتاب مرجعي — وحدة ودرس.',
    '/admin/marketing/campaigns': 'حملات واتساب للي لسه بره المنصة.',
    '/admin/home': 'أقسام الصفحة الرئيسية وترتيبها.',
    '/admin/navigation': 'روابط الهيدر والفوتر.',
    '/admin/media': 'الصور المرفوعة وروابطها.',
    '/admin/news': 'الأخبار والإعلانات.',
    '/admin/settings/branding': 'الهوية والسيو وبيانات التواصل.',
    '/admin/flags': 'تشغيل وإطفاء مميزات المنصة.',
    '/admin/errors': 'الأخطاء اللي حصلت في المنصة.',
    '/admin/audit': 'مين عمل إيه وإمتى.',
    '/admin/platforms': 'افتح وأقفل فيتشرز على منصة كل مدرّس.',
    '/admin/centers': 'السناتر ومواعيدها، ومين حاجز في كل ميعاد.',
    '/admin/centers/scan': 'كاميرا الموبايل على كارت الطالب — والحضور بيتسجّل.',
    '/admin/centers/finance': 'إيراد كل سنتر وكل ميعاد في الشهر.',
  } as Record<string, string | undefined>,
  // ── Task 16 appends more keys under commandPalette (search, groups, empty).
  commandPalette: {
    trigger: 'البحث السريع',
  },
  shortcuts: {
    paletteLabel: 'لوحة الأوامر',
    placeholder: 'دور على أمر أو صفحة...',
    navigate: 'التنقل',
    act: 'إجراءات',
    newNavItem: 'عنصر قائمة جديد',
    upload: 'رفع صورة',
  },
  actions: {
    save: 'حفظ',
    saving: 'جارٍ الحفظ',
    saved: 'تم الحفظ',
    cancel: 'إلغاء',
    /** Aliased: `toastUndoable` in apps/web is generic, not admin-only. */
    undo: student.common.undo,
    delete: 'حذف',
    archive: 'أرشفة',
    restore: 'استرجاع',
    publish: 'نشر',
    unpublish: 'إلغاء النشر',
    create: 'إضافة',
    edit: 'تعديل',
    confirm: 'تأكيد',
    /** Aliased: the other half of `toastUndoable`'s pair. */
    undone: student.common.undone,
  },
  settings: {
    title: 'إعدادات المنصة',
    sectionBranding: 'الهوية البصرية',
    sectionSeo: 'بيانات محركات البحث',
    sectionContact: 'وسائل التواصل',
    sectionShipping: 'سعر شحن الكتاب',
    /**
     * المناطق التلاتة بأسماء الطالب مش بأسماء الكود — «صعيد» مش `far`.
     * الفئة اللي بتتحسب للطلب بتتجمّد وقت الطلب، فتغيير هنا بيمسّ الطلبات
     * الجديدة بس، واللي اتشحن فعلاً بيفضل بسعره.
     */
    shippingNote: 'السعر ده بيتحسب على الطلبات الجديدة بس — اللي اتطلب خلاص بيفضل بسعره.',
    shippingCairoGiza: 'القاهرة والجيزة',
    shippingDelta: 'وجه بحري',
    shippingFar: 'صعيد وسينا والبحر الأحمر',
    shippingUnit: 'بالجنيه',
    accent: 'اللون الأساسي',
    radius: 'حدة الحواف',
    logoLight: 'الشعار — الوضع الفاتح',
    logoDark: 'الشعار — الوضع الداكن',
    favicon: 'أيقونة الموقع',
    seoTitle: 'عنوان الموقع',
    seoDescription: 'وصف الموقع',
    email: 'البريد الإلكتروني',
    phone: 'رقم الهاتف',
    whatsapp: 'واتساب',
    facebook: 'فيسبوك',
    youtube: 'يوتيوب',
    telegram: 'تليجرام',
    // ── Task 8 (settings editor form) appends below.
    logoLightHint: 'بيظهر في الوضع الفاتح',
    logoDarkHint: 'بيظهر في الوضع الداكن',
    /**
     * التلات صور دول كانوا في السكيما وفي الداتابيز ومالهمش خانة في الفورم —
     * يعني الطريقة الوحيدة لربط صورة مدرّس كانت `PATCH` على الـAPI بإيد حد
     * تاني. الهنتات بتقول **فين بتظهر**، لأن «صورة المدرّس» لوحدها تلات حاجات
     * مختلفة والواحدة منهم مقاسها وقصّها مختلف.
     */
    heroImage: 'صورة الشاشة الأولى',
    heroImageHint: 'بتترسم ورا كلام أول شاشة في الصفحة الرئيسية. ارفع صورة عرضها ١٦٠٠ بكسل على الأقل.',
    portraitImage: 'صورة المدرّس',
    portraitImageHint: 'بتظهر في قسم «المدرّس» في الصفحة الرئيسية — صورة واقفة، الوش في التلت الأعلى.',
    loginImage: 'صورة صفحة الدخول',
    loginImageHint: 'اللوحة اللي جنب فورم تسجيل الدخول وإنشاء الحساب.',
    /**
     * «الهوية البصرية» as two cards: the look (colour, which landing page,
     * its shape) and every picture on the platform. Each picture is a card
     * with a light-mode and a dark-mode file, and what it shows is what the
     * site is serving NOW — an upload, the platform's own file, or nothing —
     * so nobody uploads a picture that is already there.
     */
    lookSection: 'الألوان والصفحة الرئيسية',
    lookLead: 'لون المنصة، وأنهي صفحة رئيسية تتعرض، وشكلها.',
    imagesSection: 'صور المنصة',
    imagesLead:
      'كل صورة بتظهر في المنصة ليها خانة هنا بنسختين: للوضع الفاتح وللوضع الغامق. اللي معروض في كل خانة هو اللي شغال على الموقع دلوقتي.',
    /** `{uploaded}` / `{builtIn}` / `{empty}` — counts of light-mode slots. */
    imagesSummary: '{uploaded} مرفوعة · {builtIn} من المنصة · {empty} من غير صورة',
    imagesGroupIdentity: 'الشعار والأيقونات',
    imagesGroupLanding: 'الصفحة الرئيسية',
    imagesGroupPages: 'صفحات تانية',
    modeLight: 'الوضع الفاتح',
    modeDark: 'الوضع الغامق',
    sourceUploaded: 'مرفوعة',
    sourceBuiltIn: 'صورة المنصة',
    sourceSameAsLight: 'نفس صورة الفاتح',
    sourceNone: 'من غير صورة',
    darkOptional: 'اختياري. لو فاضية بتتعرض صورة الفاتح.',
    unsaved: 'فيه تغييرات لسه ما اتحفظتش',
    allSaved: 'كل حاجة محفوظة',
    jumpTo: 'روح لـ',
    slotLogo: 'الشعار',
    slotLogoHint: 'اللوجو المكتوب. نسخة الغامق بتتحط على الأرضيات الغامقة.',
    slotMark: 'الصورة اللي فوق',
    slotMarkHint:
      'الدايرة جنب الاسم في أعلى كل صفحة، وفي لوحة الأدمن، وصورة المساعد في الشات. مربعة والوش في النص.',
    slotFavicon: 'أيقونة الموقع',
    slotFaviconHint: 'في تبويب المتصفح. نسخة الغامق بتظهر لو المتصفح نفسه على الوضع الغامق.',
    slotTrackEssentials: 'بوستر التأسيس',
    slotTrackEssentialsHint: 'أول كارت في قسم السنين في الصفحة الرئيسية.',
    slotTrackYear1: 'بوستر أولى ثانوي',
    slotTrackYear1Hint: 'كارت أولى ثانوي في الصفحة الرئيسية وفي صفحة التدريب.',
    slotTrackYear2: 'بوستر تانية ثانوي',
    slotTrackYear2Hint: 'كارت تانية ثانوي في الصفحة الرئيسية وفي صفحة التدريب.',
    slotHonorHost: 'صورة لوحة الشرف',
    slotHonorHostHint: 'جنب «ألف مبروك للأوائل» في صفحة لوحة الشرف. صورة واقفة ٤:٥.',
    slotPracticeGuide: 'صورة التدريب',
    slotPracticeGuideHint: 'الصورة الكبيرة في صفحة التدريب وفي دعوة التدريب على الصفحة الرئيسية. عريضة ١٦:٩.',
    slotCourseCover: 'صورة الكورسات الافتراضية',
    slotCourseCoverHint:
      'بتظهر ورا رسمة المادة في أي كورس ملوش غلاف، متلوّنة بلون المادة — فالكورسات تفضل شبه بعض في الروح ومختلفة في اللون.',
    slotAppIcon: 'أيقونة الأبلكيشن',
    slotAppIconHint: 'اللي بتظهر على شاشة الموبايل لما الطالب يضيف المنصة للشاشة الرئيسية. مربعة، ٥١٢ بكسل على الأقل.',
    slotSignature: 'توقيعك',
    slotSignatureHint:
      'بيتحط على الشهادات مكان الاسم المكتوب. الفاتح (حبر غامق) لشهادة الامتحان، والغامق (حبر فاتح) لشهادة الوحدة. ارفعه PNG من غير خلفية.',
    imagesGroupDocuments: 'الشهادات',
    /** `{w}`×`{h}` — the chosen file's real size. */
    appIconTooSmall: 'الصورة دي {w}×{h} — الموبايل محتاجها مربعة و٥١٢ بكسل على الأقل، وإلا هتطلع مشوّشة أو مقصوصة.',
    seoPagesTitle: 'صورة المشاركة لكل صفحة',
    seoPagesHint:
      'لما حد يبعت لينك الصفحة دي على واتساب أو فيسبوك، دي الصورة اللي بتطلع. لو فاضية بتطلع «صورة المشاركة» العامة اللي فوق.',
    seoPageCourses: 'الكورسات',
    seoPageBooks: 'الكتب',
    seoPageAbout: 'عن المدرّس',
    seoPageHonorBoard: 'لوحة الشرف',
    seoPagePractice: 'التدريب',
    seoPageNews: 'الأخبار',
    seoPageLinks: 'كل اللينكات',
    seoPageSubscribe: 'الاشتراك',
    navLook: 'الألوان',
    navImages: 'الصور',
    navSeo: 'جوجل والمشاركة',
    navContact: 'التواصل',
    navShipping: 'الشحن',
    ogImage: 'صورة المشاركة',
    assetNone: 'بدون',
    seoTitleHint: 'حتى 70 حرف — بيظهر في تبويب المتصفح ونتائج البحث',
    seoDescriptionHint: 'حتى 160 حرف — الوصف اللي بيظهر تحت العنوان في نتائج البحث',
    phoneHint: 'بصيغة دولية، يعني +20 وبعدها الرقم',
    urlHttpsOnly: 'لازم يبدأ بـ https://',
    /**
     * The two payment destinations. Both are on the form again — checkout asks
     * the student which rail they want, so both numbers are live.
     *
     * ⚠️ They are DIFFERENT numbers and the hints say so. The wallet number and
     * the InstaPay address are not interchangeable, and a student who picks one
     * and is shown the other sends money to a rail nothing is reconciling.
     */
    instapay: 'رقم إنستاباي',
    instapayHint:
      'الرقم اللي الطلبة هيحوّلوا عليه لما يختاروا إنستاباي — اشتراكات الكورسات وطلبات الكتب. بصيغة دولية زي رقم الهاتف فوق.',
    vodafoneCash: 'رقم فودافون كاش',
    vodafoneCashHint:
      'رقم محفظة فودافون كاش — غير رقم إنستاباي. سيبه فاضي لو مش عايز تستقبل على فودافون كاش، والاختيار ده هيتقفل قدام الطالب.',
    accentPreviewLabel: 'معاينة اللون',
    /** The seventh option in the accent picker: this instructor's own hue. */
    accentCustom: 'لون خاص',
    /**
     * WHICH landing page renders — the picker that sits above the shape one.
     *
     * The two labels have to be told apart at a glance by someone who has read
     * neither docblock, so «نسخة» (which page) and «شكل» (how that page is
     * arranged) carry the whole distinction. The hint spends its one line
     * saying the thing an instructor would otherwise discover the slow way:
     * that the shape picker underneath does nothing unless they are on
     * «كلاسيك» — on «الترمينال» or «اللوح» it is a control that silently
     * changes nothing, which reads as a broken setting rather than an
     * inapplicable one.
     */
    landingPreset: 'نسخة الصفحة الرئيسية',
    landingPresetHint:
      'دي صفحة رئيسية تانية خالص، مش نفس الصفحة بلون مختلف. «شكل الصفحة الرئيسية» اللي تحت بيشتغل مع «كلاسيك» بس.',
    landingPresetClassic: 'كلاسيك',
    landingPresetClassicHint: 'الصفحة الشغالة دلوقتي زي ما هي بالظبط — شاشة أولى غامقة وكروت.',
    landingPresetNeon: 'الترمينال',
    landingPresetNeonHint: 'صفحة غامقة على طول، ما بتفتحش مع الوضع الفاتح، بخط كمبيوتر وسطور مضيّة.',
    landingPresetBoard: 'اللوح',
    landingPresetBoardHint: 'بلوكات لون صريحة ورا بعض، الكلام كله في النص، ألوان فاقعة وخط كبير.',
    landingPresetStudio: 'الاستوديو',
    landingPresetStudioHint: 'صفحة فاتحة، صورتك فيها كبيرة من أول الشاشة، وكود حقيقي جنبها.',
    landingPresetRuqaa: 'الرقعة',
    landingPresetRuqaaHint: 'عناوين بخط الرقعة، وزخرفة ذهبي على لون المنصة، والصفوف على شكل أقواس.',
    landingPresetKurrasa: 'الكرّاسة',
    landingPresetKurrasaHint: 'ورق مسطّر وخط إيد، والصفوف ورق لاصق ملوّن — مناسبة للإعدادي.',
    landingPresetTaif: 'الطيف',
    landingPresetTaifHint: 'بلوكات ألوان كبيرة وخلفية لونها بيتحرّك بهدوء، وخط عريض حديث.',
    landingPresetSabboora: 'السبّورة',
    landingPresetSabbooraHint: 'سبّورة طباشير، والعنوان بيتكتب بالطباشير أول ما الصفحة تفتح.',
    landingPresetRihla: 'الرحلة',
    landingPresetRihlaHint: 'خريطة طريق: الصفوف محطات على طريق بيترسم من أول صف لآخر صف.',
    landingPresetNujoom: 'النجوم',
    landingPresetNujoomHint: 'سما بالليل ونجوم بتلمع، والصفوف نجوم متوصّلة ببعض زي كوكبة.',
    /** لوحة القارئ مش من صلاحيته — مش «فاضية». اللي بيقراها المدرّس نفسه. */
    panelForbidden: 'القسم ده مش مفتوح لحسابك',
    panelForbiddenHint: 'الصلاحية دي بتتمنح من إعدادات الصلاحيات.',
    /** أجهزة الطالب في صفحته عند الأدمن — مش «أجهزتي»، دي بتاعت حد تاني. */
    studentDevices: 'الأجهزة المفتوحة',
    /** `{devices}` — «جهازين»، «٣ أجهزة»: the account's ACTUAL limit, its
     *  own override or the default, never a number written into the sentence. */
    studentDevicesLimit: 'الحساب مسموح له بـ{devices}.',
    studentDevicesHint: 'تقدر تسجّل خروجه من أي جهاز عشان المكان يفضى، والطالب نفسه يقدر يعمل كده من «أجهزتي».',
    studentDevicesEmpty: 'مفيش أجهزة مفتوحة دلوقتي.',
    /** Arabic counts the three shapes differently — one, a dual, and a plural
     *  that takes the number. `{n}` is already in Arabic-Indic digits. */
    studentDevicesOne: 'جهاز واحد',
    studentDevicesTwo: 'جهازين',
    studentDevicesMany: '{n} أجهزة',
    studentDevicesSignOut: 'سجّل خروج',
    studentDevicesSignOutAll: 'سجّل خروج من كل الأجهزة',
    /** The confirm, inline under the row — `{device}` is the row's own name. */
    studentDevicesSignOutAsk: 'نسجّل خروج الحساب من «{device}»؟ هيحتاج يدخل تاني على الجهاز ده، والمكان بيفضى على طول.',
    studentDevicesSignOutAllAsk: 'نسجّل خروج الحساب من كل الأجهزة؟ هيحتاج يدخل تاني على أي جهاز.',
    studentDevicesSignOutYes: 'أيوه، سجّل خروج',
    studentDevicesSignOutFailed: 'مقدرناش نسجّل الخروج — جرّب تاني.',
    /** 404 on a single device: it was signed out between the page load and the
     *  press (by the student, or another tab). Nothing to do but refresh. */
    studentDevicesSignOutGone: 'الجهاز ده اتقفل خلاص.',
    studentDevicesLimitLabel: 'عدد الأجهزة المسموح بيها',
    /** `{devices}` — the platform default, spelled like the line above it. */
    studentDevicesLimitDefault: 'الافتراضي ({devices})',
    studentDevicesLimitSave: 'احفظ الحد',
    studentDevicesLimitSaved: 'اتحفظ.',
    studentDevicesLimitFailed: 'مقدرناش نحفظ الحد — جرّب تاني.',
    /** `refuseIfOutranked` — the account is staff with more than the reader. */
    studentDevicesOutranked: 'الحساب ده معاه صلاحيات إنت مش معاك، فمينفعش تغيّر أجهزته.',
    /** The landing page's shape — a different page, not the same page recoloured. */
    landingLayout: 'شكل الصفحة الرئيسية',
    landingLayoutHint:
      'ده شكل الصفحة نفسها مش لونها — طول أول شاشة، والعناوين في النص ولا على الجنب، والمحتوى في كروت ولا بين خطوط. اللون بيتظبط فوق ومستقل عن ده تمامًا.',
    landingLayoutClassic: 'كلاسيك',
    landingLayoutClassicHint: 'شاشة أولى كاملة غامقة، الكلام على الجنب، المحتوى في كروت بارزة.',
    landingLayoutEditorial: 'مقالي',
    landingLayoutEditorialHint: 'من غير شاشة غامقة. عناوين كبيرة في النص، وأقسام مفصولة بخطوط رفيعة بدل الكروت.',
    landingLayoutCompact: 'مضغوط',
    landingLayoutCompactHint: 'شاشة أولى قصيرة والكلام في النص، وأقسام أكتف وكروت بحدود واضحة.',
    portraitMotion: 'حركة صورة المدرّس',
    portraitMotionHint: 'في شكل «الاستوديو»: الصورة اللي في أول الصفحة تفضل ثابتة، ولا تتحرك حركة هادية طالعة نازلة.',
    portraitMotionStill: 'ثابتة',
    portraitMotionFloat: 'بتتحرك',
    accentHue: 'درجة اللون',
    accentHueHint:
      'حرّك الشريط لحد ما توصل للون بتاعك. السكيمة كلها بتتولّد منه — الأزرار والخلفيات والنص — والدرجات القريبة من لون «إجابة صح» أو «إجابة غلط» مرفوضة عشان الطالب مايتلخبطش.',

    /**
     * The four channels the site footer renders that the dashboard could not
     * reach. Two of them (`whatsappChannel`, `facebookGroup`) shipped as bare
     * platform roots — `https://wa.me/` and `https://www.facebook.com/groups/`
     * — so every student who tapped them landed on WhatsApp's or Facebook's
     * own front page. See `ContactSchema`.
     */
    instagram: 'إنستجرام',
    tiktok: 'تيك توك',
    whatsappChannel: 'قناة واتساب',
    whatsappChannelHint: 'لينك القناة نفسها، مش رقم',
    /**
     * A third WhatsApp field, and the three are genuinely different things —
     * a number, a broadcast channel, and a group students can talk in. This is
     * the one «رسايل م. أيمن» invites students into, and it does NOT fall back
     * to the channel: a message promising «جروب الواتساب مستنيك» over a
     * read-only channel is a promise the link cannot keep.
     */
    whatsappGroup: 'جروب واتساب للطلبة',
    whatsappGroupHint: 'لينك الجروب — ده اللي بيتبعت للطلبة في رسايلك. سيبه فاضي والدعوة مش هتتبعت أصلاً.',
    facebookGroup: 'جروب فيسبوك',
    facebookGroupHint: 'لينك الجروب اللي الطلبة بيتجمعوا فيه',

    /**
     * `<AssetPicker>` — the settings-side image field.
     *
     * It replaced a bare `<select>` of filenames, which is why «معاينة» is
     * worth naming at all: choosing `IMG_4821.webp` from a dropdown and
     * pressing save told an admin nothing about what they had just put in the
     * browser tab.
     */
    assetPreviewAlt: 'معاينة الصورة المختارة',
    assetChooseExisting: 'من المكتبة',
    assetUploadNew: 'رفع صورة جديدة',
    assetMissing: 'الصورة المختارة مش موجودة — يمكن اتمسحت',
  },
  /**
   * `/admin/outreach` — «رسايل م. أيمن».
   *
   * The screen answers three questions in this order, and the order is the
   * design: what went out under my name (the log), does it read like me (the
   * preview), and do I want it to keep happening (the switches). A settings
   * page that led with the switches would be asking him to configure something
   * he has never seen.
   */
  /* ── أسئلة المساعد ────────────────────────────────────────────────────
   *
   * The screen that turns the chat from a black box into a source of work:
   * every question a student typed, and a flag on the ones المساعد could not
   * answer. Each of those is a missing entry in `copy.assistant.knowledge`,
   * already phrased the way the next student will phrase it.
   *
   * Same gender rule as everywhere else — nothing here is second person, so
   * nothing here has to guess who is reading it.
   */
  /** The two tabs over «صندوق الوارد» — see `InboxTabs`. */
  inboxTabs: {
    ariaLabel: 'أقسام صندوق الوارد',
    tabConversations: 'المحادثات',
    /** «أسئلة الطلبة» kept its name; only its home changed. Calling it
     *  something new here would read as a different feature. */
    tabQuestions: 'أسئلة الطلبة',
  },

  assistantQuestions: {
    filterLabel: 'اعرض',
    /** New UI over a capability the endpoint always had — `q` was accepted by
     *  the API and read from the URL, and nothing on screen could set it. */
    searchLabel: 'دوّر في الأسئلة',
    searchSubmit: 'دوّر',
    /** Over the answer bubble. المساعد is not him, and an unlabelled bubble on
     *  the answer side reads as something he wrote — on the exact screen whose
     *  job is deciding whether to step in himself. */
    answeredByAssistant: 'رد المساعد',
    eyebrow: 'المساعد',
    title: 'أسئلة الطلبة',
    lead: 'كل سؤال اتكتب في الشات، والرد اللي راح عليه. اللي عليه علامة معناه إن المساعد وقف قدامه — ودي أهم صف في الصفحة.',
    empty: 'لسه محدش سأل حاجة.',
    emptyFiltered: 'مفيش سؤال وقف قدام المساعد في الفترة دي.',
    /** The one filter, and the actionable one. */
    filterAll: 'كل الأسئلة',
    filterEscalated: 'اللي وقف قدامه',
    searchPlaceholder: 'دوّر في الأسئلة…',
    /** Column headings. */
    question: 'السؤال',
    answer: 'الرد',
    student: 'الطالب',
    askedAt: 'إمتى',
    /** A visitor who was never signed in. Not a name, and not «مجهول» either —
     *  the honest word is that there was no account, not that we lost one. */
    visitor: 'زائر من غير حساب',
    /** The badge on a row المساعد handed over. */
    escalated: 'محتاج أيمن',
    /**
     * Which model answered. A page of «من الكلام المكتوب» means the keys ran
     * out — a different problem from «الردود وحشة», and the only column that
     * tells them apart.
     */
    byModel: 'رد بالذكاء الاصطناعي',
    byScript: 'من الكلام المكتوب',
    /** Under the title, said once. */
    retention: 'الأسئلة بتتشال لوحدها بعد ٩٠ يوم.',

    // ── هل ده اتحول لمحادثة؟ ─────────────────────────────────────────
    // البادج التاني على صف «محتاج أيمن»: مش بس إن المساعد وقف قدامه، لكن هل
    // حد كلّم الطالب ده فعلاً ولا لأ. ده اللي بيمنع سؤال يضيع من غير ما حد
    // يشوفه.
    /** A signed-in student, escalated, and no conversation ever opened. */
    needsAttention: 'لسه محدش كلّمه',
    /** A signed-in student who has (or has had) a real conversation. */
    hasConversation: 'اتحول لمحادثة',
    /** A visitor with no account — there is no way to reach them again. */
    guestUnreachable: 'زائر — مفيش طريقة نلاقيه تاني',
    openConversation: 'افتح المحادثة',

    // ── نافذة التفاصيل: باقي أسئلة نفس الزيارة ───────────────────────
    detailTitle: 'السؤال ده',
    siblingsTitle: 'باقي اللي سأله في نفس الوقت تقريبًا',
    siblingsEmpty: 'ده السؤال الوحيد منه في الفترة دي.',
    siblingsGuestNote: 'زائر من غير حساب — مينفعش نربط أسئلته ببعض.',
  },

  outreach: {
    eyebrow: 'رسايلك',
    title: 'رسايلي للطلبة',
    lead: 'المنصة بتبعت للطالب رسالة باسمك بعد كل امتحان، ولو كويز اتساب من غير حل، ولو درس خلص. كل رسالة بصيغة مختلفة — مفيش تكرار.',

    // ── the strip ────────────────────────────────────────────────────
    statSent: 'رسايل اتبعتت',
    statRecent: 'آخر ٣٠ يوم',
    statSeen: 'الطالب فتحها',
    statReplied: 'وصل رد',
    statRepliedHint: 'أقوى إشارة إن الرسالة وصلت فعلاً',
    /** `{date}` — the activation floor. */
    activeSince: 'المنصة بتكتب عن اللي حصل بعد {date} بس — اللي قبل كده مش هيتبعت عنه حاجة.',

    // ── the log ──────────────────────────────────────────────────────
    logTitle: 'اللي اتبعت',
    logEmpty: 'لسه مفيش رسايل اتبعتت.',
    logEmptyHint: 'أول ما طالب يخلّص كويز، هتلاقي الرسالة اللي راحتله هنا بالنص بتاعها.',
    filterAll: 'الكل',
    openThread: 'فتح المحادثة',
    seen: 'اتقرت',
    unseen: 'لسه ما اتقرتش',
    replied: 'وصل رد',
    /** Above the facts strip on a row: WHY this message said what it said. */
    whyLabel: 'اتبعتت عشان',
    /** `{quiz}` and `{score}`. */
    whyQuizResult: 'امتحان «{quiz}» بدرجة {score}٪',
    whyQuizNudge: 'درس «{lesson}» من غير حل الكويز',
    whyLessonPraise: 'درس «{lesson}» اللي مالوش كويز',
    whyWhatsappInvite: 'دعوة لجروب الواتساب',
    /** `{topics}` — the weak areas the message named. */
    whyFocus: 'ركّزت على: {topics}',
    /** `{n}` — counts, because a log row has no space for five titles. */
    whyFollowUpLessons: 'فاته {n} محاضرة',
    whyFollowUpQuizzes: 'و{n} كويز',
    /** `{course}` — the course the card in the message pointed at. */
    whySubscribeNudge: 'دعوة للاشتراك في «{course}»',
    whySubscribeNudgeCatalog: 'دعوة للاشتراك — مفيش كورس على سنته، فراح لصفحة الكورسات',

    // ── the kinds ────────────────────────────────────────────────────
    kindQuizResult: 'بعد الامتحان',
    kindQuizNudge: 'كويز ما اتحلّش',
    kindLessonPraise: 'درس خلص',
    kindWhatsappInvite: 'دعوة الجروب',
    /** The two kinds a human presses rather than a cron finding — see
     *  `MANUAL_OUTREACH_KINDS`. They appear in this log like any other,
     *  because a record of what went out in his name does not care which
     *  of the two started it. */
    kindFollowUp: 'متابعة طالب وقف',
    kindSubscribeNudge: 'دعوة اشتراك',

    // ── the preview ──────────────────────────────────────────────────
    previewTitle: 'شكل الرسايل',
    previewLead: 'دي رسايل حقيقية من نفس المولّد اللي بيبعت للطلبة — بأسماء ودرجات متخيّلة. لاحظ إن كل واحدة مكتوبة بشكل مختلف.',
    previewSample: 'نموذج {n}',

    // ── the switches ─────────────────────────────────────────────────
    settingsTitle: 'إمتى المنصة تتكلم باسمك',
    settingsLead: 'كل نوع ليه مفتاح لوحده. لو قفلت نوع، الرسايل اللي اتبعتت قبل كده بتفضل مكانها.',
    quizResult: 'رسالة بعد كل امتحان',
    quizResultHint: 'بتقوله درجته وتسمّي الأسئلة اللي غلط فيها بالموضوع بتاعها',
    quizNudge: 'تنبيه على الكويز اللي ما اتحلّش',
    quizNudgeHint: 'لو الدرس خلص والكويز اتساب',
    lessonPraise: 'كلمة بعد الدرس',
    lessonPraiseHint: 'للدروس اللي مالهاش كويز — الرسالة الوحيدة اللي مش بتطلب حاجة',
    whatsappInvite: 'دعوة قناة الواتساب',

    /* ── «شوف ورقته» — the paper behind a quiz-result message ──────────── */
    /** On the button, and deliberately not «مراجعة»: the question he asks is
     *  «هو غلط في إيه», and the button should be the answer to that. */
    reviewPaper: 'شوف ورقته — غلط في إيه',
    reviewDialogTitle: 'ورقة {student} — {quiz}',
    /** «٣ غلط من ١٢». The denominator is not optional: three wrong out of
     *  four and three out of forty are different papers. */
    reviewWrongOf: '{wrong} غلط من {total}',
    reviewScore: 'الدرجة {score} من {outOf}',
    reviewShowWrongOnly: 'الغلط بس',
    reviewShowAll: 'كل الأسئلة',
    reviewLoading: 'بجيب الورقة…',
    reviewFailed: 'مقدرناش نجيب الورقة. جرّب تاني.',
    reviewAllCorrect: 'مفيش غلط في الورقة دي.',
    reviewQuestionNumber: 'سؤال {n}',
    reviewHisAnswer: 'إجابته',
    reviewRightAnswer: 'الإجابة الصحيحة',
    reviewNoAnswer: 'مجاوبش',
    reviewExplanation: 'الشرح',
    whatsappInviteHint: 'بتتبعت للطلبة اللي لسه مضغطوش على اللينك — ومحتاجة لينك القناة في وسائل التواصل',
    nudgeAfterHours: 'يستنى قد إيه قبل التنبيه',
    nudgeAfterHoursHint: 'بالساعات، من ساعة ما يخلّص الدرس',
    groupInviteEveryDays: 'كل قد إيه يفكّره بالقناة',
    groupInviteEveryDaysHint: 'بالأيام — وبنعدّ كمان المرات اللي القناة اتذكرت فيها جوه رسالة تانية',
    maxInvitesPerStudent: 'أقصى عدد مرات نفكّره',
    maxInvitesPerStudentHint: 'على طول عمره في المنصة. وأول ما يضغط على اللينك بنبطّل نفكّره خالص.',
    maxPerStudentPerDay: 'أقصى عدد رسايل للطالب في اليوم',
    maxPerStudentPerDayHint: 'رسايل النتايج مستثناة — الطالب اللي امتحن تلات مرات يستاهل تلات ردود',
    /** The line under the whole switch block. */
    settingsNote: 'مفيش زرار «إرسال للكل» هنا، وده مقصود: كل رسالة سببها حاجة عملها الطالب نفسه.',
  },
  /**
   * `/admin/broadcast` — the instructor writes the words himself, and this is
   * the one screen where «إرسال للكل» does exist. See `outreach.settingsNote`
   * for why it does not live there, and the controller's own header for the
   * full reasoning.
   */
  broadcast: {
    eyebrow: 'رسالة مباشرة',
    title: 'رسالة للطلبة',
    lead: 'اكتب رسالة بصوتك وابعتها لطالب واحد، أو لطلبة كورس أو شهر معيّن، أو لكل الطلبة دفعة واحدة. الرسالة بتوصل في نفس مكان «رسايلي للطلبة»، وبيقدر يردّ عليها.',

    body: 'الرسالة',
    bodyPlaceholder: 'اكتب اللي عايز تقوله…',

    targetAll: 'كل الطلبة',
    targetOne: 'طالب واحد',
    /** «اللي في الكورس ومشتركوش في الشهر التالت» — one course, optionally
     *  one curriculum month, and which side of it. */
    targetCourse: 'طلبة كورس',
    courseLabel: 'الكورس',
    coursePlaceholder: 'اختار الكورس',
    noCourses: 'مفيش كورسات لسه.',
    monthLabel: 'الشهر',
    monthWhole: 'الكورس كله',
    accessLabel: 'مين بالظبط؟',
    accessAny: 'كل اللي في الكورس',
    /** Without a month: a live subscription to the course, any kind. */
    accessHas: 'اللي مشتركين دلوقتي',
    accessMissing: 'اللي مش مشتركين دلوقتي',
    /** `{month}` — the month's own title, «شهر ٣ — نوفمبر». A term or yearly
     *  subscriber counts as having it, the same way the player opens it. */
    accessHasMonth: 'اللي اشتركوا في «{month}»',
    accessMissingMonth: 'اللي ماشتركوش في «{month}»',
    paidBefore: 'بس اللي اشتركوا قبل كده في الكورس',
    paidBeforeHint: 'من غيرها الرسالة بتوصل كمان للي سجّلوا في الكورس وما دفعوش أي حاجة.',
    /** The field label when «طالب واحد» is selected. */
    targetSearchLabel: 'البريد الإلكتروني أو رقم الهاتف',
    targetSearchPlaceholder: 'ابحث بالبريد أو رقم الهاتف',
    targetSearchButton: 'دوّر',
    targetNotFound: 'مفيش طالب بالبيانات دي.',
    /** `{n}` — more than one match; the admin has to narrow it. */
    targetAmbiguous: 'فيه {n} نتيجة — اكتب بريد إلكتروني كامل عشان نحدده.',
    /** The resolved student, shown before send so a typo is caught early. */
    targetFound: 'هيوصل لـ: {name} ({email})',

    /** `{count}` — read before the confirm dialog is even pressable. */
    recipientCountAll: 'هيوصل لـ {count} طالب.',
    countLoading: 'بنحسب العدد…',

    send: 'إرسال',
    sending: 'بيتبعت…',
    sentOne: 'اتبعتت.',
    /** `{count}` — for the «كل الطلبة» path, which returns before delivery finishes. */
    sentAll: 'جاري الإرسال لـ {count} طالب.',
    sendFailed: 'الرسالة ما اتبعتتش. جرّب تاني.',

    /** The confirm dialog before an «كل الطلبة» send — the one press this
     *  screen exists to make sure is never an accident. */
    confirmTitle: 'هتبعت لكل الطلبة؟',
    /** `{course}` */
    confirmTitleCourse: 'هتبعت لطلبة «{course}»؟',
    /** `{count}` */
    confirmBody: 'الرسالة هتوصل لـ {count} طالب دلوقتي. الخطوة دي مش هترجع.',
    confirmCancel: 'رجوع',
    confirmSend: 'أيوه، ابعت',
  },

  /**
   * «متابعة الطلبة» — the two queues on `/admin/follow-up`.
   *
   * ## The wording avoids one word on purpose
   *
   * Nothing here says «متسرّب» or «مقصّر». The screen exists so somebody can
   * be ASKED what happened, and a table that has already decided the answer
   * («الطلبة المهملين») makes the message that follows it read as a telling-off
   * before a single word of it is written. «وقف» and «مشترَكش» are facts;
   * everything else is a guess the platform has not earned.
   *
   * ## «فات» and not «مشافش»
   *
   * Same rule as `copy/outreach.ts` — the subject of every sentence is the
   * lecture, never the student, because the student's gender is a thing this
   * platform never asks and «مشافش» only works on a boy.
   */
  followUp: {
    eyebrow: 'متابعة',
    title: 'متابعة الطلبة',
    lead: 'مين وقف في نص الكورس، ومين عمل حساب وما اشترَكش في أي حاجة. كل صف بيفتح سجل الطالب، وزرار واحد بيبعتله رسالة بصوتك.',

    tabStalled: 'وقفوا في نص الطريق',
    tabIdle: 'دخلوا ومشترَكوش',

    /** `{n}` — the row count on the active tab. */
    countStalled: '{n} طالب فاتتهم آخر المحاضرات أو الكويزات',
    countIdle: '{n} حساب من غير اشتراك في مكانه',

    filterCourse: 'الكورس',
    filterCourseAll: 'كل الكورسات',
    filterYear: 'السنة',
    filterYearAll: 'كل السنين',
    filterWindow: 'آخر كام محاضرة',
    /**
     * The window options, written out rather than generated.
     *
     * `آخر {n}` was the first version and it rendered «آخر 2» — a bare numeral
     * where Arabic wants the dual. Arabic counts in three shapes (one, two,
     * three-to-ten) and no `{n}` template spans them, so the five values this
     * control offers are five strings. `FOLLOW_UP_WINDOW_MAX` is 5, and the
     * page falls back to the numeral for anything this map does not name.
     */
    filterWindowOptions: {
      1: 'آخر محاضرة',
      2: 'آخر محاضرتين',
      3: 'آخر ٣ محاضرات',
      4: 'آخر ٤ محاضرات',
      5: 'آخر ٥ محاضرات',
    } as Record<number, string | undefined>,
    filterReason: 'الحالة',
    filterReasonAll: 'الكل',
    reasonNever: 'ما اشترَكش في أي كورس',
    reasonElsewhere: 'مشترك في كورس مش بتاع سنته',

    missedLessons: 'محاضرات',
    missedQuizzes: 'كويزات',

    /** `{n}` — the student's own year, on the row. */
    yearKnown: 'سنة {n}',
    /**
     * ⚠️ NOT «كل السنين», which is what this rendered at first by reusing the
     * FILTER's «all» label for a row with no year — so a student the platform
     * never asked read as one who is in every year at once. A missing answer
     * says so.
     */
    yearUnknown: 'السنة مش متسجّلة',
    /** `{n}` — the seats they DO hold, on an «elsewhere» row. «مشترك في كورس
     *  مش بتاع سنته» says the shape; this says how much of it there is, which
     *  is the difference between one stray enrolment and a student who is
     *  studying hard in the wrong place. */
    enrolledElsewhere: 'مشترك في {n} كورس',

    lastActiveNever: 'عمره ما دخل',
    /** `{days}` — «من ١٢ يوم». */
    lastActiveDays: 'من {days} يوم',
    lastActiveToday: 'النهارده',
    lastActiveYesterday: 'امبارح',

    /** The chip on a row we already wrote to. `{days}` */
    messagedAgo: 'اتبعتله من {days} يوم',
    messagedToday: 'اتبعتله النهارده',

    /** A student with no profile row — the record page has nothing to open. */
    noProfile: 'ما كمّلش التسجيل',
    /** No course matches the year/stream on file, so the message goes to the catalog. */
    noSuggestion: 'مفيش كورس على سنته — هيروح لصفحة الكورسات',

    send: 'ابعتله',
    sending: 'بيتبعت…',
    sendAll: 'ابعت للكل',

    sentOne: 'الرسالة اتبعتت.',
    /** The student caught up between the page load and the press. */
    sentNotListed: 'الطالب لحق نفسه — مبقاش في القايمة، وما اتبعتش حاجة.',
    sentDuplicate: 'الرسالة دي اتبعتت قبل كده بالظبط، فما اتبعتتش تاني.',
    sentCapped: 'الطالب ده وصل حد الرسايل اليومية، فما اتبعتش دلوقتي.',
    sendFailed: 'الرسالة ما اتبعتتش. جرّب تاني.',

    /** `{sent}` — the headline of a bulk press. */
    sentAll: 'اتبعت لـ {sent} طالب.',
    /** Appended only when any of the three is non-zero; `{skipped}` is their sum. */
    sentAllSkipped: 'واتخطّى {skipped} (اتبعتلهم قبل كده أو وصلوا الحد اليومي).',
    sentAllNone: 'ما اتبعتش لحد — كلهم اتبعتلهم قبل كده.',

    confirmTitle: 'هتبعت لكل اللي في القايمة؟',
    /** `{count}` — re-read immediately before the dialog opens. */
    confirmBody: 'الرسالة هتتكتب باسمك لـ {count} طالب، كل واحد برسالة مكتوبة على حالته. اللي اتبعتله في آخر أسبوع هيتخطّى تلقائياً.',
    /** `{max}` — the per-press ceiling. */
    confirmCap: 'أقصى عدد في الضغطة الواحدة {max}، والباقي بضغطة تانية.',
    confirmCancel: 'رجوع',
    confirmSend: 'أيوه، ابعت',

    emptyStalled: 'مفيش حد واقف — كل الطلبة لاحقين آخر المحاضرات والكويزات.',
    emptyIdle: 'مفيش حساب من غير اشتراك.',
  },
  /**
   * «الأوائل» — `/admin/leaderboard`.
   *
   * الكلام هنا للمدرّس عن طلبته، ومفيش صيغة بتفترض ولد ولا بنت: «ترتيب أي
   * طالب» مش «ترتيبه»، و«جمعوا نقط» مش «شاطرين». الأرقام نفسها اللي الطالب
   * شايفها في «ترتيبي»، والشاشة بتقول كده في أولها عشان سؤال «ليه ده الأول؟»
   * ليه إجابة واحدة.
   */
  leaderboard: {
    eyebrow: 'الترتيب',
    title: 'الأوائل',
    lead: 'ترتيب كل دفعة بالنقط — نفس الأرقام اللي كل طالب شايفها في صفحة «ترتيبي». دوّر على أي طالب واعرف ترتيبه في دفعته، وكل صف بيفتح سجل الطالب.',
    cohortsLabel: 'الدفعات',
    /** `{n}` — عدد الطلبة على التاب. */
    cohortSize: '{n} طالب',

    statSize: 'طالب في الدفعة',
    statActive: 'جمعوا نقط',
    /** `{percent}` — من الدفعة. */
    statActiveHint: '{percent}% من الدفعة',
    statAverage: 'متوسط النقط',
    statTop: 'نقط الأول',
    statPending: 'ورق مستني تصحيح',
    statPendingHint: 'النقط هتزيد أول ما يتصحح',
    statPendingNone: 'مفيش ورق مستني',

    podiumTitle: 'التلاتة الأوائل',
    podiumEmpty: 'لسه محدش في الدفعة دي جمع نقط — أول كويز يتحل هيفتح المنصة.',
    levelsTitle: 'الدفعة على المستويات',
    levelsHint: 'نفس المستوى اللي كل طالب شايفه تحت ترتيبه.',

    tableTitle: 'ترتيب الدفعة كلها',
    searchLabel: 'اعرف ترتيب طالب',
    searchPlaceholder: 'الاسم أو رقم الموبايل',
    searchSubmit: 'دوّر',
    searchClear: 'مسح البحث',
    streamLabel: 'عربي / لغات',
    streamAll: 'الكل',
    /** `{n}` — كام صف طابق البحث أو الفلتر. */
    resultsCount: '{n} طالب طابقوا البحث',
    /** نتيجة واحدة: الإجابة على «ترتيبه كام؟» في جملة. `{name}` `{rank}` `{size}` */
    foundOne: '{name} — المركز {rank} من {size} في الدفعة',
    rankNote: 'الترتيب على الدفعة كلها، مش على نتيجة البحث.',
    emptySearch: 'مفيش طالب بالاسم أو الرقم ده في الدفعة دي.',
    emptySearchHint: 'ممكن يكون في دفعة تانية — افتح سجله من «الطلبة» وهتلاقي ترتيبه فوق.',
    emptySearchCta: 'دوّر في الطلبة',
    emptyCohort: 'مفيش طلبة في الدفعة دي لسه.',
    emptyAll: 'لسه مفيش طلبة مشتركين ليهم سنة دراسية — الترتيب بيبدأ أول ما حد يشترك.',

    columnRank: 'المركز',
    columnStudent: 'الطالب',
    columnPoints: 'النقط',
    columnQuizzes: 'الكويزات',
    columnExams: 'الامتحانات',
    columnHomework: 'الواجبات',
    columnLastActive: 'آخر نشاط',
    points: 'نقطة',
    /** `{count}` كويز، `{full}` علامة كاملة. */
    quizzesHint: '{count} كويز · {full} كاملة',
    examsHint: '{count} امتحان',
    /** `{accepted}` اتقبل من `{submitted}` اتسلّم. */
    homeworkHint: '{accepted} اتقبل',
    /** `{n}` لسه ما اتسلّمش. */
    homeworkOwed: '{n} ناقص',
    pendingChip: '{n} ورقة بتتصحح',
    noneYet: '—',
    systemUnknown: 'نظامه مش متسجّل',
    systemUnknownHint: 'البروفايل ده اتعمل قبل سؤال النظام، فالطالب في «ترتيبي» بيتقارن بالسنة كلها — رقمه هناك ممكن يختلف عن هنا.',

    lastActiveNever: 'عمره ما دخل',
    lastActiveToday: 'النهارده',
    lastActiveYesterday: 'امبارح',
    /** `{days}` */
    lastActiveDays: 'من {days} يوم',
    openRecord: 'السجل',
    whatsapp: 'واتساب',

    /** `{minutes}` — عمر اللقطة. */
    computedAt: 'الترتيب بيتحسب كل ٥ دقايق — آخر تحديث من {minutes} دقيقة.',
    computedNow: 'الترتيب بيتحسب كل ٥ دقايق — لسه متحدّث دلوقتي.',
    /** `{n}` مشترك مالوش سنة في البروفايل. */
    unplaced: '{n} طالب مشترك ومالوش سنة دراسية في البروفايل، فمش داخل في أي دفعة.',

    /** شريحة صفحة الطالب. `{rank}` `{size}` */
    studentChip: 'الترتيب في الدفعة: #{rank} من {size}',
    studentChipPoints: '{points} نقطة',
    studentChipNoYear: 'من غير سنة دراسية — برّه الترتيب',
  },
  branding: {
    title: 'الهوية البصرية',
    lead: 'الألوان بتتختار من مجموعة جاهزة — مفيش كتابة ألوان بإيدك.',
    accentAmber: 'كهرماني',
    accentCyan: 'سماوي',
    accentBlue: 'أزرق',
    accentViolet: 'بنفسجي',
    accentMagenta: 'أرجواني',
    accentSlate: 'رمادي',
    radiusSharp: 'حواف حادة',
    radiusDefault: 'الافتراضي',
    radiusSoft: 'حواف ناعمة',
    preview: 'معاينة',
  },
  list: {
    searchPlaceholder: 'دور...',
    clearFilters: 'مسح الفلاتر',
    selectedCount: '{n} متحدد',
    page: 'صفحة',
    of: 'من',
    perPage: 'عدد الصفوف',
    first: 'الأولى',
    previous: 'السابقة',
    next: 'التالية',
    last: 'الأخيرة',
    noResults: 'مفيش نتائج مطابقة',
    selectAll: 'حدد الكل',
    selectRow: 'حدد الصف',
    clearSelection: 'إلغاء التحديد',
  },
  /**
   * شاشة الصلاحيات — «المساعد يقدر يعمل إيه».
   *
   * الأسماء هنا بتتعرض للمدرّس، مش للمبرمج. `payment:review` معناه «يوافق
   * على التحويلات» مش «payment review»، واللي بيقرا الشاشة بيقرر على أساس
   * الجملة دي — فلو الجملة تقنية، القرار بيبقى تخمين.
   */
  roles: {
    title: 'الفريق والصلاحيات',
    lead: 'المساعد بيقدر يعمل إيه. اللي مقفول مايشوفش الشاشة أصلًا.',

    /**
     * قسم الفريق — «مين المساعدين» و«ضيف واحد».
     *
     * شبكة الصلاحيات تحته بتجاوب «المساعد بيقدر يعمل إيه»، وماكانش فيه حتة
     * تجاوب «مين المساعدين أصلًا». السؤالين مختلفين، وde كان ناقص.
     */
    staff: {
      title: 'الفريق',
      lead: 'اللي معاهم صلاحية دخول اللوحة. الصلاحيات نفسها من الجدول اللي تحت.',
      searchLabel: 'دوّر بالاسم أو الموبايل أو الإيميل',
      searchPlaceholder: 'اكتب حرفين على الأقل',
      searching: 'بيدوّر…',
      noResults: 'مفيش حساب بالاسم ده.',
      /**
       * فشل **البحث** — مش فشل تغيير الدور.
       *
       * ⚠️ البحث كان بيطبع `failed` («مقدرناش نغيّر الدور»)، فالمدرّس كتب اسم
       * ومادسش على حاجة، وطلعله إن تغيير دور فشل. رسالة بتوصف عملية ماحصلتش
       * بتودّي التشخيص في الاتجاه الغلط — وده اللي حصل فعلًا.
       */
      searchFailed: 'مقدرناش ندوّر دلوقتي. نجرّب تاني.',
      empty: 'لسه مفيش حد في الفريق غيرك.',
      /**
       * ⚠️ مش «مفيش حد» — فشل في القراءة. `page.tsx` بيبلع أي خطأ في جلب
       * الفريق (500، مهلة، أي حاجة) بدل ما يسيب الصفحة كلها تقع، شوف
       * `staff-section.tsx`'s `loadFailed`.
       */
      loadFailed: 'مقدرناش نجيب الفريق دلوقتي. حدّث الصفحة.',
      reasonLabel: 'السبب',
      reasonPlaceholder: 'ليه بتضيفه؟',
      add: 'ضيفه للفريق',
      adding: 'بيضيف…',
      remove: 'شيله من الفريق',
      removing: 'بيشيل…',
      /**
       * السبب مطلوب في الشيل زي الإضافة بالظبط — السيرفر بيطلبه في الاتنين.
       *
       * ⚠️ زرار الشيل كان بيبعت «—» كسبب، والسيرفر بيرفض أقل من ٨ حروف، فالشيل
       * ماكانش بيشتغل ولا مرة.
       */
      removeReasonPlaceholder: 'ليه بتشيله؟',
      /**
       * «متعمل دي دروب داون ليت فيها حاجات» — the reason is a choice, not a
       * blank box. Every option is at least `STAFF_ROLE_REASON_MIN` characters
       * (the server's bound; `staff-section.test.tsx` checks it), and
       * «سبب تاني…» opens the free-text box for anything else.
       */
      reasonChoose: 'اختار السبب',
      reasonOther: 'سبب تاني…',
      reasonOtherLabel: 'اكتب السبب',
      addReasons: [
        'تصحيح الواجبات والامتحانات',
        'الرد على رسايل الطلبة',
        'رفع المحاضرات وتنظيم الكورسات',
        'متابعة الطلبة والاشتراكات',
        'تسجيل الحضور في السنتر',
      ],
      removeReasons: [
        'الشغل معانا خلص',
        'مش محتاجين صلاحيات اللوحة دلوقتي',
        'الإضافة كانت بالغلط',
      ],
      confirmRemove: 'أكّد الشيل',
      cancel: 'إلغاء',
      /** `{min}` من `STAFF_ROLE_REASON_MIN` — نفس الرقم اللي السيرفر بيقيس بيه. */
      reasonHint: 'اكتب سبب — {min} حروف على الأقل.',
      /** لو السبب وصل الأكشن أقصر من الحد — الزرار المفروض مايسمحش، بس الأكشن مابيثقش فيه. */
      reasonTooShort: 'السبب قصير — اكتب {min} حروف على الأقل.',
      /** ⚠️ رسالة نجاح بتوصف اللي حصل بالظبط: الدور اتغيّر، مش «اتحفظ». */
      added: 'اتضاف للفريق.',
      removed: 'رجع طالب.',
      failed: 'مقدرناش نغيّر الدور. نجرّب تاني.',
      /** اللي بيتعرض جنب كل اسم في الليستة. */
      roleOwner: 'مساعد',
      /** الحساب اللي إنت داخل بيه — مالوش زرار شيل. */
      you: 'إنت',
    },

    /**
     * صلاحيات **حساب** بعينه — «المساعد ده يشوف إيه».
     *
     * ## ليه ده منفصل عن جدول الرول
     *
     * الجدول اللي تحت بيفتح صلاحية لـ**كل** المساعدين. وده ماكانش بيجاوب
     * السؤال اللي الفيتشر اتطلبت عشانه: «عايز المساعد الجديد يصحّح بس، من غير
     * ما يشوف الفلوس». مفيش شكل للجدول يعمل ده — هو بيتكلم عن رول، مش عن حد.
     *
     * فالقرار بقى على الحساب نفسه: تمن أقسام، كل قسم شيك بوكس واحد، والقسم
     * ينفتح لو عايز تدخل في تفاصيله.
     */
    member: {
      /** الزرار جنب كل اسم في ليستة الفريق. */
      open: 'الصلاحيات',
      close: 'اقفل',
      /** العنوان جوّه اللوحة — بيتكتب فيه اسم المساعد. */
      title: 'صلاحيات {name}',
      lead: 'شيل العلامة عن اللي ماينفعش يشوفه. القفل بيسري على طول.',
      loading: 'بيحمّل الصلاحيات…',
      loadFailed: 'مقدرناش نجيب صلاحياته. نجرّب تاني.',
      save: 'احفظ',
      saving: 'بيحفظ…',
      saved: 'اتحفظت، وسرت على طول.',
      saveFailed: 'مقدرناش نحفظ. نجرّب تاني.',
      /**
       * عدّاد جوّه عنوان القسم — «٧ من ١٠».
       *
       * الرقم ده هو اللي بيخلّي قسم مقفول نصّه باين من بره: من غير عدّاد لازم
       * تفتح كل قسم عشان تعرف فيه حاجة مقفولة ولا لأ.
       */
      count: '{on} من {all}',
      /** كله مفتوح — مفيش داعي يفتح القسم. */
      countAll: 'كله',
      /** ولا حاجة. الحالة اللي المدرّس بيدوّر عليها لما يقفل الفلوس. */
      countNone: 'مقفول',
      /**
       * البريست — «كل حاجة إلا الفلوس».
       *
       * ⚠️ ده مش رول جديد، ده زرار بيعلّم الشيك بوكسات. رول تاني كان معناه
       * صف في `ROLE_PERMISSIONS` وميجريشن وحارس جديد، والنتيجة نفسها بالظبط.
       * والمدرّس لسه بيشوف اللي اتعلّم قبل ما يحفظ.
       */
      presetTitle: 'جاهزة',
      presetTeaching: 'مساعد تدريس — كل حاجة إلا الفلوس',
      presetTeachingHint: 'بيعلّم كل الأقسام ويقفل «الفلوس». تقدر تعدّل قبل ما تحفظ.',
      presetAll: 'افتح كل حاجة',
      /** ⚠️ بيبان بعد ما يدوس بريست وقبل ما يحفظ — القرار لسه مانزلش. */
      dirty: 'فيه تغييرات لسه ماتحفظتش.',
      /**
       * بيتعرض مكان الزرار على حساب **أدمن**.
       *
       * ⚠️ الجملة بتقول السبب مش «ممنوع»: صلاحيات الأدمن مش بتتقفل لأن
       * التحقق بيرجّع `true` قبل ما يبص على جدول القفل، مش لأن الشاشة
       * بتمنعك. «مش متاح» كانت هتخلّيه يدوّر على الزرار في مكان تاني.
       */
      adminHasEverything: 'صاحب المنصة — معاه كل حاجة',
      /**
       * «إعادة تعيين كلمة السر» — نفس فكرة `students.setPassword*` بالظبط، بس
       * على مساعد بدل طالب. الزرار ده نفسه بيبان لصاحب المنصة بس
       * (`currentUserId === founderId`) — الحارس الحقيقي على السيرفر
       * `setStaffPassword` نفسها، والزرار اللي هيظهر لمساعد تاني كان هيرجع
       * «مقدرناش» كل مرة من غير ما يعرف ليه.
       */
      resetPasswordAction: 'إعادة تعيين كلمة السر',
      resetPasswordDialogTitle: 'كلمة سر جديدة لـ{name}',
      resetPasswordNewLabel: 'كلمة السر الجديدة',
      resetPasswordConfirmLabel: 'تأكيد كلمة السر الجديدة',
      resetPasswordConfirm: 'تعيين كلمة السر',
      resetPasswordMismatch: 'كلمتا المرور مش متطابقتين',
      resetPasswordSuccess: 'اتغيّرت كلمة السر، وخرج من كل جلسة كانت شغالة.',
      resetPasswordFailed: 'مقدرناش نغيّر كلمة السر — نحاول تاني',
      /** الحارس الحقيقي في `StudentsService.setStaffPassword` — نفس نص الرفض. */
      resetPasswordNotFounder: 'إعادة تعيين كلمة سر الفريق لصاحب المنصة بس.',
      resetPasswordNotStaff: 'الحساب ده مش حساب مساعد — مينفعش نغيّر كلمة سره من هنا.',
    },
    baselineTitle: 'معاه دايمًا',
    baselineHint: 'ده أساس الرول، مكتوب في الكود ومش بيتقفل من هنا.',
    grantableTitle: 'تقدر تفتحله',
    save: 'احفظ الصلاحيات',
    saving: 'بيحفظ…',
    saved: 'اتحفظت.',
    saveFailed: 'مقدرناش نحفظ الصلاحيات. نجرّب تاني.',
    empty: 'مفيش صلاحيات زيادة تتفتح للرول ده.',
    /** أسماء الموارد — العنوان فوق كل مجموعة. */
    group: {
      'course': 'الكورسات',
      'profile': 'البروفايل',
      'section': 'الوحدات',
      'lesson': 'المحاضرات',
      'enrollment': 'التسجيل',
      'progress': 'التقدّم',
      'question': 'بنك الأسئلة',
      'quiz': 'الكويزات',
      'attempt': 'المحاولات',
      'analytics': 'التحليلات',
      'admin': 'دخول اللوحة',
      'settings': 'الإعدادات',
      'flags': 'فلاجات الميزات',
      'nav': 'القوايم',
      'home': 'الصفحة الرئيسية',
      'media': 'مكتبة الوسائط',
      'taxonomy': 'التصنيف',
      'student': 'الطلبة',
      'audit': 'سجل التدقيق',
      'conversation': 'المحادثات',
      'outreach': 'التواصل',
      'news': 'نيوز',
      'diagnostics': 'التشخيص',
      'marketing': 'التسويق',
      'payment': 'المدفوعات',
      'book-order': 'طلبات الكتب',
      'book': 'الكتب',
      'expense': 'المصروفات',
      'center': 'السناتر',
      'homework': 'الواجبات',
      'role': 'الصلاحيات',
      'honor': 'لوحة الشرف',
      'design': 'ستوديو التصميم',
      'montage': 'المونتاج',
      /* كانت ناقصة، فالشيب بتاعها كان بيطلع `staff · manage` بالإنجليزي وسط
         الشيبس العربي في «معاه دايمًا». */
      'staff': 'الفريق',
    },
    /** الأفعال، جنب اسم المجموعة. */
    action: {
      'read': 'يشوف',
      'create': 'يضيف',
      'update': 'يعدّل',
      'publish': 'ينشر',
      'delete': 'يمسح',
      'write': 'يعدّل',
      'reorder': 'يرتّب',
      'attempt': 'يدخل',
      'grade': 'يصحّح',
      'unlock': 'يفتح',
      'access': 'يدخل',
      'read-admin': 'يشوف (لوحة)',
      'role-change': 'يغيّر الرول',
      'ban': 'يحظر',
      'set-password': 'يغيّر الباسورد',
      'reply': 'يرد',
      'close': 'يقفل',
      'resolve': 'يحل',
      'send': 'يبعت',
      'device': 'الأجهزة',
      'submit': 'يقدّم',
      'review': 'يراجع',
      'ship': 'يشحن',
      'grant': 'يمنح',
      'attendance': 'يسجّل الحضور',
      'manage': 'يدير',
    },
  },

  students: {
    /* ── المحادثة على ملف الطالب ─────────────────────────────────────────
     *
     * «يبقى في البروفايل يبقى في محادثة أقدر أكلمها». الوصول للطالب من ملفه
     * كان يعني تقرا رقمه وتفتح واتساب؛ ده القناة بتاعة المنصة نفسها — الطالب
     * بيشوفها في نفس بانل المساعد وبيقدر يرد.
     */
    conversationTitle: 'المحادثة',
    conversationEmpty: 'مفيش محادثة مع الطالب ده لسه. أول رسالة هتفتح واحدة.',
    conversationTruncated: 'دي آخر الرسائل بس — افتح المحادثة كاملة',
    conversationOpenFull: 'المحادثة كاملة',
    conversationYou: 'إنت',
    conversationStudent: 'الطالب',
    messagePlaceholder: 'اكتب رسالتك للطالب…',
    messageSend: 'ابعت',
    messageSending: 'بيتبعت…',
    messageSent: 'اتبعتت',
    messageEmpty: 'اكتب رسالة الأول.',
    messageFailed: 'مقدرناش نبعت — نجرّب تاني',
    columnName: 'الاسم',
    columnEmail: 'البريد الإلكتروني',
    columnPhone: 'رقم الهاتف',
    columnGovernorate: 'المحافظة',
    columnYear: 'الصف',
    columnTrack: 'المسار',
    columnOnboarding: 'حالة التسجيل',
    columnCreatedAt: 'تاريخ الانضمام',
    onboardingDone: 'اكتمل التسجيل',
    onboardingPending: 'لسه ما كملش',
    filterGovernorate: 'المحافظة',
    filterYear: 'الصف',
    filterTrack: 'المسار',
    detailTitle: 'بيانات الطالب',
  /**
   * The panel that opens a closed course for one student — the key to
   * `Course.requiresGrant`. Worded around OPENING rather than around paying,
   * because nothing here charges anybody.
   */
  courseAccess: 'الكورسات المقفولة',
  courseAccessLead: 'الكورسات اللي قافلها بتتفتح للطالب من هنا.',
  courseAccessEmpty: 'الطالب ده مافتحتلوش أي كورس مقفول.',
  grantCourse: 'فتح كورس',
  grantOpen: 'فتح',
  grantLive: 'مفتوح',
  grantRevoked: 'اتقفل',
  revokeGrant: 'اقفله',
  noClosedCourses: 'مفيش كورسات مقفولة أصلاً.',
  allClosedGranted: 'كل الكورسات المقفولة مفتوحة للطالب ده.',

  /**
   * الاشتراكات في الكورسات المدفوعة — a DIFFERENT panel from
   * `courseAccess` above, worded around it explicitly so the two are never
   * confused: that one opens a closed door with no plan, price or expiry at
   * all; this one is the paid-subscription system itself, entered from the
   * admin side. Same plans and prices the real subscribe flow offers, same
   * `AccessGrant`/`Enrollment` state a genuine approval produces.
   */
  subscriptionsTitle: 'اشتراكات الكورسات المدفوعة',
  subscriptionsLead:
    'اشترك الطالب في كورس مدفوع من هنا — بنفس الباقات والأسعار اللي شايفها في صفحة الكورس، وبيتفعّل على طول زي ما لو دفع إنستاباي وتمت الموافقة عليه.',
  subscriptionsEmpty: 'الطالب ده مالوش أي اشتراك مدفوع لسه.',
  noPricedCourses: 'مفيش كورسات مدفوعة أصلاً.',
  subscribeButton: 'اشتراك جديد',
  subscribeDialogTitle: 'اشتراك جديد',
  subscribeCourseLabel: 'الكورس',
  subscribePlanLabel: 'الباقة',
  /** The radio option's own label — a generic "ترم" before any specific term
   *  is chosen. The picker just below it (`subscribeTermLabel`) is where the
   *  admin says WHICH one. */
  subscribePlanTermLabel: 'ترم',
  subscribeTermLabel: 'الترم',
  /** The month picker on the manual-subscribe dialog — «شهري» on a course
   *  that sells by curriculum month. Multi-select, same as checkout, and it
   *  offers CLOSED months too: this dialog is the admin override. */
  subscribeMonthsLabel: 'الشهور',
  subscribeMonthsHint: 'اختار الشهور اللي التحويل ده دفع تمنها.',
  subscribeMonthClosedBadge: 'مقفول للاشتراك',
  subscribeMonthsRequired: 'لازم شهر واحد على الأقل',
  /** Offered even for a CLOSED term — the admin override, see
   *  `SubscribableTerm`'s own doc. */
  subscribeTermClosedBadge: 'مقفول',
  subscribeFreeLabel: 'مجاني (منحة/تعويض)',
  subscribeFreeHint: 'هيتفعّل بنفس مدة الباقة، بس مش هيتحسب ضمن الإيرادات في صفحة «الاشتراكات والإيرادات».',
  subscribePaidLabel: 'مدفوع',
  /** `{amount}` — the plan's own price, never admin-typed. */
  subscribeAmountLabel: 'المبلغ: {amount} ج',
  /** `{amount}` — same price as the label above; the checkbox that stands in
   *  for "typing" a confirmation without inventing a free-text price field. */
  subscribeConfirmPaid: 'أأكد إن مبلغ {amount} ج اتحول للكورس ده',
  subscribeScreenshotLabel: 'صورة التحويل (اختياري)',
  subscribeScreenshotHint: 'لو معاك صورة التحويل من واتساب ممكن ترفعها هنا — مش شرط.',
  /** `{date}` — the course's CURRENT expiry, shown when the selected course
   *  already has a live subscription: submitting extends it rather than
   *  replacing it, same as a real renewal. */
  subscribeAlreadyActive: 'الطالب مشترك في الكورس ده لحد {date} بالفعل — الاشتراك ده هيتضاف فوق المتبقي.',
  /** The term counterpart — no date to extend, a term grant is open-ended
   *  until an admin closes the term. */
  subscribeAlreadyActiveTerm: 'الطالب مشترك في الترم ده بالفعل.',
  subscribeSubmit: 'تسجيل الاشتراك',
  subscribeSubmitting: 'بيتسجّل…',
  subscribeUploadFailed: 'مقدرناش نرفع الصورة — نحاول تاني',
  subscribeFailed: 'مقدرناش نسجل الاشتراك — نحاول تاني',
  subscriptionLive: 'شغّال',
  subscriptionCancelled: 'اتلغى',
  subscriptionExpired: 'خلص',
  subscriptionFreeBadge: 'مجاني',
  cancelSubscription: 'إلغاء الاشتراك',
  cancelSubscriptionDialogTitle: 'إلغاء الاشتراك',
  cancelSubscriptionBody:
    'الطالب مش هيقدر يفتح الكورس ده تاني لحد ما يشترك من جديد. الفلوس اللي اتدفعت مش بترجع من هنا — ده بس بيقفل الوصول.',
  cancelSubscriptionConfirm: 'إلغاء الاشتراك',
    /** إجباري — نفس قاعدة شاشة الفلوس. الإلغاء من صفحة الطالب كان بيتم من
     *  غير أي سبب مكتوب، يعني صف ملغي في الداتابيز ومحدش يعرف ليه بعد شهرين. */
    cancelReasonLabel: 'السبب',
    /** مقفول افتراضيًا: قطع الوصول حاجة، ورجوع الفلوس حاجة تانية. */
    cancelRefundAsk: 'رجّعتله فلوسه؟',
    cancelRefundLabel: 'المبلغ اللي رجع (بالجنيه)',
    /** `{max}` — اللي الاشتراك ده جمعه. السقف الحقيقي على السيرفر؛ ده تلميح. */
    cancelRefundMax: 'أكبر مبلغ: {max} جنيه',
  cancelSubscriptionFailed: 'مقدرناش نلغي الاشتراك — نحاول تاني',

  /* ── سجل الحساب ──────────────────────────────────────────────────────
   *
   * «عايز في بروفايل الشخص اللي اتعمل، أبقى عارف كل حاجة: أنا عملته ولا هو
   * اشترك؟» — the panel that answers it, and the reason it is worded around
   * WHO rather than around what.
   *
   * The two panels above it both hide hand-issued access (`source: 'purchase'`
   * filters, see `StudentHistoryService`), so «مافيش اشتراكات» on this page
   * has never meant «مادفعش» — it meant «مادفعش من خلال الموقع». This is
   * where that difference becomes readable.
   */
  /** The list filter — «مين اللي مسجّلهم مجاني؟». */
  filterStream: 'عربي / لغات',
  /** Beside the title: how many rows the CURRENT filter holds, not the page. */
  matchingCount: '{n} طالب',
  /** «حفظ في جهات الاتصال» — the filtered list as a .vcf for the phone. */
  saveContacts: 'حفظ في جهات الاتصال',
  saveContactsBusy: 'بيجهّز الملف…',
  saveContactsAgain: 'نزّلهم كلهم تاني',
  saveContactsDone: 'اتجهّز ملف فيه {n} رقم جديد — افتحه وهيتضافوا لجهات الاتصال.',
  saveContactsNothingNew: 'مفيش حد جديد — الـ{n} اللي في الفلتر ده اتحفظوا قبل كده.',
  saveContactsEmpty: 'مفيش أرقام في الفلتر ده.',
  saveContactsFailed: 'الملف ماتجهّزش. جرّب تاني.',
  /** The vCard's file name, without the extension. */
  saveContactsFile: 'طلبة',
  /** «حفظ أولياء الأمور» — the same students' father and mother numbers, one
   *  card per number, named after the child. Tracked apart from the students. */
  saveParents: 'حفظ أولياء الأمور',
  saveParentsAgain: 'نزّل أولياء الأمور كلهم تاني',
  saveParentsDone: 'اتجهّز ملف فيه {n} رقم لأولياء أمور {s} من الطلبة — افتحه وهيتضافوا لجهات الاتصال.',
  saveParentsNothingNew: 'مفيش حد جديد — أولياء أمور الـ{n} اللي في الفلتر ده اتحفظوا قبل كده.',
  saveParentsEmpty: 'مفيش أرقام أولياء أمور في الفلتر ده.',
  saveParentsFile: 'أولياء-أمور',
  /** The card's name is «<label> <child's name>»; siblings sharing a number
   *  are joined on one card («والد أحمد ومنى»). */
  parentCardFather: 'والد',
  parentCardMother: 'والدة',
  /** «مش متسجّل» is a real bucket, not an absence: the onboarding question
   *  postdates a lot of these profiles, and calling them عربي would be a guess
   *  the screen has no business making. */
  streamFilterLabels: {
    general: 'عربي',
    languages: 'لغات',
    unset: 'مش متسجّل',
  },
  filterAccess: 'طريقة الدخول',
  accessFilterLabels: {
    /** History, not a live state — see `StudentListQuery.access`. Worded as
     *  «خالص» and not «مش مشترك» for exactly that reason: a student whose
     *  subscription lapsed IS unsubscribed and is NOT in this bucket. */
    never_paid: 'مدفعش خالص',
    hand_opened: 'اتفتح بالإيد',
    comped: 'اتسجّل مجاني',
    paid: 'مدفوع',
  },

  historyTitle: 'سجل الحساب',
  historyLead: 'كل اللي حصل في الحساب ده بالترتيب، ومين اللي عمله.',
  historyEmpty: 'مافيش حاجة اتسجلت على الحساب ده لسه.',
  /** `{name}` — the admin who did it. Absent when the student did it themselves. */
  historyBy: 'بواسطة {name}',
  historyByStudent: 'الطالب بنفسه',
  /** The one distinction the whole panel exists to draw. */
  historySourceAdmin: 'اتفتح بالإيد',
  historySourcePurchase: 'اشتراك مدفوع',
  historySourceAutoFree: 'تلقائي (كورسات مفتوحة)',
  /** ⚠️ A grant with no `validUntil` is spelled out, never left blank — an
   *  empty cell reads as "unknown", and this one means "forever". */
  historyNoExpiry: 'مبينتهيش',
  /** `{date}` */
  historyUntil: 'لحد {date}',
  historyFree: 'مجاني',
  historyKinds: {
    account_created: 'سجّل في المنصة',
    grant_created: 'اتفتح له كورس',
    grant_revoked: 'اتقفل عنه الكورس',
    payment_submitted: 'بعت تحويل اشتراك',
    payment_approved: 'الاشتراك اتقبل',
    payment_rejected: 'الاشتراك اترفض',
    book_order_placed: 'طلب كتاب',
    book_order_paid: 'دفع الكتاب',
    book_order_shipped: 'الكتاب اتشحن',
    book_order_delivered: 'الكتاب اتسلّم',
    book_order_rejected: 'طلب الكتاب اترفض',
    banned: 'الحساب اتحظر',
    unbanned: 'الحظر اترفع',
  },

    backToList: 'رجوع لقائمة الطلبة',
    profileSection: 'البيانات الشخصية',
    academicSection: 'البيانات الدراسية',
    fullName: 'الاسم بالكامل',
    schoolName: 'اسم المدرسة',
    fatherPhone: 'رقم هاتف ولي الأمر',
    motherPhone: 'رقم هاتف الأم',
    /* ── الاتصال ────────────────────────────────────────────────────────
     *
     * `wa.me`, never a `tel:` — there is no `tel:` anywhere in this product
     * and this is not the place to start one. Asked for by name: «تقولي
     * خيارين يكلمه واتساب يا أرن عليه. بس خليها واتساب أحسن».
     *
     * `whatsappParent` names WHOSE number it is. A row of three identical
     * green buttons under three different phone numbers is a way to send the
     * wrong person a message about their own child.
     */
    whatsapp: 'مراسلته على واتساب',
    /** Opens the same number's thread in «صندوق الوارد ← واتساب», inside the dashboard. */
    whatsappChat: 'المحادثة',
    whatsappFather: 'واتساب ولي الأمر',
    whatsappMother: 'واتساب الأم',
    schoolStream: 'المدرسة',
    /** The profiles that predate the question — not a guess, and not blank. */
    schoolStreamUnknown: 'مش متسجّل',
    /**
     * Shown where an email used to be unconditional. A blank cell reads as a
     * rendering bug; this says the student simply never gave one, which is now
     * a perfectly ordinary account rather than a broken one.
     */
    emailNotGiven: 'مادّاش إيميل',
    electiveSubject: 'المادة الاختيارية',
    /* ── صورة لوحة الشرف ──────────────────────────────────────────────────
     *
     * The label says WHERE it goes, not what it is. «الصورة الشخصية» would be
     * read as the student's avatar — which is a different column, is theirs to
     * set, and is never published. This one is the picture an instructor puts
     * on a page the whole internet can read, beside a child's name, so the
     * field has to say that out loud before anything is uploaded to it.
     */
    honorPhoto: 'صورة لوحة الشرف',
    honorPhotoHint: 'بتظهر على لوحة الشرف في الصفحة الرئيسية للناس كلها. من غير صورة بيظهر أول حرفين من الاسم.',
    memberSince: 'عضو من',
    currentRole: 'الدور الحالي',
    roleAdmin: 'مسؤول',
    /**
     * «مساعد» مش «مالك».
     *
     * الرول اسمه `owner` في الكود لأنه اتكتب للمدرّس صاحب المنصة، بس اللي
     * بيقرا القايمة دي بيختار **لحد تاني** — و«مالك» جنب «مسؤول» بيقرا كأنه
     * أقوى، وهو العكس بالظبط.
     *
     * الاسم اللي بيوصف الصلاحيات هو اللي المفروض يتعرض: بيدرّس ويصحّح ويشوف
     * طلبته، ومابيلمسش فلوس ولا بيمسح حساب.
     */
    roleOwner: 'مساعد',
    roleOwnerHint: 'بيدرّس ويصحّح ويشوف الطلبة. مابيوصلش للفلوس ولا بيمسح حسابات.',
    roleAdminHint: 'كل حاجة، من غير استثناء — الفلوس والاستردادات ومسح الحسابات وسجل التدقيق.',
    roleStudent: 'طالب',
    changeRole: 'تغيير الدور',
    roleChangeTitle: 'تغيير دور المستخدم',
    roleChangeNewRole: 'الدور الجديد',
    roleChangeReason: 'سبب التغيير',
    roleChangeReasonPlaceholder: 'وضّح سبب تغيير الدور — هيتسجل في سجل النشاط',
    roleChangeConfirm: 'تأكيد التغيير',
    roleChangeSuccess: 'اتغيّر الدور',
    roleChangeFailed: 'مقدرناش نغيّر الدور — نحاول تاني',
    roleChangeSelfError: 'مينفعش تغيّر دورك إنت',
    roleChangeLastAdminError: 'ده آخر مسؤول في المنصة — مينفعش تلغي صلاحياته',
    /** A bare 403 from the permission guard — the admin-only door, pressed by someone else. */
    roleChangeAdminOnly: 'تغيير الدور ده للمسؤول بس. المساعد بيتضاف من شاشة «الفريق والصلاحيات».',
    roleChangeAdminTarget: 'ده حساب مسؤول، ودوره مش بيتغيّر من هنا.',
    /** `refuseIfOutranked`'s founder guard — حتى لو المساعد ماسك كل الصلاحيات. */
    roleChangeFounderTarget: 'ده حساب صاحب المنصة، ومش بيتغيّر ولا يتحظر ولا يتشال من هنا.',
    roleChangeOutranked: 'الحساب ده معاه صلاحيات إنت مش معاك، فمينفعش تغيّر دوره.',
    roleChangeBeyondYou: 'مينفعش تعيّن حد بصلاحيات أكتر من صلاحياتك.',
    /**
     * Under «مساعد» on the student page, for the teacher: the role is only the
     * door; WHAT the assistant may do is set per person on the team screen.
     */
    roleOwnerPermissionsHint: 'بعد ما يبقى مساعد، حدّد هو يقدر يعمل إيه بالظبط من شاشة «الفريق والصلاحيات».',
    roleOpenTeam: 'افتح الفريق والصلاحيات',
    saveSuccess: 'اتحفظت بيانات الطالب',
    saveFailed: 'مقدرناش نحفظ — نحاول تاني',
    /** A duplicate phone or email — caught by the DB's own unique index. */
    saveConflict: 'الرقم أو الإيميل ده متسجّل بحساب تاني بالفعل',

    /* ── تعيين كلمة سر جديدة ──────────────────────────────────────────────
     *
     * NEVER «عرض كلمة السر» — passwords are Argon2id hashes and there is
     * nothing to show. The copy is deliberately explicit about that, so
     * nobody reads this control as a way to recover a forgotten password
     * rather than replace it.
     */
    setPasswordTitle: 'كلمة السر',
    setPasswordLead:
      'كلمة السر متشفّرة ومفيش طريقة نشوفها. لو الطالب نسيها، تقدر تحط له واحدة جديدة من هنا.',
    setPasswordAction: 'تعيين كلمة سر جديدة',
    setPasswordDialogTitle: 'تعيين كلمة سر جديدة',
    setPasswordNewLabel: 'كلمة السر الجديدة',
    setPasswordConfirmLabel: 'تأكيد كلمة السر الجديدة',
    setPasswordConfirm: 'تعيين كلمة السر',
    setPasswordMismatch: 'كلمتا المرور مش متطابقتين',
    setPasswordSuccess: 'اتغيّرت كلمة السر',
    setPasswordFailed: 'مقدرناش نغيّر كلمة السر — نحاول تاني',
    /** The 403 `<SetPasswordSection>` already prevents by not rendering on a
     *  non-student target — see its own note — so this only reaches someone
     *  who bypassed that. Not «نحاول تاني»: the refusal is permanent, and
     *  retrying can never change it. */
    setPasswordNotStudent: 'الحساب ده مش حساب طالب — مينفعش نغيّر كلمة سره من هنا.',

    /* ── حظر ومسح الحساب ─────────────────────────────────────────────────
     *
     * Two operations that look adjacent in the UI and are not adjacent at all
     * in consequence, which is why the copy works hard to separate them: a ban
     * is reversible and says so, a delete is not and says THAT. The confirm
     * labels are deliberately different verbs so an admin skim-reading two
     * dialogs cannot mistake one for the other.
     */
    accessTitle: 'حالة الحساب',
    accessActive: 'نشط',
    accessBanned: 'موقوف',
    /** `{date}` — when the ban was applied. */
    bannedSince: 'موقوف من {date}',
    /** `{name}` — the admin who issued it. */
    bannedBy: 'بواسطة {name}',
    bannedReasonLabel: 'سبب الإيقاف',

    ban: 'إيقاف الحساب',
    banTitle: 'إيقاف حساب الطالب',
    banBody:
      'الطالب مش هيقدر يدخل على حسابه تاني، وكل الأجهزة المفتوحة هتتقفل على طول. بياناته وتقدّمه كلهم زي ما هم، وتقدر ترجّعه في أي وقت.',
    banReason: 'سبب الإيقاف',
    banReasonPlaceholder: 'الطالب هيشوف السبب ده لما يحاول يدخل — اكتبه بوضوح',
    banConfirm: 'أوقف الحساب',
    banSuccess: 'الحساب اتوقف',
    banFailed: 'مقدرناش نوقف الحساب — نحاول تاني',
    banSelfError: 'مينفعش توقف حسابك إنت',
    banLastAdminError: 'ده آخر مسؤول نشط في المنصة — مينفعش توقفه',

    unban: 'رفع الإيقاف',
    unbanTitle: 'رفع الإيقاف عن الحساب',
    unbanBody:
      'الطالب هيقدر يدخل تاني عادي. مش هنرجّع الأجهزة اللي كانت مفتوحة — هيسجّل دخول من الأول.',
    unbanConfirm: 'رفع الإيقاف',
    unbanSuccess: 'اترفع الإيقاف',
    unbanFailed: 'مقدرناش نرفع الإيقاف — نحاول تاني',

    delete: 'مسح الحساب نهائيًا',
    deleteTitle: 'مسح الحساب نهائيًا',
    /**
     * Names what is destroyed, item by item, because "are you sure?" is not
     * information. An admin who is about to erase a year of quiz history
     * should be reading that sentence, not a generic warning.
     */
    deleteBody:
      'الحساب ده هيتمسح خالص ومش هينفع يترجع. هيتمسح معاه: تسجيل الدخول، الاشتراكات في الكورسات، كل محاولات الامتحانات وإجاباتها، والإشعارات. ولو المطلوب إيقافه بس، فيه «إيقاف الحساب» — وده بيترجع.',
    /** `{email}` — the account's own address, which the admin must retype. */
    /**
     * «رقم أو إيميل» rather than naming one: the dialog prints the exact
     * string underneath, and which of the two it is depends on the account —
     * a phone for anyone who registered after the phone became the identity,
     * an email for the older accounts and for admins. Promising «الإيميل» to
     * an operator who is then shown a phone number reads as a bug.
     */
    deleteConfirmIdentityLabel: 'رقم الحساب أو إيميله للتأكيد',
    deleteConfirmIdentityHint: 'المطلوب: {identity}',
    deleteReason: 'سبب المسح',
    deleteReasonPlaceholder: 'وضّح سبب المسح — هيتسجل في سجل النشاط قبل ما الحساب يروح',
    deleteConfirm: 'مسح نهائي',
    deleteSuccess: 'الحساب اتمسح',
    deleteFailed: 'مقدرناش نمسح الحساب — نحاول تاني',
    deleteSelfError: 'مينفعش تمسح حسابك إنت',
    deleteLastAdminError: 'ده آخر مسؤول في المنصة — مينفعش تمسحه',
    deleteEmailMismatch: 'الإيميل اللي كتبته مش مطابق للحساب ده',
    /**
     * The refusal that names WHY. `{items}` is a pre-joined Arabic list built
     * by the action from the counts the API returns, e.g. «٣ كورسات و١٢ سؤال».
     * Generic «مقدرناش نمسح» would leave the admin with nothing to do next.
     */
    deleteBlocked:
      'الحساب ده مؤلف محتوى على المنصة ({items})، فمينفعش يتمسح. انقل المحتوى لحساب تاني أو امسحه الأول، أو أوقف الحساب بدل ما تمسحه.',
    deleteBlockedCourses: '{n} كورس',
    deleteBlockedQuestions: '{n} سؤال',
    deleteBlockedNews: '{n} مقال',

    /* ── مسح مجموعة من قائمة الطلبة ──────────────────────────────────────
     *
     * The bulk dialog cannot ask for an email — twenty of them is not a
     * confirmation, it is a transcription exercise. So the information about
     * WHICH accounts moves into the dialog body (every name and email, listed)
     * and the friction becomes one typed word. The word is «مسح» and not
     * «نعم» on purpose: a yes/no dialog is the one an admin dismisses on
     * autopilot.
     */
    bulkDelete: 'مسح المحدد',
    /** `{n}` — how many rows are selected. */
    bulkDeleteTitle: 'مسح {n} حساب نهائيًا',
    bulkDeleteBody:
      'الحسابات دي هتتمسح خالص ومش هينفع ترجع. هيتمسح معاها: تسجيل الدخول، الاشتراكات في الكورسات، كل محاولات الامتحانات وإجاباتها، والإشعارات. ولو المطلوب إيقافهم بس، من صفحة الحساب فيه «إيقاف الحساب» — وده بيترجع.',
    bulkDeleteListLabel: 'الحسابات اللي هتتمسح',
    /** `{n}` — the accounts beyond the ones the dialog had room to list. */
    bulkDeleteListMore: 'و{n} حساب كمان',
    bulkDeleteConfirmLabel: 'كلمة «مسح» للتأكيد',
    /** The exact word the field above must contain. Compared, not displayed. */
    bulkDeleteConfirmWord: 'مسح',
    bulkDeleteReason: 'سبب المسح',
    bulkDeleteReasonPlaceholder: 'وضّح سبب المسح — هيتسجل في سجل النشاط لكل حساب',
    bulkDeleteConfirm: 'امسحهم نهائيًا',
    /** `{n}` — how many were actually deleted. */
    bulkDeleteSuccess: 'اتمسح {n} حساب',
    /** `{n}` — how many refused. Shown beside the success line, not instead. */
    bulkDeletePartial: '{n} حساب ما اتمسحوش — اتساب متحددين',
    bulkDeleteFailed: 'مقدرناش نمسح — نحاول تاني',
    bulkDeleteNoneDeleted: 'مفيش حساب اتمسح',
    /** Why one row refused, shown in the row list after a partial run. */
    bulkDeleteReasonSelf: 'حسابك إنت',
    bulkDeleteReasonLastAdmin: 'آخر مسؤول',
    bulkDeleteReasonAuthored: 'مؤلف محتوى',
    bulkDeleteReasonOutranked: 'صلاحياته أعلى منك',
    bulkDeleteReasonMissing: 'اتمسح قبل كده',
  },
  /**
   * «مراجعة سريعة» — `/admin/review`, the payments queue one card at a time,
   * for a phone. Behind `adminMobile`. Approve/reject reuse `payments.*`'s
   * own words and errors; only what this screen adds is here. Never a verb
   * aimed at the reader: a teacher may be a man or a woman.
   */
  review: {
    eyebrow: 'مراجعة سريعة',
    title: 'الاشتراكات المستنية',
    /** `{n}` of `{total}` — where the reader is in the queue. */
    position: '{n} من {total}',
    allPayments: 'كل المدفوعات',
    later: 'بعدين',
    /** On the big screenshot, which opens full-screen on tap. */
    zoomHint: 'اللمس بيكبّر الصورة',
    noScreenshot: 'مفيش صورة تحويل مع الطلب ده',
    doneTitle: 'خلصت كل الطلبات',
    doneHint: 'أول ما طلب جديد يوصل هيظهر هنا لوحده.',
    backToDashboard: 'لوحة التحكم',
    approved: 'اتوافق — {name}',
    rejected: 'اترفض — {name}',
    /** One tap fills the reason box; it is still editable before sending. */
    quickReasonsLabel: 'أسباب جاهزة',
    quickReasons: [
      'المبلغ في الصورة مش مطابق للباقة',
      'الصورة مش واضحة، محتاجين صورة أوضح',
      'التحويل ماوصلش لحد دلوقتي',
    ],
  },
  /**
   * «النهارده» — the band at the top of `/admin` behind `adminMobile`: the
   * night push's figures and the two ops alerts, on screen for as long as
   * they are true. Worded about the thing, never to the reader.
   */
  today: {
    title: 'النهارده',
    review: 'مراجعة الاشتراكات',
    subs: 'اشتراك النهارده',
    /** Under the count: first-timers and renewals. */
    subsSplit: '{fresh} جديد · {renewal} تجديد',
    net: 'الصافي النهارده',
    /** `{amount}` in whole pounds. */
    netValue: '{amount} ج',
    netHint: 'بعد المرتجعات',
    whatsapp: 'الواتساب',
    whatsappUp: 'شغال',
    whatsappDown: 'فاصل',
    whatsappUnreachable: 'مش بيرد',
    whatsappUpHint: 'الرقم مترابط والرسايل بتتبعت',
    whatsappDownHint: 'الرسايل واقفة لحد ما الرقم يترابط',
    videos: 'رفع الفيديوهات',
    videosOk: 'تمام',
    videosOkHint: 'مفيش فيديو فشل',
    /** `{n}` lectures whose upload gave up for good. */
    videosFailed: '{n} فشل',
    /** `{lesson}` — the newest one, named so it can be found. */
    videosFailedHint: 'آخرهم: {lesson}',
  },
  payments: {
    /* ── الفرز والفلترة ──────────────────────────────────────────────── */
    filterStatusLabel: 'الحالة',
    filterSortLabel: 'الترتيب',
    sortOldest: 'الأقدم الأول',
    sortNewest: 'الأحدث الأول',
    sortAmountDesc: 'الأغلى الأول',
    sortAmountAsc: 'الأرخص الأول',
    eyebrow: 'إنستاباي',
    title: 'المدفوعات',
    subtitle: 'طلبات اشتراك الطلبة في الكورسات المدفوعة، بانتظار المراجعة.',
    filterPending: 'قيد المراجعة',
    filterApproved: 'اتوافق عليها',
    filterRejected: 'اترفضت',
    filterAll: 'الكل',
    empty: 'مفيش طلبات دلوقتي',
    emptyHint: 'أول ما طالب يبعت طلب اشتراك، هيظهر هنا.',
    columnStudent: 'الطالب',
    columnCourse: 'الكورس',
    columnPlan: 'الباقة',
    columnAmount: 'المبلغ',
    /** Label ahead of the number the transfer was sent FROM — see the model
     *  note on `PaymentSubmission.senderPhone`. Distinct from the student's
     *  own account phone, shown unlabelled beside it, because they are
     *  often different numbers (a parent's line, for example). */
    senderPhoneLabel: 'حوّل من',
    columnStatus: 'الحالة',
    columnDate: 'التاريخ',
    planMonthly: 'شهر',
    planQuarterly: '٣ شهور',
    /** A full-year subscription — same date-based treatment as the two
     *  above, just twelve months instead of one or three. */
    planYearly: 'سنة',
    /** `{term}` — the term's own title («الترم الأول»). See `Course
     *  Term`'s model doc: an independent plan, not a replacement for the
     *  others. */
    planTerm: 'ترم — {term}',
    /**
     * `{month}` — the badge on a `scope: course_month` subscription row.
     *
     * NAMED and not just «شهري», because one payment for «شهر ٢ و٣» is two
     * grants and therefore two rows with the same date and the same amount.
     * Without the month on each of them the panel reads as the same payment
     * recorded twice.
     */
    planMonth: 'شهر — {month}',
    /**
     * صف المراجعة لما الدفعة تشتري شهور بعينها: «شهرين — شهر ٢، شهر ٣».
     *
     * `{count}` بيتكتب بالعربي (شهر / شهرين / ٣ شهور) عشان «٢ شهر» مش عربي،
     * و`{months}` أسماء الشهور زي ما المدرّس كتبها.
     *
     * ⚠️ الرقم ده هو اللي الموافقة بتتقاس عليه: ٣٠٠ جنيه صح على شهرين وغلط
     * على شهر. قبل كده الصف كان بيقول «شهر» وخلاص مهما كانوا كام.
     */
    planMonths: '{count} — {months}',
    planMonthsOne: 'شهر',
    planMonthsTwo: 'شهرين',
    planMonthsMany: '{count} شهور',
    /** `{n}` — how many approved submissions this student had before this one. */
    approvedBefore: 'دفع قبل كده {n} مرة',
    approvedBeforeNone: 'أول اشتراك ليه',
    /** `alt` on the thumbnail AND `aria-label` on the lightbox overlay —
     *  `{student}` names whose screenshot this is. */
    screenshotAlt: 'صورة تحويل {student}',
    whatsapp: 'واتساب',
    approve: 'موافقة',
    approving: 'بتوافق…',
    reject: 'رفض',
    rejectPromptTitle: 'سبب الرفض',
    rejectReasonLabel: 'السبب — هيتبعت للطالب زي ما هو',
    rejectReasonPlaceholder: 'مثلاً: المبلغ في الصورة مش مطابق للباقة',
    rejectConfirm: 'تأكيد الرفض',
    rejectCancel: 'إلغاء',
    rejecting: 'بترفض…',
    actionFailed: 'حصل خطأ، حاول تاني',
    alreadyReviewed: 'الطلب ده اتراجع قبل كده',
    /** `{n}` — the sidebar badge's `sr-only` announcement on `/admin/payments`,
     *  the same slot `assistant.inbox.badgeLabel` fills on `/admin/inbox`. */
    pendingBadgeLabel: '{n} طلب قيد المراجعة',
    /** A row `PaymentsService.adminManualSubscribe` created directly — no
     *  Vodafone Cash number to reconcile, so this fills `senderPhoneLabel`'s
     *  usual slot instead of a blank. */
    recordedManually: 'اشتراك مسجّل يدويًا',
    /** A subscription the student bought from the wallet — nothing to review,
     *  and nothing to reconcile against a transfer. */
    paidFromWallet: 'اتدفع من المحفظة',
    /** An admin-comped term — never counted as revenue. See the model note
     *  on `PaymentSubmission.isFree`. */
    freeBadge: 'مجاني',
    /* ── live — the queue redraws itself (`use-live-queue.ts`) ─────────── */
    /** The chip beside the list while the live stream is connected. */
    liveOn: 'مباشر',
    /** Its `title` — what «مباشر» promises, for whoever hovers it. */
    liveOnHint: 'الطلبات الجديدة بتظهر هنا لوحدها من غير ريفرش',
    /** On a row that arrived while the screen was open. */
    freshBadge: 'جديد',
    /** The strip above the list when rows arrive — the default order is
     *  oldest-first, so a new claim lands at the BOTTOM, out of sight. Three
     *  forms, because «١ طلب» and «٢ طلب» are not Arabic. */
    arrivedOne: 'وصل طلب جديد',
    arrivedTwo: 'وصل طلبين جداد',
    arrivedMany: 'وصل {n} طلبات جديدة',
    /** The strip's button: scrolls to the first new row. */
    arrivedShow: 'وريني',
  },
  /**
   * «التحويلات الواردة» — the ledger of money that actually landed, read off
   * the Android handset that receives the InstaPay notifications.
   *
   * A screen beside the review queue rather than a section inside it: the
   * queue answers "who is asking", this answers "what arrived". Most of the
   * time the two are joined by the sender's InstaPay address with nobody
   * reading either; what is left for a human is the residue — an address the
   * platform has not learned yet, and money nothing explains.
   */
  transfers: {
    eyebrow: 'الفلوس',
    title: 'التحويلات الواردة',
    subtitle: 'اللي وصل فعلاً على إنستاباي، ومين اتفتحله كورس بيه.',
    filterStatusLabel: 'اعرض',
    /** The default, and the only slice that needs a decision. */
    filterUnmatched: 'محتاجة مراجعة',
    filterMatched: 'اتطابقت',
    filterDismissed: 'اتقفلت',
    filterAll: 'الكل',
    empty: 'مفيش تحويلات هنا',
    emptyHint:
      'التحويلات بتوصل هنا لوحدها من تليفون الأندرويد. لو لسه مش متظبط، الصق نص الإشعار في الخانة تحت.',
    /* ── one row ────────────────────────────────────────────────────────── */
    /** Where the row came from. `manual` covers both the paste box and a row
     *  typed in by hand — from the ledger's point of view they are the same
     *  thing: a human put it there. */
    sourceNotification: 'إشعار إنستاباي',
    sourceSms: 'رسالة البنك',
    sourceManual: 'مكتوبة بالإيد',
    /** A line that was recognisably a transfer but did not parse — kept on
     *  purpose, because silence about money that arrived is the one outcome
     *  worth engineering against. */
    unreadable: 'مش مقروء',
    unreadableHint: 'وصل إشعار بس مقدرناش نقرا المبلغ منه — راجعه بنفسك.',
    /** `{student}` and `{course}` — what this transfer opened. */
    matchedTo: 'فتح {course} لـ{student}',
    /** `{student}` — a printed book paid for over the same InstaPay account.
     *  «الكتب» settle through this ledger exactly like a subscription. */
    matchedBook: 'دفع طلب كتاب لـ{student}',
    /** The same, for a guest checkout that has no account behind it. */
    matchedBookGuest: 'دفع طلب كتاب',
    /** An address the platform already knows, whose owner has nothing
     *  outstanding — money from a student who is not waiting on anything. */
    knownSenderHint: 'التحويل من {student}، بس مفيش عنده طلب مستني.',
    /** The first payment from an address nobody has claimed yet. Approving the
     *  student's own request is what teaches the platform this address. */
    unknownSenderHint: 'أول مرة نشوف العنوان ده. وافق على طلب الطالب وهنربطه بيه لوحدنا.',
    /** An `sms` row: real money, but the bank names no sender. */
    noSenderHint: 'رسالة البنك مبتقولش مين حوّل — للتأكيد بس.',
    dismiss: 'اقفلها',
    dismissedBadge: 'اتقفلت',
    actionFailed: 'مقدرناش نعمل ده دلوقتي، جرّب تاني.',
    /* ── the paste box ──────────────────────────────────────────────────── */
    pasteTitle: 'الصق نص الإشعارات',
    pasteHint:
      'لو تليفون الأندرويد مش شغّال، الصق نص إشعار إنستاباي هنا — أو النص كله مرة واحدة، وكل اللي فيه هيتقرا.',
    pastePlaceholder: 'لقد استلمت 250.00 جنيه من someone@instapay',
    pasteSubmit: 'اقرا التحويلات',
    /** `{read}` `{created}` `{matched}` `{duplicates}` `{unreadable}` — what
     *  one paste did. Every number is there because each one answers a
     *  different question the admin will ask when the total looks wrong. */
    pasteResult:
      'اتقرا {read} · جديد {created} · فتح كورسات {matched} · متكرر {duplicates} · مش مقروء {unreadable}',
    /* ── live — same treatment as the review queue beside it ───────────── */
    liveOnHint: 'التحويلات الجديدة بتظهر هنا لوحدها من غير ريفرش',
    arrivedOne: 'وصل تحويل جديد',
    arrivedTwo: 'وصل تحويلين جداد',
    arrivedMany: 'وصل {n} تحويلات جديدة',
  },
  finance: {
    eyebrow: 'الحسابات',
    title: 'الاشتراكات والإيرادات',
    subtitle: 'مين دفع، قد إيه، واشتراكه هيخلص إمتى.',
    /* ── the three tabs ─────────────────────────────────────────────────── */
    tabOverview: 'النظرة العامة',
    tabSubscriptions: 'المشتركين',
    tabExpenses: 'المصروفات',
    /** The centres' money lives at `/admin/centers/finance`; the tab is a door
     *  to it, shown only to a session holding `center:read`. */
    tabCenters: 'السناتر',
    /** The daily view lives under «التحليلات» (`/admin/analytics/money`); this
     *  tab is a door to it for a reader who comes looking from the money side,
     *  same shape as «السناتر» above. */
    tabDaily: 'يوم بيوم',
    /* ── «النظرة العامة» ────────────────────────────────────────────────── */
    overviewTitle: 'النظرة العامة',
    overviewSubtitle: 'دخل كام، صرف كام، وفضل كام.',
    /** «حمّل التقرير» — the P&L as a file. Named for the act and not for the
     *  format: he asks for «التقرير», and «XLSX» is a word that means nothing
     *  on the screen he is looking at. */
    downloadReport: 'حمّل التقرير',
    downloadReportHint: 'ملف إكسل فيه الملخص والمصروفات وشهر بشهر.',
    tileRevenueTotal: 'إجمالي الإيرادات',
    tileSubscriptionRevenue: 'إيراد الاشتراكات',
    tileExpensesTotal: 'إجمالي المصروفات',
    /** May be negative, and the tile says so rather than clamping at zero. */
    tileNet: 'صافي الربح',
    tileBookProfit: 'مكسب الكتب',

    /* ── «رجع لهم كام» ──────────────────────────────────────────────────── */
    /** All-time refunds. «رجعت» and not «مرتجعات»: he says «رجعتله فلوسه»,
     *  and the tile should read the way the act is described. */
    tileRefunds: 'فلوس رجعت',
    /** The two per-stream nets he asked for by name — «الاشتراكات هتقولي
     *  حسابها كذا، والكتب حسابها الفعلي». «صافي» rather than «إيراد» is the
     *  whole distinction: what came in, minus what went back out. */
    tileSubscriptionNet: 'صافي الاشتراكات',
    /** «شحن المحفظة» — the third stream: real money that came into wallets.
     *  A subscription paid FROM the wallet is not in «الاشتراكات» — its money
     *  is here, counted the day it arrived. */
    tileWallet: 'شحن المحفظة',
    /** `{spent}` — spent from wallets on subscriptions; `{held}` — still in
     *  students' wallets. Both already inside the tile's figure. */
    tileWalletContext: 'اتصرف منها {spent} على اشتراكات · مع الطلبة دلوقتي {held}',
    monthWallet: 'شحن المحفظة',
    tileBookNet: 'صافي الكتب',
    /** Under the two nets, only while there is anything to explain — the
     *  difference between the gross above and the net beside it. */
    netAfterRefunds: 'بعد خصم {refunds} رجعت',
    /**
     * The shipping pass-through, said out loud so «مكسب الكتب» does not have
     * to be defended. The fee is collected from the student and handed to the
     * courier; it was being counted as book profit, which credited the owner
     * with the courier's money on every single order.
     */
    shippingPassThrough: 'الشحن {amount} — بيتجمع من الطالب ويروح للمندوب، مش محسوب مكسب',
    /** Over the profit breakdown, so the subtraction is shown rather than
     *  asserted: he can check the arithmetic instead of trusting it. */
    bookProfitBreakdown: 'مبيعات الكتب {items} − تكلفة النسخ {cost} = {profit}',
    /** Once the courier's per-parcel price is set: the whole take, the copies
     *  and the parcels, so «سعر الطباعة ٩٠ والشحن ١٠٠، الباقي مكسب» is the
     *  arithmetic on screen. */
    bookProfitBreakdownCourier:
      'اللي دخل من الكتب {items} − الطباعة {cost} − الشحن {courier} = {profit}',
    /** Replaces `shippingPassThrough` once the courier price is known. */
    shippingCourier: 'الشحن: اتجمع {collected} من الطلبة، واتدفع للمندوب {courier} ({n} طرد × {per})',
    /** The «صافي الربح» tile's own one-liner. The formula is spelled out
     *  because three tiles above it are inputs to it and the reader should not
     *  have to guess which. */
    netExplained: 'كل اللي دخل − اللي رجع − المصروفات',
    /**
     * ⚠️ Why «مكسب الكتب» and «صافي الربح» do not add up, said before he
     * notices and asks. Print runs are already inside المصروفات as the month
     * they were paid; the per-copy cost is a different view of the same paper.
     * Subtracting both would count every run twice.
     */
    bookProfitNote:
      'ملحوظة: مكسب الكتب بيحسب تكلفة النسخة، والمطبعة أصلاً متسجّلة في المصروفات — عشان كده الرقمين مش بيتجمعوا على بعض.',
    /** The heading over the per-category breakdown. */
    expensesByCategory: 'المصروفات راحت فين',
    /*
     * الفلوس اللي رجعت للطلبة — تحت المصروفات، ومع ذلك **مش** واحدة منهم.
     *
     * صاحب المنصة طلبها في المصروفات، والطلب مفهوم: فلوس خرجت. بس الحساب
     * هنا `صافي الربح = (الإيرادات − الاستردادات) − المصروفات`، فحطّها في
     * `expensesTotalCents` كان هيخصمها **مرتين** — والرقم اللي المفروض يكون
     * أرض ثابتة يبقى غلط بضعف المبلغ.
     *
     * فبتتعرض جنبهم بإجمالي خاص بيها، والسطر تحتها بيقول ليه — لأن رقم بيبان
     * تحت المصروفات ومش داخل في مجموعها لازم يفسّر نفسه، وإلا يقرا كغلط.
     */
    refundsRow: 'الفلوس اللي رجعت للطلبة',
    refundsRowNote: 'مخصومة من الإيرادات خلاص — مش مضافة للمصروفات عشان ماتتحسبش مرتين.',
    /** Shown under «مكسب الكتب» when some sold titles have no unit cost — the
     *  margin is understated by exactly those, and saying so is the difference
     *  between a figure and a guess. */
    bookCostUnknown: '{n} سطر مالوش تكلفة نسخة — المكسب محسوب من غيرهم',
    /** The way OUT of the sentence above — it named a problem and pointed at
     *  nothing, so the fix («تكلفة النسخة» on the book) was a screen nobody
     *  knew to look for. */
    bookCostFix: 'حدّد تكلفة النسخة',
    monthlyTitle: 'شهر بشهر',
    monthColumn: 'الشهر',
    monthSubscriptions: 'اشتراكات',
    monthBooks: 'كتب',
    monthExpenses: 'مصروفات',
    /** The month's own refunds — landing on the date the money went back,
     *  never on the date of the sale it reverses. */
    monthRefunds: 'رجعت',
    monthNet: 'الصافي',
    monthlyEmpty: 'لسه مفيش حركة',
    /** Summary tiles. */
    tileRevenue: 'إجمالي الإيرادات',
    /**
     * «المحدد» — the strip above the table, describing the rows currently on
     * screen. Its own vocabulary, deliberately NOT reusing the tile labels: the
     * tiles are the platform's totals and this is the selection's, and one word
     * doing both jobs is how a reader stops knowing which number they are
     * looking at.
     */
    selectionTitle: 'المحدد دلوقتي',
    /** Shown only when NO filter is on, so «المحدد» does not read as a
     *  narrowing when it is showing everything. */
    selectionAll: 'كل الاشتراكات',
    /** `{n}` — rows in the table. */
    selectionSubscriptions: '{n} اشتراك',
    /**
     * `{n}` — DISTINCT students behind those rows, which is what «كام واحد
     * مشترك» actually asks. Shown beside the subscription count rather than
     * instead of it, because one person can hold two subscriptions and hiding
     * either number invites the wrong one being quoted.
     */
    selectionStudents: '{n} طالب',
    /** `{amount}` — sum of the LAST payment behind each row, which is the «آخر
     *  دفعة» column added up. NOT the all-time revenue tile, and the wording
     *  says so on purpose. */
    selectionRevenue: 'مجموع آخر دفعة {amount} ج',
    /** `{n}` — comped subscriptions in the selection. */
    selectionFree: '{n} مجاني',
    /** `{n}` — the rest. */
    selectionPaid: '{n} مدفوع',
    /** The per-course breakdown — the honest answer to «كام عربي وكام لغات»,
     *  because the streams are separate courses with «(عربي)» / «(لغات)» in
     *  their own titles. */
    selectionByCourse: 'التوزيع على الكورسات',
    /** `{subs}` `{students}` `{free}` — one course's line. */
    selectionCourseLine: '{subs} اشتراك · {students} طالب · {free} مجاني',
    /**
     * ⚠️ Shown when EVERY course in the selection carries both stream flags —
     * which is the case for 580 of 582 courses on the dev database. The «عربي /
     * لغات» dropdown then returns the identical set whichever way it is set,
     * and saying so is better than printing two equal numbers as if they were
     * an answer.
     */
    selectionStreamsIdentical:
      'كل الكورسات دي متسجّلة «عام ولغات» مع بعض، فاختيار عربي أو لغات مش هيغيّر حاجة. اقرا التوزيع على الكورسات تحت.',
    tileActive: 'اشتراكات فعالة',
    tileExpiringSoon: 'هتخلص خلال أسبوع',
    /** Labels ABOVE each dropdown. A select whose only label is its own first
     *  option loses that label the moment anything else is chosen. */
    filterStatusLabel: 'الحالة',
    filterPlanLabel: 'الباقة',
    filterStreamLabel: 'عربي / لغات',
    filterSortLabel: 'الترتيب',
    filterAll: 'الكل',
    filterActive: 'فعّال',
    filterExpiringSoon: 'هيخلص قريب',
    filterExpired: 'خلص',
    empty: 'مفيش اشتراكات مدفوعة لسه',
    emptyHint: 'أول ما طلب اشتراك يتوافق عليه، هيظهر هنا.',
    columnStudent: 'الطالب',
    columnCourse: 'الكورس',
    columnPlan: 'الباقة',
    columnAmount: 'آخر دفعة',
    columnPaidAt: 'اتدفعت في',
    columnValidUntil: 'هتخلص في',
    columnStatus: 'الحالة',
    statusActive: 'فعّال',
    statusExpiringSoon: 'هيخلص قريب',
    statusExpired: 'خلص',
    /** No `PaymentSubmission` behind the grant — should not occur for a
     *  `purchase` grant, but the join can come back empty. */
    noPayment: '—',
    /** An admin-comped term, shown in the amount column instead of a price —
     *  see the model note on `PaymentSubmission.isFree`. Never summed into
     *  `tileRevenue`. */
    freeBadge: 'مجاني',
    /** Shown in the «هتخلص في» column for a `scope: term` row instead of a
     *  date — it never expires by date, only by an admin closing the term.
     *  See `AccessGrant.validUntil`'s own note. */
    noExpiryTermOpen: 'طول ما الترم مفتوح',
    /** Shown for a `scope: course` row an admin reopened open-ended via
     *  «تعديل تواريخ الاشتراك» (`validUntil: null`) — see `editDates`'s own
     *  doc on why that is a valid, supported state for this exact column,
     *  distinct from `noExpiryTermOpen`'s term-specific wording. */
    noExpiryReopened: 'مفتوح — من غير تاريخ انتهاء',
    /** `{term}` — appended under the course title for a term-scoped row, so
     *  it reads distinctly from a whole-course subscription rather than as
     *  an unlabelled one with a missing date. */
    termLabel: 'اشتراك ترم: {term}',

    /** Filter chips. `{n}` — the count badge beside every option, from
     *  `summary.filterCounts`, so an admin can see the size of a bucket
     *  before clicking into it. */
    filterCount: '{label} ({n})',
    filterPlanAll: 'كل الباقات',
    filterPlanMonthly: 'شهري',
    filterPlanQuarterly: '٣ شهور',
    filterPlanYearly: 'سنوي',
    filterPlanTerm: 'ترم',
    /** An admin-comped subscription — orthogonal to the four plans above, so
     *  it sits in its own filter group rather than as a fifth plan value. */
    filterPlanFree: 'مجاني',
    filterYearAll: 'كل السنين',
    /** `{year}` — `Course.year`, shown as a plain number, same as every
     *  other admin screen's forced-Latin-numeral convention. */
    filterYearLabel: 'سنة {year}',
    filterStreamAll: 'كل المدارس',
    sortNewestFirst: 'الأحدث أولاً',
    sortOldestFirst: 'الأقدم أولاً',

    columnRenewals: 'التجديدات',
    /** A subscription paid exactly once — never renewed. */
    renewalCountNone: '—',
    /** `{n}` — how many times this student renewed THIS subscription (one
     *  less than how many times he paid for it in total). */
    renewalCountBadge: 'اتجدد {n} مرة',

    columnActions: 'إجراءات',
    actionEdit: 'تعديل',
    actionCancel: 'إلغاء',

    editDialogTitle: 'تعديل الاشتراك',
    editAmountSection: 'المبلغ المحصّل',
    editAmountLabel: 'المبلغ (جنيه)',
    /** «مجاني» — the same admin-comped meaning as `PaymentSubmission.isFree`
     *  everywhere else on this screen: nothing was actually collected. */
    editIsFreeLabel: 'مجاني — متحصلش فلوس',
    editAmountSave: 'حفظ المبلغ',
    editAmountSaving: 'بيتحفظ…',
    editDatesSection: 'تواريخ الاشتراك',
    /** Shown INSTEAD of the dates form for a `scope: 'term'` row — see
     *  `AdminFinanceEditDatesSchema`'s own note on why it has no calendar
     *  `validUntil` to override. */
    editDatesTermNotice: 'اشتراك الترم مالوش تاريخ انتهاء يتغير — بيتقفل لما الترم يتقفل بس.',
    editValidFromLabel: 'يبدأ في',
    editValidUntilLabel: 'ينتهي في',
    editValidUntilOpenEnded: 'من غير تاريخ انتهاء',
    editDatesSave: 'حفظ التواريخ',
    editDatesSaving: 'بيتحفظ…',
    editClose: 'قفل',
    editFailed: 'مقدرناش نحفظ — حاول تاني',

    cancelDialogTitle: 'إلغاء الاشتراك بدري',
    cancelReasonLabel: 'السبب',
    cancelReasonPlaceholder: 'مثلاً: الطالب طلب إلغاء الاشتراك',
    /** «يبقى اختياري يشوفه» — off by default; writing a reason never makes
     *  it student-visible on its own. */
    cancelShowToStudentLabel: 'يظهر السبب ده للطالب في إشعاراته',
    cancelConfirm: 'تأكيد الإلغاء',
    /* ── the money half of cancelling ─────────────────────────────────── */
    /** The switch. Phrased as the question he actually asks himself, so it is
     *  obvious that leaving it off is a real answer and not a skipped field. */
    cancelRefundLabel: 'رجعتله فلوسه؟',
    /** Why it is a separate switch — the distinction the whole feature rests
     *  on. Without this the reader assumes cancelling refunds by itself. */
    cancelRefundHint:
      'سيبه مقفول لو الفلوس فضلت معاك. اللي بيتقفل عشان غش مثلاً، فلوسه ما بترجعش وما بتتخصمش من الحسابات.',
    cancelRefundAmountLabel: 'رجعتله كام؟ (بالجنيه)',
    /** `{max}` — the cap, shown while he types instead of as a 400 after. */
    cancelRefundMax: 'أقصى مبلغ {max} ج',
    /** A subscription paid FROM the wallet: the refund goes back INTO it. */
    cancelRefundToWallet: 'الاشتراك ده اتدفع من المحفظة — المبلغ بيرجع للمحفظة، مش كاش.',
    /** The chip beside the amount, and why the amount cannot be edited. */
    walletChip: 'من المحفظة',
    editAmountWallet: 'الاشتراك ده اتدفع من المحفظة، فمبلغه هو اللي اتخصم منها. لو فيه فلوس هترجع، يبقى «إلغاء» مع استرداد وهترجع للمحفظة.',
    /** Under the amount column when money went back. `{amount}` — the total
     *  refunded against this subscription, across every payment behind it. */
    rowRefunded: 'رجع منها {amount}',
    cancelBack: 'رجوع',
    cancelCancelling: 'بيتلغي…',
    cancelFailed: 'مقدرناش نلغي — حاول تاني',
    /** Shown once a reason exists on an already-cancelled row — admin-eyes
     *  view of what was recorded, regardless of `cancelReasonVisibleToStudent`. */
    cancelReasonRecorded: 'سبب الإلغاء: {reason}',

    /** الكتاب الورقي's own revenue tile, composed alongside — never merged
     *  into — the subscription numbers above. See `BookOrdersService
     *  .adminRevenueSummary`'s own note on why this is a separate fetch. */
    bookRevenueSectionTitle: 'الكتاب الورقي — منفصل عن الاشتراكات',
    tileBookRevenue: 'إجمالي إيرادات الكتب',
    tileBookPaidCount: 'كتب مدفوعة',
  },

  /**
   * «الفلوس يوم بيوم» — `/admin/analytics/money`, and the payments timeline on
   * a student's page. Every figure on it is the API's; see
   * `packages/contracts/src/admin/finance-daily.ts` for what counts as money
   * and what «تجديد» means.
   */
  money: {
    title: 'الفلوس والاشتراكات يوم بيوم',
    lead: 'كل يوم دخل كام، مين اشترك في أنهي كورس، وكام واحد جدّد. الأيام بتوقيت القاهرة، والفلوس هي نفس فلوس «الحسابات».',
    rangeLabel: 'الفترة',
    /** The closed list of windows, as pills. */
    range7: 'آخر ٧ أيام',
    range30: 'آخر ٣٠ يوم',
    range90: 'آخر ٩٠ يوم',
    /** Suffix on every amount — the same «ج» `/admin/finance` prints. */
    currency: 'ج',
    today: 'النهارده',
    yesterday: 'امبارح',

    /* ── the tiles ──────────────────────────────────────────────────────── */
    tileToday: 'دخل النهارده',
    /** `{amount}` — yesterday's net, already formatted with its «ج». */
    tileTodayContext: 'امبارح: {amount}',
    tileWindow: 'صافي الفترة',
    /** `{amount}` — the window's net divided by its days. */
    tileWindowContext: 'في المتوسط {amount} في اليوم',
    tileNew: 'اشتراكات جديدة',
    /** `{n}` — distinct students who paid anything in the window. */
    tileNewContext: '{n} طالب دفعوا في الفترة',
    tileRenewals: 'تجديدات',
    /** `{n}` — distinct students with at least one renewal. */
    tileRenewalsContext: '{n} طالب جدّدوا',
    tileRefunds: 'فلوس رجعت',
    tileRefundsContext: 'بتتخصم في يومها، مش في يوم الدفع',
    tileBooks: 'دخل الكتب',
    /** `{n}` — paid book orders in the window. */
    tileBooksContext: '{n} طلب كتاب',
    /** «شحن المحفظة» — real money that came into wallets in the window. */
    tileWallet: 'شحن المحفظة',
    /** `{n}` — subscriptions paid FROM the wallet: not new money, counted when
     *  the wallet was topped up. */
    tileWalletContext: '{n} اشتراك اتدفع من المحفظة — فلوسه محسوبة وقت الشحن',
    /** The day row's chips. */
    dayWallet: 'محفظة',
    dayWalletPaid: 'من المحفظة {n}',
    tileNoBooks: 'الكتب مش محسوبة هنا',
    tileNoBooksContext: 'صلاحية الكتب مش معاك، فالأرقام دي اشتراكات بس.',
    /** `{n}` — comped subscriptions: real access, no money. */
    freeNote: 'واتفتح {n} اشتراك ببلاش — مش محسوبين في الفلوس.',

    /* ── the charts ─────────────────────────────────────────────────────── */
    chartIncomeTitle: 'فلوس الاشتراكات كل يوم',
    chartIncomeHint: 'كل عمود يوم، ومقسوم على الكورسات. قبل المرتجع — المرتجع والصافي في الجدول تحت.',
    chartSubsTitle: 'الاشتراكات كل يوم',
    chartSubsHint: 'جديد = أول دفعة للكورس ده من الحساب ده. تجديد = حساب دفع للكورس ده قبل كده ودفع تاني (زي الشهر الثاني بعد الأول).',
    seriesNew: 'جديد',
    seriesRenewal: 'تجديد',
    /** The fold for courses past the fourth — never a generated fifth hue. */
    otherCourses: 'كورسات تانية',
    books: 'الكتب',
    /** Tooltip total line. */
    total: 'الإجمالي',
    empty: 'مفيش ولا اشتراك مدفوع في الفترة دي.',

    /* ── per course ─────────────────────────────────────────────────────── */
    coursesTitle: 'كل كورس في الفترة',
    coursesLead: 'مين اشترك في أنهي كورس، ودفعوا كام، واشتروا أنهي شهور.',
    /** `{n}` subscriptions · `{s}` distinct students. */
    courseCounts: '{n} اشتراك · {s} طالب',
    /** `{p}` — this course's share of the window's subscription money. */
    courseShare: '{p} من فلوس الاشتراكات',
    courseNew: 'جديد {n}',
    courseRenewal: 'تجديد {n}',
    courseFree: 'ببلاش {n}',
    /** «شهر ٢ · ١٢» — what was bought, and how many times. */
    itemCount: '{label} · {n}',
    openCourse: 'افتح الكورس',

    /* ── day by day ─────────────────────────────────────────────────────── */
    daysTitle: 'يوم بيوم بالتفصيل',
    daysLead: 'دوس على أي يوم تشوف كل كورس دخّل كام فيه.',
    colDay: 'اليوم',
    colSubscriptions: 'اشتراكات',
    colSubscriptionMoney: 'فلوس الاشتراكات',
    colBooks: 'الكتب',
    colRefunds: 'رجع',
    colNet: 'الصافي',
    /** `{n}` — subscriptions that day. */
    daySubscriptions: '{n} اشتراك',
    dayNothing: 'مفيش حاجة',
    dayCourseCount: '{n} اشتراك',

    /* ── one student's payments (`/admin/students/:id`) ─────────────────── */
    studentTitle: 'الاشتراكات والفلوس',
    studentLead: 'كل دفعة اتقبلت: لأنهي كورس، اتشترى إيه، اتدفع كام وإمتى — وكانت اشتراك جديد ولا تجديد.',
    studentPaid: 'اتدفع',
    studentRefunded: 'اترجّع',
    studentNet: 'الصافي',
    studentRenewals: 'التجديدات',
    studentEmpty: 'مفيش ولا دفعة لحد دلوقتي.',
    kindNew: 'اشتراك جديد',
    /** `{n}` — which paid purchase of this course this is (2 = the first
     *  renewal), so «الدفعة رقم ٣» says plainly it is the third time. */
    kindRenewal: 'تجديد — الدفعة رقم {n} للكورس ده',
    kindFree: 'ببلاش',
    viaInstapay: 'إنستاباي — اتقبل لوحده',
    viaManual: 'اتسجّل بإيد الأدمن',
    viaReview: 'اتراجع واتقبل',
    /** Paid from the wallet — the money is on the wallet's statement, where it
     *  came in, so it is not in «اتدفع» above. */
    viaWallet: 'من المحفظة — مش فلوس جديدة',
    studentWalletPaid: 'من المحفظة',
    /** `{amount}` — money given back against this payment. */
    refundedNote: 'رجع منها {amount}',
    /** `{months}` — «الشهر الأول، الشهر الثاني». */
    boughtMonths: '{months}',
    goToDaily: 'الفلوس يوم بيوم',
  },

  /** «أكواد الفتح» — `/admin/unlock-codes`. */
  unlockCodes: {
    eyebrow: 'المبيعات',
    title: 'أكواد الفتح',
    subtitle: 'كود من ٦ حروف لطالب واحد — بيفتح محاضرة أو وحدة أو ترم أو الكورس كله، ومرة واحدة بس.',
    createTitle: 'كود جديد',
    createLead: 'اختيار الكورس، وبعدين اللي الكود هيفتحه.',
    step1: 'الكورس',
    step2: 'الكود يفتح إيه',
    step3: 'التفاصيل',
    coursePlaceholder: 'اختيار الكورس…',
    courseLoading: 'بنجيب محتوى الكورس…',
    courseEmpty: 'الكورس ده لسه مافيهوش وحدات.',
    draft: 'مسودة',
    /** A draft in the course dropdown — an `<option>` holds text only, so the
     *  marker rides in the label rather than as a badge. */
    draftOption: '{title} · مسودة',
    wholeCourse: 'الكورس كله',
    wholeCourseHint: 'كل المحاضرات — واللي هتنزل بعدين كمان.',
    terms: 'الترمات',
    months: 'الشهور',
    units: 'الوحدات والمحاضرات',
    wholeUnit: 'الوحدة كلها',
    wholeUnitHint: 'واللي هيتضاف ليها بعدين',
    lessonsCount: '{count} محاضرة',
    quiz: 'كويز',
    homework: 'واجب',
    unpublished: 'مش منشورة',
    selected: '{count} مختار',
    clearSelection: 'مسح الاختيار',
    quantity: 'عدد الأكواد',
    /** `aria-label`s on the stepper's − and + — the glyphs alone say nothing
     *  to a screen reader. */
    quantityLess: 'كود أقل',
    quantityMore: 'كود زيادة',
    quantityHint: 'كل كود لطالب واحد — لخمس طلبة يبقى ٥ أكواد لنفس المحتوى.',
    price: 'المبلغ المدفوع (جنيه)',
    /**
     * الكود المجاني — منحة، مش بيع.
     *
     * `priceCents` كان اختياري من الأول، وخانة فاضية بتسجّل `null` صح.
     * بس اللي كان بيتعرض «—» رمادية، والمدرّس مش عارف من الشاشة لو دي
     * منحة مقصودة ولا سعر حد نسي يكتبه. الاختيار بقى صريح والليستة
     * بتسمّيه.
     */
    priceFree: 'مجاني',
    priceFreeHint: 'منحة — مش بتتحسب في الفلوس ولا في الإيرادات.',
    priceHint: 'للتسجيل بس — مش بيدخل في حسابات الإيرادات.',
    note: 'ملاحظة',
    notePlaceholder: 'اسم الطالب أو رقمه، للرجوع ليه بعدين',
    generate: 'إنشاء الكود',
    generateMany: 'إنشاء {count} أكواد',
    generating: 'بننشئ…',
    nothingPicked: 'اختيار حاجة الكود يفتحها الأول.',
    readyTitle: 'الكود جاهز',
    readyManyTitle: '{count} أكواد جاهزة',
    readyLead: 'جاهز للإرسال على واتساب — وبيشتغل مرة واحدة بس.',
    newOne: 'كود تاني',
    copy: 'نسخ',
    copied: 'اتنسخ',
    copyAll: 'نسخ الكل',
    shareWhatsapp: 'إرسال على واتساب',
    shareText: 'كود فتح «{content}» في كورس «{course}»:\n\n*{code}*\n\nالتفعيل من «كود الكورس» في الحساب: {url}\nالكود بيشتغل مرة واحدة بس.',
    tiles: { unused: 'متاحة', used: 'اتستخدمت', revoked: 'اتلغت' },
    filters: { all: 'الكل', unused: 'متاحة', used: 'اتستخدمت', revoked: 'اتلغت' },
    allCourses: 'كل الكورسات',
    search: 'بحث بالكود أو اسم الطالب أو رقمه',
    columns: {
      code: 'الكود',
      content: 'بيفتح',
      student: 'الطالب',
      status: 'الحالة',
      price: 'المبلغ',
      created: 'اتعمل',
    },
    status: { unused: 'متاح', used: 'اتستخدم', revoked: 'اتلغى' },
    usedOn: 'اتستخدم {date}',
    notUsedYet: 'لسه محدش استخدمه',
    deletedStudent: 'حساب اتمسح',
    by: 'عمله {name}',
    kind: {
      course: 'الكورس كله',
      term: 'ترم',
      month: 'شهر',
      section: 'وحدة',
      lesson: 'محاضرة',
    },
    revoke: 'إلغاء',
    revokeUsed: 'سحب',
    revokeTitle: 'إلغاء الكود {code}؟',
    revokeBodyUnused: 'الكود هيبطّل يشتغل. محدش استخدمه لسه، فمفيش حاجة هتتقفل على حد.',
    revokeBodyUsed: 'اللي الكود فتحه لـ«{student}» هيتقفل حالًا. أي اشتراك تاني عنده مش هيتأثر.',
    revokeConfirm: 'تأكيد الإلغاء',
    revokeUsedConfirm: 'تأكيد السحب',
    back: 'رجوع',
    delete: 'حذف',
    deleteTitle: 'حذف الكود {code}؟',
    deleteBody: 'الكود هيتمسح نهائي — متاح بس للكود اللي محدش استخدمه.',
    deleteConfirm: 'تأكيد الحذف',
    /** The toasts after each of the three — «اتحفظ» read wrong on a code
     *  that was just cancelled. */
    revokeDone: 'الكود اتلغى.',
    revokeUsedDone: 'اللي الكود فتحه اتقفل.',
    deleteDone: 'الكود اتمسح.',
    /** The column over the per-row buttons — screen readers only. */
    actions: 'إجراءات',
    empty: 'لسه مفيش أكواد. أول كود من الكارت اللي فوق.',
    emptyFiltered: 'مفيش أكواد بالفلتر ده.',
    moreItems: '+{count}',
    errorGeneric: 'حصلت مشكلة. المحاولة تاني بعد شوية.',
    errorOutside: 'فيه اختيار مش من الكورس ده.',
    prev: 'السابق',
    next: 'التالي',
    pageOf: 'صفحة {page} من {pages}',
    /* ── «كود شحن المحفظة» ─────────────────────────────────────────────── */
    modeLabel: 'نوع الكود',
    modeCourse: 'كود يفتح كورس',
    modeCourseHint: 'محاضرة، وحدة، شهر، ترم أو الكورس كله',
    modeWallet: 'كود شحن محفظة',
    modeWalletHint: 'مبلغ بيتضاف للمحفظة أول ما الكود يتفعّل',
    walletStep1: 'قيمة الكود',
    walletAmount: 'المبلغ بالجنيه',
    walletAmountHint: 'المبلغ ده بيتضاف للمحفظة أول ما الكود يتفعّل — مرة واحدة ولطالب واحد.',
    walletAmountRequired: 'لازم مبلغ للكود (جنيه على الأقل)',
    walletKindLabel: 'فلوس الكود ده…',
    walletPaid: 'مدفوعة',
    walletPaidHint: 'اتدفعت (كاش أو تحويل) — بتتحسب دخل يوم تفعيل الكود',
    walletGift: 'هدية / تعويض',
    walletGiftHint: 'مفيش فلوس دخلت — بتتضاف للمحفظة ومابتتحسبش دخل',
    walletStep2: 'العدد والملاحظة',
    /** On the list and the ready panel. `{amount}` — whole pounds. */
    walletChip: 'شحن محفظة {amount} ج',
    walletGiftChip: 'هدية',
    walletLine: 'كود شحن محفظة',
    walletShareText:
      'كود شحن المحفظة بـ{amount} جنيه:\n\n*{code}*\n\nالتفعيل من صفحة «المحفظة» في الحساب: {url}\nالكود بيشتغل مرة واحدة بس.',
    filterKind: 'النوع',
    kindAll: 'كل الأكواد',
    kindCourse: 'أكواد الكورسات',
    kindWallet: 'أكواد المحفظة',
  },

  /**
   * «المحفظة» — `/admin/wallet` (the desk), `/admin/wallet/[userId]` (one
   * student's wallet), `/admin/wallet/requests` (the live top-up queue), and
   * the «المحفظة» panel on a student's page.
   *
   * Admin copy follows the student rule too: masdar on buttons, nothing that
   * genders the student being described.
   */
  wallet: {
    eyebrow: 'الفلوس',
    title: 'شحن المحفظة',
    lead: 'البحث عن طالب وفتح محفظته: الرصيد، الشحن، والخصم — وكل حركة بتتسجل ومابتتمسحش.',
    searchLabel: 'البحث بالاسم أو الموبايل أو الإيميل',
    searchPlaceholder: 'اسم الطالب أو رقمه…',
    searching: 'بندوّر…',
    recentTitle: 'آخر محافظ اتحركت',
    /** The list's two views when nothing is typed. */
    filterFunded: 'معاهم فلوس',
    filterRecent: 'آخر حركة',
    fundedTitle: 'كل اللي في محفظتهم رصيد — الأكبر الأول',
    emptyFunded: 'مفيش ولا محفظة فيها رصيد دلوقتي.',
    /** «سجل الحركات» — every wallet movement across every student. */
    activityLink: 'سجل الحركات',
    activityTitle: 'سجل حركات المحفظة',
    activityLead: 'كل فلوس دخلت أو خرجت من أي محفظة، مين عملها، وليه. الأحدث الأول.',
    activityAdmin: 'إضافة وخصم بإيد الأدمن',
    activityAll: 'كل الحركات',
    activityCredited: 'دخل',
    activityDebited: 'خرج',
    activityEmpty: 'لسه مفيش حركات.',
    activityMore: 'هات أقدم',
    noReason: 'من غير سبب مكتوب',
    resultsTitle: 'نتايج البحث',
    noResults: 'مفيش طالب بالاسم أو الرقم ده.',
    emptyRecent: 'لسه مفيش ولا محفظة اتحركت — أول شحنة بتبان هنا.',
    tileHeld: 'رصيد الطلبة كله',
    /** `{n}` wallets holding money. */
    tileHeldContext: '{n} محفظة فيها فلوس',
    tilePending: 'طلبات شحن مستنية',
    /** `{amount}` — «١٬٢٠٠ ج». */
    tilePendingContext: '{amount} مستنية مراجعة',
    open: 'فتح المحفظة',
    balance: 'الرصيد',
    /** `{date}` — when the wallet last moved. */
    lastMoved: 'آخر حركة {date}',
    neverMoved: 'مفيش حركة لسه',
    back: 'رجوع للبحث',
    balanceLabel: 'رصيد المحفظة',
    pendingNote: '{amount} في طلبات شحن مستنية مراجعة',
    /** `{amount}` — money this wallet brought in as income, net. */
    incomeNote: 'دخل منها كفلوس حقيقية {amount}',
    studentPage: 'صفحة الطالب',
    requestsLink: 'طلبات الشحن',
    creditTitle: 'شحن المحفظة',
    creditLead: 'المبلغ بيتضاف على طول، وإشعار بيوصل على الحساب.',
    amount: 'المبلغ بالجنيه',
    kindLabel: 'الفلوس دي…',
    paid: 'مدفوعة',
    paidHint: 'وصلت كاش أو بتحويل — بتتحسب دخل النهارده',
    gift: 'هدية / تعويض',
    giftHint: 'مفيش فلوس دخلت — مابتتحسبش دخل',
    kindRequired: 'لازم نحدد: مدفوعة ولا هدية؟',
    note: 'السبب',
    notePlaceholder: 'مثلًا: دفع كاش في السنتر',
    /** Credit's reason is required now, like the debit's. */
    noteRequired: 'لازم سبب للإضافة — بيفضل ظاهر في كشف الحساب وسجل الحركات.',
    /** `{amount}` — «٢٠٠ ج». */
    creditSubmit: 'شحن {amount}',
    creditSubmitEmpty: 'شحن',
    crediting: 'بيتشحن…',
    creditDone: 'اتشحن {amount} — الرصيد دلوقتي {balance}',
    debitTitle: 'خصم من المحفظة',
    debitLead: 'لتصحيح شحنة غلط، أو لو الفلوس رجعت كاش. الرصيد مابينزلش تحت الصفر.',
    debitToggle: 'خصم من المحفظة',
    reducesIncome: 'بيتخصم من الدخل',
    reducesIncomeHint: 'اللي بيتخصم كان متحسوب دخل — شحنة مدفوعة غلط أو فلوس رجعت كاش',
    keepsIncome: 'مالوش دعوة بالدخل',
    keepsIncomeHint: 'اللي بيتخصم كان هدية',
    reason: 'السبب',
    reasonPlaceholder: 'مثلًا: الشحنة اتكتبت مرتين',
    reasonRequired: 'لازم سبب للخصم',
    /** Fills the debit with the whole balance — «أشيله من المحفظة». */
    debitAll: 'اسحب الرصيد كله ({amount})',
    debitSubmit: 'خصم {amount}',
    debitSubmitEmpty: 'خصم',
    debiting: 'بيتخصم…',
    debitDone: 'اتخصم {amount} — الرصيد دلوقتي {balance}',
    amountRequired: 'المبلغ لازم يبقى جنيه على الأقل',
    insufficient: 'الرصيد مايكفيش — المتاح {balance}',
    failed: 'حصلت مشكلة — نجرّب تاني',
    statementTitle: 'حركة المحفظة',
    statementEmpty: 'لسه مفيش أي حركة على المحفظة دي.',
    incomeChip: 'دخل',
    giftChip: 'مش دخل',
    /** `{name}` — the admin who pressed the button. */
    by: 'بواسطة {name}',
    kind: {
      admin_credit: 'شحن بإيد الأدمن',
      code_topup: 'كود شحن',
      transfer_topup: 'طلب شحن اتقبل',
      refund: 'فلوس رجعت من اشتراك',
      course_purchase: 'اشتراك من المحفظة',
      admin_debit: 'خصم بإيد الأدمن',
      referral_reward: 'مكافأة دعوة الصحاب',
      referral_reversal: 'مكافأة دعوة اترجعت',
    },
    via: {
      instapay: 'إنستاباي',
      vodafone_cash: 'فودافون كاش',
    },
    /* ── the student page's panel ───────────────────────────────────────── */
    sectionTitle: 'المحفظة',
    sectionLead: 'الرصيد وآخر الحركات. الشحن والخصم من صفحة المحفظة.',
    sectionOpen: 'شحن / خصم',
    sectionEmpty: 'مفيش أي حركة على المحفظة لحد دلوقتي.',
    /* ── «طلبات الشحن» ─────────────────────────────────────────────────── */
    requestsTitle: 'طلبات شحن المحفظة',
    requestsLead: 'طلبات الطلبة بإنستاباي وفودافون كاش بتظهر هنا لوحدها من غير ريفرش. مراجعة الصورة والمبلغ، وبعدين قبول أو رفض.',
    filterStatus: 'الحالة',
    filterPending: 'مستنية',
    filterApproved: 'اتقبلت',
    filterRejected: 'اترفضت',
    filterAll: 'الكل',
    sortLabel: 'الترتيب',
    sortOldest: 'الأقدم الأول',
    sortNewest: 'الأحدث الأول',
    status: {
      pending: 'مستني',
      approved: 'اتقبل',
      rejected: 'اترفض',
    },
    requested: 'المطلوب {amount}',
    approvedAmount: 'اتشحن {amount}',
    /** Followed by the sender, isolated left-to-right. */
    senderFrom: 'من:',
    currentBalance: 'الرصيد الحالي {amount}',
    reviewedBy: 'المراجعة: {name}',
    screenshot: 'صورة الإيصال',
    /** `{student}` — the name on the row. */
    screenshotAlt: 'إيصال تحويل {student}',
    approve: 'قبول وشحن',
    approveTitle: 'قبول طلب الشحن',
    approveAmount: 'المبلغ اللي وصل فعلًا (بالجنيه)',
    approveAmountHint: 'لو المبلغ في الصورة مختلف عن المكتوب، تعديله هنا قبل القبول.',
    approveConfirm: 'تأكيد وشحن {amount}',
    approving: 'بيتقبل…',
    approvedToast: 'اتقبل واتشحن {amount}',
    reject: 'رفض',
    rejectTitle: 'رفض طلب الشحن',
    rejectReason: 'السبب — بيظهر للطالب',
    rejectPlaceholder: 'مثلًا: المبلغ ماوصلش لحد دلوقتي',
    rejectConfirm: 'تأكيد الرفض',
    rejecting: 'بيترفض…',
    cancel: 'رجوع',
    alreadyReviewed: 'الطلب ده اتراجع خلاص.',
    empty: 'مفيش طلبات شحن مستنية دلوقتي.',
    emptyHint: 'أول ما طالب يبعت طلب شحن هيظهر هنا لوحده.',
    emptyFiltered: 'مفيش طلبات بالفلتر ده.',
    /** `{n}` — the sidebar badge's screen-reader label. */
    pendingBadgeLabel: '{n} طلب شحن مستني',
    liveOn: 'لايف',
    liveOnHint: 'الطلبات الجديدة بتظهر لوحدها',
    arrivedOne: 'وصل طلب جديد',
    arrivedTwo: 'وصل طلبين جداد',
    arrivedMany: 'وصل {n} طلبات جديدة',
    arrivedShow: 'عرض',
    freshBadge: 'جديد',
    whatsapp: 'واتساب',
  },

  /**
   * «السناتر» — `/admin/centers` and every screen under it: the centres and
   * their weekly slots, one slot's bookings, its attendance sheet, the door
   * scanner, and the money. Plus the «السنتر والحضور» panel on a student's
   * own record, which reads the same data from the other side.
   */
  centers: {
    eyebrow: 'السناتر',
    title: 'السناتر والمواعيد',
    subtitle: 'كل سنتر ومواعيده في الأسبوع، مين حاجز فين، والحضور اللي اتسجّل على الباب.',
    tiles: {
      centers: 'سنتر',
      slots: 'ميعاد',
      booked: 'طالب حاجز',
      attended: 'حضور الشهر ده',
      revenue: 'إيراد الشهر ده',
    },
    newCenter: 'سنتر جديد',
    newSlot: 'ميعاد جديد',
    openScanner: 'تسجيل الحضور',
    openFinance: 'فلوس السناتر',
    empty: 'لسه مفيش سناتر.',
    emptyHint: 'أول سنتر من زرار «سنتر جديد»، وبعدين مواعيده — والطلبة بيحجزوا منها من البروفايل.',
    noSlots: 'لسه مفيش مواعيد في السنتر ده.',
    active: 'شغال',
    inactive: 'موقوف',
    full: 'فل',
    map: 'الخريطة',
    edit: 'تعديل',
    delete: 'حذف',
    deactivate: 'إيقاف',
    activate: 'تشغيل',
    students: 'الطلبة',
    attendance: 'الحضور',
    scanHere: 'تسجيل حضور',
    backToCenters: 'السناتر',
    /** A slot's fill, over its progress bar. */
    bookedOf: '{booked} من {capacity}',
    bookedUnlimited: '{booked} حاجز · من غير حد',
    seatsLeft: 'فاضل {count}',
    noSeatsLeft: 'مفيش أماكن',
    sessionsHeld: '{count} حصة اتعملت',
    noPrice: 'من غير سعر',
    perClass: '{price} ج للحصة',
    allYears: 'كل الصفوف',
    /** Indexed by `year - 1`. */
    yearNames: ['أولى', 'تانية', 'تالتة'],
    /** The switches on a slot card — `aria-label`s and the words beside them. */
    fullSwitch: 'فل',
    activeSwitch: 'شغال',
    actions: 'إجراءات',
    errorGeneric: 'حصلت مشكلة. المحاولة تاني بعد شوية.',

    centerForm: {
      createTitle: 'سنتر جديد',
      editTitle: 'تعديل السنتر',
      name: 'اسم السنتر',
      namePlaceholder: 'مثلًا: سنتر النور — المعادي',
      address: 'العنوان',
      addressPlaceholder: 'الشارع والمنطقة وأقرب علامة',
      phone: 'تليفون السنتر',
      mapUrl: 'لينك الخريطة',
      mapUrlHint: 'لينك جوجل ماب — بيظهر للطالب جنب العنوان.',
      isActive: 'السنتر شغال',
      isActiveHint: 'السنتر الموقوف مابيظهرش للطلبة، والحجوزات والحضور القديم بيفضلوا.',
      badName: 'الاسم لازم يبقى حرفين على الأقل.',
      badMap: 'لينك الخريطة مش مظبوط — لازم يبدأ بـ https://',
      save: 'حفظ',
      saving: 'بيتحفظ…',
      cancel: 'إلغاء',
    },

    slotForm: {
      createTitle: 'ميعاد جديد — {center}',
      editTitle: 'تعديل الميعاد',
      day: 'اليوم',
      start: 'من الساعة',
      end: 'لحد الساعة',
      year: 'الصف',
      track: 'عربي ولا لغات',
      trackBoth: 'عربي ولغات',
      trackArabic: 'عربي بس',
      trackLanguages: 'لغات بس',
      capacity: 'عدد الأماكن',
      capacityHint: 'فاضي = من غير حد.',
      price: 'سعر الحصة (جنيه)',
      priceHint: 'بيتسجّل مع كل حضور — ومنه إيراد السنتر.',
      label: 'اسم المجموعة (اختياري)',
      labelPlaceholder: 'مثلًا: مجموعة ١',
      isFull: 'فل',
      isFullHint: 'مفيش حجز جديد في الميعاد ده — واللي حاجز بيفضل.',
      isActive: 'الميعاد شغال',
      isActiveHint: 'الميعاد الموقوف مابيظهرش للطلبة ولا على الباب.',
      badTimes: 'ميعاد النهاية لازم يبقى بعد البداية.',
      badCapacity: 'عدد الأماكن لازم يبقى رقم صحيح أكبر من صفر.',
      badPrice: 'السعر لازم يبقى رقم من غير سالب.',
      save: 'حفظ',
      saving: 'بيتحفظ…',
      cancel: 'إلغاء',
    },

    confirm: {
      deleteCenterTitle: 'حذف «{name}»؟',
      deleteCenterBody: 'السنتر ومواعيده هيتمسحوا نهائي.',
      deleteSlotTitle: 'حذف الميعاد؟',
      deleteSlotBody: '«{slot}» هيتمسح نهائي.',
      /** The 409 — a centre or slot with bookings or attendance behind it. */
      hasHistory:
        'مينفعش يتمسح — عليه حجوزات أو حضور متسجّل، والحذف كان هيمسح السجل ده. الإيقاف بيخفيه عن الطلبة ويحافظ على كل حاجة.',
      deactivateInstead: 'إيقاف بدل الحذف',
      confirmDelete: 'تأكيد الحذف',
      back: 'رجوع',
    },

    toasts: {
      saved: 'اتحفظ.',
      deleted: 'اتمسح.',
      deactivated: 'اتوقف.',
      activated: 'اشتغل.',
      markedFull: 'الميعاد بقى فل.',
      markedOpen: 'الميعاد اتفتح للحجز تاني.',
    },

    /** `/admin/centers/slots/[slotId]` — who booked one slot. */
    bookings: {
      eyebrow: 'حجوزات الميعاد',
      tiles: {
        booked: 'طالب حاجز',
        sessions: 'حصة اتعملت',
        rate: 'نسبة الحضور',
        seats: 'مكان فاضي',
      },
      unlimited: 'من غير حد',
      empty: 'لسه محدش حجز في الميعاد ده.',
      emptyHint: 'الطالب بيحجز من البروفايل، أو من ملفه في «الطلبة».',
      number: 'ID',
      student: 'الطالب',
      phone: 'موبايل الطالب',
      fatherPhone: 'ولي الأمر',
      year: 'الصف',
      record: 'الحضور',
      bookedOn: 'حجز {date}',
      attendedCount: 'حضر {count}',
      absentCount: 'غاب {count}',
      noClassesYet: 'لسه مفيش حصص',
      whatsapp: 'واتساب',
      whatsappFather: 'واتساب ولي الأمر',
      openStudent: 'ملف الطالب',
      studyTypes: { general: 'عام', azhari: 'أزهري' },
    },

    /** `/admin/centers/slots/[slotId]/attendance` — the sheet. */
    sheet: {
      eyebrow: 'كشف الحضور',
      from: 'من',
      to: 'لحد',
      apply: 'عرض',
      reset: 'آخر ١٢ أسبوع',
      export: 'تحميل Excel',
      exportEmpty: 'مفيش حاجة تتحمّل.',
      tiles: {
        sessions: 'حصة اتعملت',
        avgPresent: 'متوسط الحضور في الحصة',
        absences: 'غياب',
        guests: 'حضروا من برّه الميعاد',
      },
      student: 'الطالب',
      number: 'ID',
      phone: 'الموبايل',
      total: 'الإجمالي',
      attended: 'حضر',
      absent: 'غاب',
      rate: 'النسبة',
      present: 'حاضر',
      absentCell: 'غايب',
      notBooked: 'مش محجوز وقتها',
      legendTitle: 'المفتاح',
      noSessions: 'مفيش حصص اتعملت في الفترة دي.',
      noSessionsHint:
        'الحصة بتتحسب من أول طالب يتسجّل على الباب — واليوم اللي مفيهوش ولا تسجيل إجازة، ومحدش بيتحسب غايب فيه.',
      noRows: 'مفيش طلبة حاجزين في الميعاد ده في الفترة دي.',
      guestsNote: '{count} طالب حضروا في حصص الميعاد ده من غير ما يكونوا حاجزين فيه — مش في الكشف.',
      badRange: 'تاريخ البداية لازم يبقى قبل النهاية.',
      scrollHint: 'الكشف بيتحرك يمين وشمال.',
    },

    /** `/admin/centers/scan` — the phone at the door. */
    scan: {
      eyebrow: 'على الباب',
      title: 'تسجيل الحضور',
      subtitle: 'الكاميرا على الـQR اللي في بروفايل الطالب — أو جهاز الباركود في خانة الكود.',
      slot: 'الميعاد',
      slotNow: 'دلوقتي',
      slotInactive: 'موقوف',
      present: 'حاضر',
      presentUnknown: 'لسه',
      sessionCount: '{count} تسجيل من الجهاز ده',
      startCamera: 'تشغيل الكاميرا',
      stopCamera: 'إيقاف الكاميرا',
      flashOn: 'تشغيل الفلاش',
      flashOff: 'إطفاء الفلاش',
      cameraStarting: 'بنفتح الكاميرا…',
      cameraIdle: 'الكاميرا مقفولة — «تشغيل الكاميرا» وبعدين الكارت قدامها.',
      cameraDenied:
        'المتصفح مش مسموح له يفتح الكاميرا. إذن الكاميرا بيتفتح من إعدادات الموقع (علامة القفل جنب اللينك)، وبعدين «تشغيل الكاميرا» تاني.',
      cameraMissing: 'مفيش كاميرا على الجهاز ده — خانة الكود شغالة.',
      cameraBusy: 'الكاميرا مفتوحة في برنامج تاني. قفله وجرّب تاني.',
      cameraInsecure: 'الكاميرا بتشتغل على https بس — خانة الكود شغالة.',
      cameraFailed: 'الكاميرا ماشتغلتش — خانة الكود شغالة.',
      aim: 'الـQR جوّه المربع',
      manualLabel: 'الكود أو رقم الطالب',
      manualPlaceholder: 'ST1234 أو 1234',
      manualHint: 'جهاز الباركود بيكتب هنا لوحده — أو الرقم بالإيد وبعدين Enter.',
      manualSubmit: 'تسجيل',
      recorded: 'تم تسجيل الحضور ✓',
      already: 'اتسجّل قبل كده',
      notBookedHere: 'مش محجوز في الميعاد ده',
      toastRecorded: '{name} — حاضر',
      toastAlready: '{name} — اتسجّل قبل كده',
      toastNotBooked: '{name} — مش محجوز في الميعاد ده',
      number: 'رقم',
      badCode: 'الكود ده مش كود طالب.',
      unknownStudent: 'مفيش طالب بالرقم ده.',
      forbidden: 'الحساب ده مش مسموح له يسجّل حضور.',
      slotGone: 'الميعاد ده مش موجود — الصفحة محتاجة تحديث.',
      offline: 'مفيش اتصال. المحاولة تاني.',
      failed: 'التسجيل ماتمّش. المحاولة تاني.',
      history: 'آخر التسجيلات',
      historyEmpty: 'لسه مفيش تسجيلات من الجهاز ده.',
      undo: 'إلغاء',
      undone: 'اتلغى',
      undoDone: 'الحضور اتلغى.',
      undoFailed: 'الإلغاء ماتمّش.',
      noSlots: 'مفيش مواعيد شغالة.',
      noSlotsHint: 'الميعاد بيتعمل من صفحة السناتر، وبعدين بيظهر هنا.',
    },

    /** `/admin/centers/finance`. */
    finance: {
      eyebrow: 'الحسابات',
      title: 'فلوس السناتر',
      subtitle: 'كل حضور بيتسجّل بسعر الحصة وقتها — ومنه إيراد كل سنتر وكل ميعاد في الشهر.',
      prev: 'الشهر اللي قبله',
      next: 'الشهر اللي بعده',
      thisMonth: 'الشهر ده',
      total: 'إيراد الشهر',
      attendances: 'حضور في الشهر',
      average: 'متوسط الحضور الواحد',
      centers: 'سنتر ليه حضور',
      empty: 'مفيش حضور متسجّل في الشهر ده.',
      share: '{percent}% من الشهر',
      attendancesCount: '{count} حضور',
      slotsTitle: 'المواعيد',
    },

    /** The «السنتر والحضور» panel and the three fields on a student's record. */
    student: {
      title: 'السنتر والحضور',
      studentNumber: 'ID',
      studyType: 'نوع الدراسة',
      attendanceMode: 'نوع الحضور',
      attendanceModeHint: '«أونلاين» بيلغي حجز السنتر لو فيه.',
      studyTypes: { general: 'عام', azhari: 'أزهري' },
      attendanceModes: { online: 'أونلاين', center: 'سنتر' },
      unknown: 'مش متسجّل',
      booking: 'الحجز',
      noBooking: 'مش حاجز في أي ميعاد.',
      bookedOn: 'من {date}',
      moveLabel: 'نقل الحجز',
      noSlot: 'من غير حجز (أونلاين)',
      inactiveSlot: '{slot} (موقوف)',
      fullSlot: '{slot} (فل)',
      saveBooking: 'حفظ الحجز',
      savingBooking: 'بيتحفظ…',
      bookingSaved: 'الحجز اتحفظ.',
      attended: 'حضر',
      absent: 'غاب',
      rate: 'نسبة الحضور',
      entries: 'سجل الحصص',
      noEntries: 'لسه مفيش حصص في سجله.',
      present: 'حاضر',
      absentEntry: 'غايب',
      unavailable: 'سجل السنتر مش متاح دلوقتي.',
      openBookings: 'طلبة الميعاد',
      openSheet: 'كشف الحضور',
      moreEntries: 'و{count} حصة كمان',
    },
  },

  /** المصروفات — `/admin/finance/expenses`. */
  expenses: {
    eyebrow: 'الحسابات',
    title: 'المصروفات',
    subtitle: 'كل حاجة اتدفعت — تصوير، مطبعة، أدوات، وأي حاجة تانية.',
    add: 'أضف مصروف',
    edit: 'تعديل',
    remove: 'حذف',
    removeConfirm: 'تمسح المصروف ده؟ مش هيرجع تاني.',
    empty: 'مفيش مصروفات مسجّلة',
    emptyHint: 'أول ما تسجّل حاجة اتدفعت، هتظهر هنا وتتحسب في الصافي.',
    columnDate: 'التاريخ',
    columnCategory: 'النوع',
    columnTitle: 'الوصف',
    columnBook: 'الكتاب',
    columnAmount: 'المبلغ',
    /* ── the form ───────────────────────────────────────────────────────── */
    formTitle: 'مصروف جديد',
    formTitleEdit: 'تعديل المصروف',
    fieldDate: 'اتدفع في',
    /** The month the money LEFT, not the day it was typed in — see the column
     *  note in schema.prisma. Said out loud because entering last month's
     *  invoice today is the case that gets it wrong. */
    fieldDateHint: 'الشهر اللي الفلوس خرجت فيه، مش النهاردة.',
    fieldCategory: 'النوع',
    fieldAmount: 'المبلغ بالجنيه',
    fieldTitle: 'الوصف',
    fieldTitlePlaceholder: 'يوم تصوير استوديو',
    fieldNote: 'ملاحظات (اختياري)',
    fieldBook: 'الكتاب (اختياري)',
    fieldBookNone: 'مش مربوط بكتاب',
    fieldBookHint: 'لو ده طبعة كتاب، اختاره واكتب اشتريت كام نسخة.',
    fieldQuantity: 'عدد النسخ',
    filterMonth: 'الشهر',
    filterMonthAll: 'كل الشهور',
    filterCategoryAll: 'كل الأنواع',
    /* ── the summary band ─────────────────────────────────────────────── */
    summaryTotal: 'إجمالي المصروفات',
    /** `{n}` — entries behind the total, so a big figure says how it got big. */
    summaryCount: '{n} مصروف',
    /** `{category}` — the biggest bucket in what is on screen. */
    summaryTop: 'أكبر بند: {category}',
    /** `{n}` — share of the total, already rounded. */
    categoryShare: '{n}٪ من الإجمالي',
    categoriesTitle: 'راحت فين؟',
    monthsTitle: 'الشهور',
    ledgerTitle: 'كل المصروفات',
    /** `{shown}` of `{total}` — the list is capped, the totals above are not. */
    ledgerCapped: 'معروض أحدث {shown} من {total} — الإجماليات فوق محسوبة على الكل. اختار شهر عشان تشوف الباقي.',
    ledgerTotal: 'الإجمالي',
    clearFilters: 'شيل الفلتر',
    saveFailed: 'المصروف ماتسجّلش',
    removeFailed: 'الحذف مانفعش',
  },

  /** What a spend was for. One table, read by the form's select, the list's
   *  cells and the overview's breakdown — three copies would drift. */
  expenseCategory: {
    filming: 'تصوير',
    printing: 'مطبعة',
    equipment: 'أدوات ومعدات',
    marketing: 'إعلانات',
    staff: 'أجور',
    services: 'خدمات واشتراكات',
    shipping: 'شحن',
    transport: 'مواصلات',
    prizes: 'جوايز',
    charity: 'صدقات',
    other: 'حاجات تانية',
  },
  /** Under the select: what belongs in the chosen category, in the words the
   *  ledger already uses — so the same spend lands in the same bucket every
   *  time instead of «شركه شحن» ending up under أجور. */
  expenseCategoryHint: {
    filming: 'الاستوديو وساعات التصوير — زي «استوديو» أو «اشتراك ٢٠ ساعة في الاستوديو».',
    printing: 'المطبعة وطباعة أو تصوير الكتب.',
    shipping: 'شركة الشحن والبريد — توصيل الكتب للطلبة.',
    equipment: 'أجهزة وأدوات — ماك، آيباد، سبورة، أقلام، وصلات.',
    marketing: 'إعلانات وتصميم — جرافيك ديزاين، بانرات، ستيكرز.',
    staff: 'مرتبات وأجور الفريق — زي «راتب أمجد».',
    services: 'اشتراكات وخدمات أونلاين — الدومين، كاب كات، عمولة التحويل.',
    transport: 'مواصلات — أوبر، توك توك.',
    prizes: 'جوايز الطلبة والمسابقات.',
    charity: 'صدقات.',
    other: 'أي حاجة مش داخلة في الأنواع اللي فوق.',
  },
  /**
   * الكتاب الورقي — `/admin/books`. `filterAddressOnly` and `filterPaid` are
   * the two "real" lists Ayman asked for by name, kept on separate tabs
   * rather than merged — see the `BookOrder` model doc for why an
   * address-only row is never deleted.
   */
  books: {
    eyebrow: 'الكتاب الورقي',
    title: 'طلبات الكتب',
    subtitle: 'طلبات الطلبة لاستلام كتاب الكورس في البيت.',
    filterPaid: 'مدفوعة',
    filterAddressOnly: 'بدأت ومكملتش',
    /** «راح للمطبعة» — الورق مشي للمطبعة، والكرتونة لسه ما مشيتش. */
    filterPrinting: 'في المطبعة',
    filterShipped: 'اتشحنت',
    filterDelivered: 'وصلت',
    /** الشحنات اللي رجعت من شركة الشحن ومتسلّمتش. */
    filterReturned: 'مرتجع',
    filterRejected: 'مرفوضة',
    /** Not a status — a view. See `AdminBookOrderFilterSchema`. */
    filterDeleted: 'المحذوفة',
    filterAll: 'الكل',
    empty: 'مفيش طلبات دلوقتي',
    emptyHint: 'أول ما طالب يطلب كتاب، هيظهر هنا.',
    /*
     * ════════════════════════════════════════════════════════════════════
     * «عشان أعرف أوصل» — one box for the name, the number and المكان.
     * The label names all three because a box labelled «بحث» over a shipping
     * queue reads as searching book titles, and the admin who wants the
     * caller on the phone would not think to type a street into it.
     * ════════════════════════════════════════════════════════════════════
     */
    searchLabel: 'دوّر بالاسم أو الموبايل أو العنوان',
    searchPlaceholder: 'اسم، رقم موبايل، محافظة أو شارع…',
    searchSubmit: 'دوّر',
    /* ── الفرز والفلترة ────────────────────────────────────────────────
     * Dropdowns, not a chip row — asked for by name: «كله بقى يبقى زي دروب،
     * بضغط عليها ينزللي منها تحت كده حاجة، زي أي ويب سايت». */
    sortLabel: 'الترتيب',
    sortOldest: 'الأقدم الأول',
    sortNewest: 'الأحدث الأول',
    sortAmountDesc: 'الأغلى الأول',
    sortAmountAsc: 'الأرخص الأول',
    sortNameAsc: 'بالاسم',
    sortGovernorate: 'بالمحافظة',
    streamLabel: 'عربي / لغات',
    streamAll: 'الكل',
    streamGeneral: 'عربي',
    streamLanguages: 'لغات',
    yearLabel: 'الصف',
    yearAll: 'كل الصفوف',
    /** `{year}` — «أولى» / «تانية» / «تالتة». */
    yearOption: '{year} بكالوريا',
    /** The pager. It had none at all, so only the oldest page of a tab was
     *  ever reachable — on the screen whose job is shipping today's parcels. */
    pagerPrevious: 'السابق',
    pagerNext: 'التالي',
    pagerOf: 'من',
    /** Beside the pager — «٤٦ طلب». */
    resultCount: '{n} طلب',
    searchClear: 'امسح البحث',
    /** `{n}` — how many orders matched, in the OPEN tab only. Shown instead
     *  of nothing so a short list reads as "that's all there is" rather than
     *  as a list that got cut off. */
    searchResults: '{n} طلب مطابق للبحث',
    /** The screen loads 50 orders at a time and has no pager. Saying «١٢٠
     *  مطابق» over a list of 50 would read as a list that is all there —
     *  this says how many are actually on screen instead. */
    searchResultsCapped: 'أول {shown} من {n} طلب مطابق — ضيّق البحث شوية',
    /** The empty state when a search matched nothing IN THIS TAB — the order
     *  is very often sitting one tab away («اتشحنت» after it shipped), so the
     *  hint points at «الكل» instead of suggesting the search failed. */
    searchEmpty: 'مفيش طلب مطابق لـ «{q}»',
    searchEmptyHint: 'جرّب تدوّر في «الكل» — الطلب ممكن يكون في تبويب تاني، أو جرّب جزء من الاسم أو آخر أرقام الموبايل.',
    searchEmptyAll: 'دوّر في الكل',
    columnBook: 'الكتاب',
    columnCourse: 'الكورس',
    columnStudent: 'الطالب',
    columnAddress: 'العنوان',
    columnAmount: 'السعر',
    columnStatus: 'الحالة',
    columnDate: 'التاريخ',
    statusAddressOnly: 'بدأ ومكملش الدفع',
    statusPaid: 'مدفوعة، لسه ماتشحنتش',
    statusPrinting: 'في المطبعة، لسه ماتشحنتش',
    statusShipped: 'اتشحنت',
    statusDelivered: 'وصلت للطالب',
    statusReturned: 'رجعت من شركة الشحن',
    statusRejected: 'مرفوضة',
    /** Shown beside the name on a GUEST order — no account is linked, so
     *  there is nowhere for the name to link to. See `AdminBookOrderRow`'s
     *  own note on why `userId`/`studentName` are nullable now. */
    guestLabel: 'زائر (بدون حساب)',
    /** `{name}` — the addressee's own full name, distinct from the account
     *  holder's name shown elsewhere (often a parent's account). `{city}` —
     *  plain text, not a taxonomy value, distinct from `{governorate}`. */
    addressLine: '{name} — {governorate}، {city}، {street}',
    /** The card's address — the name is already the card's title, so it is
     *  not repeated here. */
    addressPlace: '{governorate}، {city}، {street}',
    /** Appended only when the order has a building number — see the
     *  `BookOrder.addressBuilding` model doc for why it's optional. */
    addressLineBuilding: '، عمارة {building}',
    altPhoneLabel: 'موبايل تاني',
    /*
     * The tab-wide buttons at the top — «ابعت الكل» instead of selecting. They
     * act on every order of the tab under the filters on screen (not just
     * this page), and a held order is skipped like everywhere else. `{n}`
     */
    allToPrinter: 'ابعت الكل للمطبعة ({n})',
    allToCourier: 'ابعت الكل لشركة الشحن ({n})',
    allShip: 'اتشحن الكل ({n})',
    allWorking: 'بيتبعت…',
    allEmpty: 'مفيش طلبات في التبويب ده تتبعت',
    /** The card's date — the day it was PAID (`bookOrderDate`). `{date}` */
    paidOn: 'اتدفع {date}',
    /** On a row that never paid, the only date it has. `{date}` */
    startedOn: 'اتسجّل {date}',
    senderPhoneLabel: 'حوّل من',
    /*
     * ── التاريخ على الكارت: يوم الدفع، مش يوم ما الفورم اتملا ──────────
     *
     * الكارت كان بيطبع `createdAt` أصلع من غير كلمة قبله، وده تاريخ خطوة
     * العنوان — اللحظة اللي الطالب فيها لسه ما دفعش حاجة. والسؤال اللي
     * بيتسأل على الشاشة دي كل يوم هو «الفلوس دي وصلت إمتى»، مش «ملا الفورم
     * إمتى». التاريخين ممكن يفرقوا بأيام لما حد يسيب السلة ويرجع يدفع بعدين.
     *
     * والليبل مش زينة: الطلب اللي لسه `address_only` مالوش `paidAt` أصلًا،
     * فبيقع على `createdAt` — ومن غير كلمة تفرّق، الكارتين بيبقوا شكل واحد
     * وبيقولوا حاجتين مختلفتين.
     */
    paidAtLabel: 'دفع',
    placedAtLabel: 'كتب العنوان',
    screenshotAlt: 'صورة تحويل {student}',
    whatsapp: 'واتساب',
    ship: 'اتشحن',
    shipping: 'بتسجّل…',
    /* ── الشحن بالجملة ─────────────────────────────────────────────────
     *
     * «طلب ١٠ كتب النهاردة … أقدر أضغط على شحن مرة واحدة». The bar only
     * appears once something is selected, so none of this is ever on screen
     * during ordinary browsing.
     */
    /** The packing-list range — «من يوم كام لـ يوم كام». Both optional;
     *  empty means the whole tab, exactly as before. */
    exportFrom: 'من',
    exportTo: 'لـ',

    /**
     * «حدّد اللي في المدى ده» — tick every row the export's own dates cover.
     *
     * `{n}` is in the LABEL, not only in a tooltip: it is the number the admin
     * checks against the sheet in his hand before he presses ship, and a button
     * that just says «حدّد المدى» would move that check to after the batch ran.
     */
    bulkSelectRange: 'حدّد الكل ({n})',
    /**
     * With dates set, the count is NOT known before asking: the screen holds
     * one page and the range can span many. Naming the page's number here is
     * exactly the bug this button had — «(50)» beside a badge saying «52» —
     * so it names the ACTION instead, and the bar that appears says how many
     * were actually selected.
     */
    bulkSelectRangeDates: 'حدّد اللي في المدى',
    bulkSelectRangeWorking: 'بيحدّد…',
    bulkSelectRangeEmpty: 'مفيش طلبات في المدى ده.',
    bulkSelectRangeHint:
      'بيحدّد نفس الطلبات اللي في ملف التصدير بالظبط — كل اللستة مش الصفحة اللي قدامك بس.',
    bulkSelect: 'حدّد',
    /** The checkbox's accessible name — «حدّد {name}» — because a column of
     *  identical «حدّد» labels tells a screen reader nothing. `{name}` */
    bulkSelectOne: 'حدّد طلب {name}',
    /** `{count}` */
    bulkSelected: 'محدّد {count}',
    bulkShipButton: 'اشحن المحدد',
    bulkDeliverButton: 'اتسلّم',
    bulkClear: 'إلغاء التحديد',
    bulkWorking: 'بيتنفّذ…',
    /** `{count}` — spelled out because the batch also SENDS messages, which
     *  is not undoable. */
    bulkShipConfirm: 'هيتشحن {count} طلب، وكل طالب فيهم هتوصله رسالة على المنصة إن كتابه اتشحن. تمام؟',
    /** The opt-in variant — WhatsApp leaves the platform, so it says so. */
    bulkShipConfirmWhatsapp:
      'هيتشحن {count} طلب، وكل طالب فيهم هتوصله رسالة على المنصة **وعلى واتساب**. تمام؟',
    /** ⚠️ Off by default — the platform message is the notice; this is a
     *  second copy. See `BulkBookOrderActionSchema.whatsapp`. */
    bulkAlsoWhatsapp: 'ابعت واتساب كمان',
    bulkDeliverConfirm: 'هتعلّم {count} طلب إنهم اتسلّموا. تمام؟',
    /** `{count}` */
    bulkShipped: 'اتشحن {count}',
    /** ⚠️ NAMES, not a count — see `report()` in `bulk-ship.tsx` for why.
     *  `{names}` */
    bulkSkipped: 'اتخطّينا: {names}',

    shipConfirm: 'نسجّل إن الطلب ده اتشحن؟',
    actionFailed: 'حصل خطأ، حاول تاني',
    alreadyShipped: 'الطلب ده اتشحن قبل كده',

    /*
     * ════════════════════════════════════════════════════════════════════
     * «راح للمطبعة» — الخطوة اللي كانت ناقصة بين «مدفوعة» و«اتشحنت».
     *
     * الفلو بالظبط: يحدّد الطلبات، ينزّل الـPDF، يوديه للمطبعة، يضغط
     * «راح للمطبعة». ولما الكتب ترجع ويتأكد إنها هتتشحن فعلاً يضغط «اتشحن».
     * الطالب ما بيتبعتلهوش أي حاجة في الخطوة دي — الورق بيتطبع، والكلام
     * الوحيد اللي بيتقال للطالب هو إن الكتاب خرج ليه.
     * ════════════════════════════════════════════════════════════════════
     */
    markPrinting: 'راح للمطبعة',
    markPrintingWorking: 'بتسجّل…',
    markPrintingConfirm: 'نسجّل إن الطلب ده راح للمطبعة؟ الطالب مش هيوصله أي إشعار.',
    alreadyPrinting: 'الطلب ده راح للمطبعة قبل كده',
    /** الزرار اللي في بار التحديد. «ابعت» مش «اطبع» — ده مش أمر طباعة، ده
     *  تسجيل إن الورق مشي. */
    bulkPrintButton: 'ابعت للمطبعة',
    /** `{count}` — من غير كلام عن إشعارات، عشان مفيش. */
    bulkPrintConfirm: 'هتسجّل إن {count} طلب راحوا للمطبعة. مفيش أي رسايل هتتبعت للطلبة. تمام؟',
    /** `{count}` */
    bulkPrinted: 'راحوا للمطبعة {count}',

    /*
     * ════════════════════════════════════════════════════════════════════
     * «شركة الشحن» — «لما المطبعة تخلص ببعت الأوردرات لشركة الشحن». الزرار
     * ده بيكتب الطلب في سيستمهم وبيسجّله «اتشحن» في نفس الضغطة، وده اللي
     * بيبلّغ الطالب. «اتشحن» لوحده لسه موجود في «المزيد» للشحنة اللي راحت مع
     * حد تاني.
     * ════════════════════════════════════════════════════════════════════
     */
    sendToCourier: 'ابعت لشركة الشحن',
    sendToCourierWorking: 'بيتبعت…',
    sendToCourierConfirm: 'المطبعة خلّصت الطلب ده؟ هيتبعت لسيستم شركة الشحن ويتسجّل «اتشحن»، والطالب هيوصله إن كتابه اتشحن. تمام؟',
    /** `{count}` */
    bulkCourierConfirm: 'المطبعة خلّصت الـ{count} طلب دول؟ هيتبعتوا لسيستم شركة الشحن ويتسجّلوا «اتشحن»، وكل طالب هيوصله إن كتابه اتشحن. تمام؟',
    /** `{count}` */
    bulkCourierDone: 'اتبعتوا لشركة الشحن واتشحنوا {count}',
    /** In «المزيد» on a printing row, where the main button is the courier. */
    shipWithoutCourier: 'اتشحن من غير شركة الشحن',
    /** The quiet chip on a card the courier has. */
    courierSent: 'اتبعت لشركة الشحن',
    /** The courier's own words for a refused push. `{error}` */
    courierError: 'شركة الشحن رفضته: {error}',
    courierLabel: 'شركة الشحن',
    /** `{name}` — the number is rendered beside it, isolated LTR. */
    courierAgent: 'المندوب: {name}',
    courierTrail: 'تتبّع الشحنة',
    courierTrailHide: 'اخفي التتبّع',
    courierTrailEmpty: 'شركة الشحن لسه مابعتتش أي تحديث.',
    courierTrailFailed: 'مقدرناش نجيب التتبّع',

    /*
     * «مرتجع» — الشحنة رجعت ومتسلّمتش. الطالب بيوصله إنها رجعت وإننا هنكلّمه،
     * والطلب بيروح تبويب «مرتجع» لحد ما يتبعت تاني أو يتسلّم باليد.
     */
    markReturned: 'رجعت (مرتجع)',
    returnDialogTitle: 'الشحنة رجعت؟',
    returnDialogHint: 'الطلب هيروح تبويب «مرتجع»، والطالب هيوصله إن الشحنة رجعت وإننا هنتواصل. تقدر تبعته لشركة الشحن تاني من هناك.',
    returnReasonLabel: 'السبب (اختياري)',
    returnReasonPlaceholder: 'مثلًا: الرقم مقفول، العنوان ناقص، رفض الاستلام…',
    returnSubmit: 'سجّل إنها رجعت',
    returnSubmitting: 'بيتسجّل…',
    returnFailed: 'مقدرناش نسجّلها',
    returnReasonShown: 'سبب الرجوع',

    /*
     * ════════════════════════════════════════════════════════════════════
     * الكارت بعد التنضيف: زرار واحد كبير هو الخطوة الجاية للطلب، وجنبه
     * «تعديل» و«واتساب». الباقي (اللي بيحصل نادرًا أو بيمسح حاجة) في «المزيد».
     * ════════════════════════════════════════════════════════════════════
     */
    moreActions: 'المزيد',
    /** On a paid row — a copy handed over without a print run. */
    shipSkipPrinter: 'اتشحن على طول (من غير مطبعة)',
    /** On a paid/printing row — Ayman handed it over himself. */
    deliverByHand: 'اتسلّم باليد',
    /** The export/print tools, folded behind one button. */
    toolsButton: 'تصدير وطباعة',
    /** `{n}` — the number beside a tab name. */
    tabCount: '{n}',

    /*
     * ════════════════════════════════════════════════════════════════════
     * «لازم أتأكد إنه وصل» — the second half of the courier's job, and the
     * one the student is actually waiting on. Its own button and not a
     * second click on «اتشحن», because pressing it SENDS the student a
     * notification: it is a statement about the world, not a tidy-up.
     * ════════════════════════════════════════════════════════════════════
     */
    deliver: 'وصل',
    delivering: 'بتسجّل…',
    deliverConfirm: 'نسجّل إن الكتاب وصل للطالب؟ الطالب هيوصله إشعار إن الطلب اتسلّم.',
    alreadyDelivered: 'الطلب ده اتسجّل إنه وصل قبل كده',

    /*
     * ════════════════════════════════════════════════════════════════════
     * الرفض والحذف — حاجتين مختلفتين خالص.
     *
     * الرفض قرار الطالب يشوفه: الطلب يفضل في اللستة بحالة «مرفوضة»
     * والسبب بيوصله. الحذف إداري: الصف بيختفي من كل الشاشات، والسبب
     * ليك إنت لوحدك. الاتنين محتاجين سبب مكتوب، والاتنين ليهم ديالوج
     * فيه textarea — مش `window.confirm`، اللي مش بياخد نص.
     * ════════════════════════════════════════════════════════════════════
     */
    reject: 'ارفض الطلب',
    rejectDialogTitle: 'رفض الطلب',
    rejectDialogHint: 'الطالب هيشوف السبب ده بنصه، فاكتبه بلغة يفهمها.',
    rejectReasonLabel: 'سبب الرفض',
    rejectReasonPlaceholder: 'مثلاً: التحويل ما وصلش، أو العنوان مش واضح',
    rejectSubmit: 'ارفض',
    rejectSubmitting: 'بيترفض…',
    rejectFailed: 'مقدرناش نرفض الطلب — نحاول تاني',
    rejectedReasonLabel: 'سبب الرفض',

    remove: 'احذف الطلب',
    removeDialogTitle: 'حذف الطلب',
    /** Says exactly what "delete" does here, because it does not do what the
     *  word normally does — and the difference is the whole safety of it. */
    removeDialogHint:
      'الطلب هيختفي من اللستة ومن الحسابات ومن ملف الشحن، بس مش هيتمسح من الداتابيز — تقدر ترجّعه من تبويب «المحذوفة».',
    removeReasonLabel: 'سبب الحذف',
    removeReasonPlaceholder: 'مثلاً: طلب مكرر، أو اتلغى في التليفون',
    removeSubmit: 'احذف',
    removeSubmitting: 'بيتحذف…',
    removeFailed: 'مقدرناش نحذف الطلب — نحاول تاني',
    removedReasonLabel: 'سبب الحذف',
    removedBadge: 'محذوف',

    restore: 'رجّعه',
    restoring: 'بيترجّع…',
    restoreConfirm: 'نرجّع الطلب ده للّستة؟',
    restoreFailed: 'مقدرناش نرجّع الطلب — نحاول تاني',

    /** «أعرف إن الراجل ده طلب كتاب قبل كده ولا لأ» — counted on the phone
     *  number, because guest checkout means the same person is several
     *  unlinked rows and the number is the only thing they share. `{n}` is
     *  how many OTHER live orders that number has. */
    repeatCustomer: 'طلب قبل كده {n} مرة',
    /** One status inside that badge when more than one earlier order shares
     *  it, e.g. «مرفوضة (2)». A single order shows the status alone. */
    repeatCustomerStatusCount: '{status} ({n})',
    /**
     * The badge's `title`, and the whole reason it is a link.
     *
     * «عايز لما أضغط عليها أعرف كل حاجة وكل التفاصيل» — the count alone raises
     * the question it cannot answer (which orders? did they arrive?), and the
     * answer is a screen that already exists: this same list, every status,
     * filtered to that number. So the badge navigates there rather than
     * growing a dialog that would re-render the row markup a second time.
     */
    repeatCustomerHint: 'اضغط تشوف كل طلبات الرقم ده وتفاصيلها',
    /** The `sr-only` sentence beside the sidebar's «الكتب» badge. `{n}` is the
     *  number of paid orders that have not shipped yet. */
    unshippedBadgeLabel: '{n} طلب كتاب متشحنش لسه',
    /*
     * ════════════════════════════════════════════════════════════════════
     * الأرقام اللي فوق — «كام نسخة، كام كتاب، كام طالب، كام عربي، كام لغات».
     *
     * كل رقم فيهم على التبويب المفتوح وبكل الفلاتر اللي ظاهرة، مش على
     * الصفحة اللي قدامك: الليستة خمسين في الصفحة، وعدّ اللي على الشاشة
     * بيجاوب على سؤال تاني خالص.
     * ════════════════════════════════════════════════════════════════════
     */
    overviewTitle: 'الأرقام',
    overviewOrders: 'طلب',
    /** «طالب» بالمعنى الحرفي — ناس، متعدودين بالموبايل مش بالحساب، لأن معظم
     *  الطلبات من غير حساب أصلاً. */
    overviewStudents: 'طالب',
    overviewBooks: 'كتاب',
    overviewCopies: 'نسخة',
    overviewGeneral: 'نسخة عربي',
    overviewLanguages: 'نسخة لغات',
    /** تحت الأرقام — بيقول إنها على الفلاتر الظاهرة، مش على كل الطلبات. */
    overviewScope: 'على التبويب والفلاتر اللي ظاهرة دلوقتي',
    /** التحذير اللي لازم يتقال مرة واحدة: أرقام السنين ما بتجمعش على الإجمالي،
     *  لأن الطلب اللي فيه كتاب أولى وكتاب تانية محسوب في الاتنين. */
    overviewYearsNote: 'الطلب اللي فيه كتاب أولى وكتاب تانية محسوب في الاتنين، فأرقام السنين ما بتجمعش على الإجمالي.',

    /*
     * ════════════════════════════════════════════════════════════════════
     * تقسيمة الصفوف — «جزء يمين سنة أولى وجزء شمال سنة تانية».
     *
     * القسمة بتبان لوحدها لما الفلتر على «كل الصفوف»؛ لو اختار صف بعينه
     * فالشاشة كلها بقت الصف ده وما ينفعش تتقسم تاني.
     * ════════════════════════════════════════════════════════════════════
     */
    /** `{year}` — «أولى» / «تانية» / «تالتة». */
    yearSectionTitle: 'سنة {year}',
    yearSectionNone: 'من غير صف',
    /** تحت عنوان القسم — `{orders}` طلب في الصف ده كله (مش في الصفحة دي). */
    yearSectionCount: '{orders} طلب · {books} كتاب · {copies} نسخة',
    yearSectionStreams: 'عربي {general} · لغات {languages}',
    /** لما الصف ده مالوش طلبات في الصفحة اللي قدامك بس عنده طلبات تانية. */
    yearSectionEmptyPage: 'مفيش طلبات من الصف ده في الصفحة دي.',
    yearSectionEmpty: 'مفيش طلبات في الصف ده.',
    /** على الطلب اللي فيه كتب من أكتر من صف — بيتعرض مرة واحدة، تحت أصغر صف
     *  فيه، والشارة دي بتقول إن فيه حاجة تانية جوّاه. */
    multiYearBadge: 'فيه كتب من أكتر من صف',
    /** زراير التحميل جوّه قسم الصف — «أحمّل PDF بتاع سنة أولى لوحده». */
    yearSectionDownloads: 'تحميل الصف ده',

    exportHint:
      'بيصدّر الطلبات اللي ظاهرة قدامك دلوقتي بالظبط — نفس التبويب ونفس الفلاتر — جاهز يتبعت لشركة الشحن والمطبعة.',
    /** `{tab}` — the currently open tab's own label, so the button names
     *  exactly what it will export rather than a hidden default. */
    exportButton: 'تصدير: {tab}',

    /* ── الـ PDF ───────────────────────────────────────────────────────────
       «وانا بعمل تحميل يتعمل PDF أحسن بشكل كويس كده». Same list as the Excel
       file, متصفّحة على A4 وجاهزة للطباعة — the browser's own print dialog is
       what writes the file, which is the only way Arabic comes out joined and
       in the right direction. */
    exportPdf: 'تحميل PDF',
    exportPdfHint: 'نفس اللستة دي مظبوطة على A4 — تفتح وتطبع أو تحفظها PDF.',
    /** The picker that opens before the PDF / shipping cards — «يسألني الأول:
     *  الكل ولا الترم الأول ولا التاني، عربي ولا لغات». Ticking both boxes of a
     *  group is «الكل». */
    printPick: {
      title: 'هتطبع إيه؟',
      term: 'الترم',
      edition: 'النسخة',
      first: 'الترم الأول',
      second: 'الترم التاني',
      general: 'عربي',
      languages: 'لغات',
      open: 'افتح',
      needOne: 'علّم اختيار واحد على الأقل في كل سطر',
    },

    /* ── كروت الشحن ───────────────────────────────────────────────────────── */
    /** «هخده نص بس الكرت وتحطه على الشحنة» — كرت لكل طرد، أربعة في الورقة،
     *  بيتلزقوا على الكرتونة. غير لستة الشحن: دي ورقة المكتب، ودي ورقة
     *  الصندوق. */
    /* ── محجوز للمراجعة ────────────────────────────────────────────────────
       الطلب مدفوع، بس قراية الإيصال لقت حاجة تستاهل عين بني آدم قبل ما الطرد
       يتحرك. الشارة هنا لإن الطلب بيختفي من كشف التعبئة ومن أزرار الشحن
       بالجملة — وطلب بيختفي من غير ما اللستة تقول ليه هو طرد شكله ضايع. */
    heldBadge: 'محجوز للمراجعة',
    heldAmountShort: 'المبلغ على الإيصال أقل من المطلوب',
    heldDuplicateReceipt: 'نفس إيصال التحويل على طلب تاني',
    /** «قريت {read} والمطلوب {owed}» — الرقمين جنب بعض عشان القرار ياخد ثانية. */
    heldAmounts: 'قريت {read} ج والمطلوب {owed} ج',
    /** الزرار اللي بيرفع الحجز. فعل ماضي عن الأدمن نفسه: هو راجعه. */
    reviewOk: 'راجعته، كمّل',
    reviewOkWorking: 'بنرفع الحجز…',
    reviewOkDone: 'اتفك الحجز، الطلب رجع للقايمة.',
    reviewOkFailed: 'مقدرناش نرفع الحجز دلوقتي. جرّب تاني.',
    /** ── رفع الحجز بالجملة ───────────────────────────────────────────────
     *  نفس الزرار بس على التحديد كله. المراجعة بتتعمل طلب طلب، بس القرار
     *  بيتاخد مرة واحدة — وحجز ناسي مرفوعش معناه طرد مش هيطلع في كروت
     *  الشحن ومحدش واخد باله. */
    bulkReviewOkButton: 'راجعتهم، كمّل',
    /** `{count}` — بيقول بالنص إيه اللي هيحصل بعديها، إن الطلبات دي هتبقى
     *  عادية زي أي طلب مدفوع وتطلع في كروت الشحن ولستة المطبعة. */
    bulkReviewOkConfirm:
      'هترفع الحجز عن {count} طلب، ويرجعوا عاديين مع الباقي في كشف التعبئة وكروت الشحن. مفيش أي رسايل هتتبعت. تمام؟',
    /** `{count}` */
    bulkReviewOkDone: 'اتفك الحجز عن {count}',
    /** لما التحديد كله مفيهوش ولا طلب محجوز — مش خطأ، بس مفيش حاجة اتعملت. */
    bulkReviewOkNone: 'مفيش طلب محجوز في اللي محدّد.',
    /** زرار التوليبار — بيرفع الحجز عن كل المحجوزين في نفس المدى والفلاتر
     *  اللي على الشاشة، مش عن التحديد. «حدّد اللي في المدى» ما بيشوفش الطلب
     *  المحجوز أصلاً (هو مش في كشف التعبئة)، فمن غير الزرار ده مفيش طريقة
     *  توصل للمحجوزين كلهم من غير ما تدوّر عليهم صف صف. */
    bulkReviewOkRange: 'ارفع الحجز عن المحجوزين',
    bulkReviewOkRangeWorking: 'بنرفع الحجز…',
    bulkReviewOkRangeHint:
      'بيرفع الحجز عن كل الطلبات المحجوزة في نفس المدى والفلاتر دي، فيرجعوا في كشف التعبئة وكروت الشحن.',
    /** `{count}` */
    bulkReviewOkRangeConfirm:
      'فيه {count} طلب محجوز للمراجعة في المدى ده. هترفع الحجز عنهم كلهم ويرجعوا عاديين في كشف التعبئة وكروت الشحن. مفيش أي رسايل هتتبعت. تمام؟',
    bulkReviewOkRangeEmpty: 'مفيش طلبات محجوزة في المدى ده.',
    labelsTitle: 'كروت الشحن',
    labelsButton: 'كروت الشحن (PDF)',
    labelsHint: 'كرت لكل طرد — الاسم والعنوان والموبايلين والطبعة والعدد، جاهز يتلزق على الشحنة.',
    labelsCount: '{n} كرت',
    /** العناوين الصغيرة جوّه الكرت. */
    labelsTo: 'الطرد لـ',
    labelsPhone: 'موبايل',
    labelsAltPhone: 'احتياطي',
    labelsAddress: 'العنوان',
    labelsCopies: 'نسخة',
    /** الطبعة اللي في الصندوق — «كتاب عربي» / «كتاب لغات». الاسم الكامل
     *  للكتاب بيلفّ على تلات سطور في الكرت، واللي بيملا الصندوق مش بيعمل
     *  حاجة غير إنه يبص على آخر كلمة فيه. الاسم فاضل في لستة الشحن. */
    labelsStream: 'كتاب {stream}',
    /**
     * When no edition can be worked out at all.
     *
     * A card that simply prints NOTHING in this slot is the worst of the three
     * outcomes: the person filling the box cannot tell «مفيش طبعة محددة» from
     * «الكرت باظ» from «نسيت تبص», so they guess. It happens for a real
     * reason — an order typed over the phone can carry a hand-written title
     * with no catalogue book behind it (`bookId: null`), and then there is no
     * edition to read — so the honest answer is to say so on the card and let
     * the packer check, not to leave a blank or invent «عربي».
     */
    labelsStreamUnknown: 'الطبعة مش محددة — راجعها',
    /**
     * One chip PER BOOK on the card — «أولى بكالوريا · عربي». `{year}` is
     * `yearOption` already filled in, `{stream}` is «عربي» / «لغات» / «عربي
     * ولغات». A box can hold أولى عربي and تانية لغات at once, and two loose
     * chips «كتاب عربي» + «كتاب لغات» could not say which year each was.
     */
    labelsBook: '{year} · {stream}',
    /** Before the chip when a book is in the box more than once — «2×». */
    labelsBookQty: '{n}×',
    /**
     * The table on top of the first sheet — «فوق في جدول: كام طالب، كام نسخة،
     * وكام كتاب سنة أولى عربي وأولى لغات وتانية عربي وتانية لغات».
     */
    labelsSummaryTitle: 'ملخص الشحنة',
    labelsSummaryStudents: 'طالب',
    labelsSummaryCopies: 'نسخة',
    labelsSummaryYear: 'الصف',
    labelsSummaryTotal: 'الإجمالي',
    /** Under the table, because «كتاب» there means a physical copy. */
    labelsSummaryNote: 'الأرقام دي نسخ: الكتاب اللي اتطلب منه نسختين بيتعدّ اتنين.',

    /* ── صفحة الطباعة ─────────────────────────────────────────────────────── */
    printTitle: 'طلبات الكتب — لستة الشحن',
    printButton: 'اطبع / احفظ PDF',
    printBack: 'رجوع للطلبات',
    /** The counts above the table — «الطلبات» is the ONE number that can be
     *  compared with the screen, because the screen counts orders. */
    printOrders: '{n} طلب',
    printBooks: '{n} كتاب',
    printCopies: '{n} نسخة',
    /** The three cards at the top — the number alone, with the word under it.
     *  «الطلبات» is the one that can be compared with the screen. */
    printOrdersLabel: 'طلبات',
    printBooksLabel: 'كتب',
    printCopiesLabel: 'نسخ',
    printNoStream: 'من غير طبعة محددة',
    printNoYear: 'من غير صف',
    printYear: 'الصف {n}',
    /** رأس البلوك اللي بيقسّم الورقة بالصف الأول — «كام كتاب سنة أولى وكام
     *  سنة تانية» — جنب بعض على نفس السطر، قبل تفاصيل الطبعات. */
    printYearsTitle: 'الصفوف',
    /** `{year}` — «أولى» / «تانية» / «تالتة». نفس الكلمة اللي على الشاشة. */
    printYearName: 'سنة {year}',
    printYearsNone: 'من غير صف',
    printGeneratedAt: 'اتطبعت في {date}',
    printRange: 'من {from} لـ {to}',
    printFrom: 'من {from}',
    printTo: 'لغاية {to}',
    printSearch: 'بحث: {q}',
    printEmpty: 'مفيش طلبات في اللستة دي.',
    printColumns: {
      seq: '#',
      bookTitle: 'اسم الكتاب',
      quantity: 'العدد',
      stream: 'عربي / لغات',
      year: 'الصف',
      fullName: 'الاسم بالكامل',
      phone: 'الموبايل',
      altPhone: 'موبايل تاني',
      address: 'العنوان',
      /** The day it was PAID — see `bookOrderDate`. */
      orderDate: 'تاريخ الدفع',
      /** خانة فاضية الشغّال يعلّم فيها بالقلم لما يحطّ الطرد في الكرتونة —
       *  لستة من أربعين من غير علامة هي لستة بتتعاد من الأول. */
      tick: 'اتشحن',
    },
    /*
     * ════════════════════════════════════════════════════════════════════
     * «أضف طلب كتاب» — an admin entering a customer's order directly,
     * skipping the public/guest two-step flow. Same address-form fields as
     * `student.bookOrder.*` (aliased below, same principle as
     * `common.saveFailed` above — one wording for one field, admin or
     * student), plus the one control that flow doesn't have: marking paid
     * or address-only right away. See `AdminCreateBookOrderSchema`'s own doc.
     * ════════════════════════════════════════════════════════════════════
     */
    createButton: 'أضف طلب كتاب',
    createDialogTitle: 'طلب كتاب جديد',
    createCourseLabel: 'الكورس',
    /** Shown instead of the dialog trigger when no course has both
     *  `bookTitle`/`bookPriceCents` set — nothing to pick from. */
    createNoCourses: 'مفيش كورسات ليها كتاب مسعّر دلوقتي',
    createFullNameLabel: student.bookOrder.fullNameLabel,
    createPhoneLabel: student.bookOrder.phoneLabel,
    createAltPhoneLabel: student.bookOrder.altPhoneLabel,
    createGovernorateLabel: student.bookOrder.governorateLabel,
    createGovernoratePlaceholder: student.bookOrder.governoratePlaceholder,
    createCityLabel: student.bookOrder.cityLabel,
    createAddressStreetLabel: student.bookOrder.addressStreetLabel,
    createAddressBuildingLabel: student.bookOrder.addressBuildingLabel,
    createAddressNoteLabel: student.bookOrder.addressNoteLabel,
    /** `{amount}` — the book's own price, read-only once a course is picked;
     *  never admin-typed, same rule the public flow follows. */
    createAmountLabel: 'سعر الكتاب: {amount} ج',
    createPaidLabel: 'مدفوع بالفعل',
    /** «مجاني» on the create dialog. Phrased as the act, not as a price:
     *  he is giving a book away, not selling one at zero. */
    createFreeLabel: 'الكتاب ده مجاني',
    /** Says the half that is easy to assume wrong — a giveaway is not free to
     *  the business, and «مكسب الكتب» will show its cost. */
    createFreeHint: 'مش هيتحسب في الإيرادات، بس تكلفة النسخة هتفضل محسوبة عليك.',
    /** The badge on a free order's row, and beside its money line. */
    freeBadge: 'مجاني',
    /** Shown in the sender-number slot when there is no number, instead of
     *  leaving the slot out — an absent line reads as a missing feature. */
    senderPhoneUnpaid: 'لسه مدفعش',
    /** Recorded by hand: `adminCreate` writes no sender number, because the
     *  money moved somewhere this platform never saw. */
    senderPhoneManual: 'اتسجّل يدوي — مفيش تحويل',
    /** A zero-total order nobody marked «مجاني». Before the free switch existed
     *  this was the only way to record a giveaway, so these rows are real — and
     *  indistinguishable from a price left blank. */
    zeroNotFree: '٠ ج ومش متحدد مجاني',
    /** The badge IS the button — pressing it answers the question it asks. */
    markFreeConfirm:
      'أحدّد الطلب ده مجاني؟ هيروح للطلبات المدفوعة عشان يتشحن عادي، ومش هيتحسب في الإيرادات، وتكلفة النسخة هتفضل محسوبة عليك.',
    markFreeSaving: 'بنحفظ…',
    markFreeFailed: 'مقدرناش نحدّده مجاني',

    /*
     * ════════════════════════════════════════════════════════════════════
     * «الفلوس وصلت» — settling an order the student never paid for on the
     * site.
     *
     * The tab «بدأ ومكملش الدفع» used to be a dead end: the only door out of
     * it was the STUDENT coming back to upload a screenshot, so money that
     * arrived on WhatsApp or in cash had nowhere to be written down and the
     * parcel could not be shipped at all. This is the door.
     *
     * Two answers, one question — «اتحصّل منه إيه؟»: فلوس, or مجاني.
     * ════════════════════════════════════════════════════════════════════
     */
    markPaid: 'سجّل الدفع',
    markPaidDialogTitle: 'تسجيل دفع الطلب',
    markPaidHint: 'الطلب ده هيروح للطلبات المدفوعة على طول عشان يتطبع ويتشحن عادي.',
    /** The two answers, as one pair of choices — never two separate buttons on
     *  the row: they are one decision about one order. */
    markPaidModeLabel: 'اتحصّل منه إيه؟',
    markPaidModeMoney: 'دفع فلوس',
    markPaidModeFree: 'مجاني — مش هياخد منه حاجة',
    /** `{amount}` — what the order is quoted at right now. Shown on the money
     *  branch so the admin is confirming a number, not a checkbox. */
    markPaidAmount: 'المبلغ: {amount} ج',
    /** `{amount}` — the same number, as what is being GIVEN UP. A waiver is a
     *  real negative and the dialog says so before it is signed. */
    markPaidFreeHint:
      'هنسجّل إن الطلب اتسلّم من غير فلوس: الـ {amount} ج هتتخصم بالكامل، ومش هيتحسب في الإيرادات — بس تكلفة النسخة والشحن هتفضل عليك.',
    markPaidSubmit: 'سجّل الدفع',
    markPaidSubmitting: 'بيتسجّل…',
    markPaidFailed: 'مقدرناش نسجّل الدفع — نحاول تاني',
    createPaidHint: 'العميل حوّل بالفعل — الطلب هيتسجل «مدفوعة» على طول، من غير الخطوتين.',
    createAddressOnlyLabel: 'لسه مادفعش',
    /** OPTIONAL, unlike the public payment step's own required field — an
     *  admin recording a transfer after the fact may not have asked for it. */
    createSenderPhoneLabel: 'حوّل من (اختياري)',
    createScreenshotLabel: 'صورة التحويل (اختياري)',
    createScreenshotHint: 'لو معاك صورة التحويل ممكن ترفعها هنا — مش شرط.',
    createSubmit: 'حفظ الطلب',
    createSubmitting: 'بيتسجّل…',
    createFailed: 'مقدرناش نسجل الطلب — نحاول تاني',
    createUploadFailed: 'مقدرناش نرفع الصورة — نحاول تاني',

    /*
     * ════════════════════════════════════════════════════════════════════
     * The two tabs. `/admin/books` is the shipping queue it has always been;
     * `/admin/books/catalog` is the SHELF — what is on sale. Two screens and
     * not two halves of one, because they are opened for different reasons:
     * the queue daily, the catalogue when a title or a price changes.
     * ════════════════════════════════════════════════════════════════════
     */
    tabOrders: 'الطلبات',
    tabCatalog: 'الكتب',

    /** The order's own lines. `{n}` books, `{copies}` copies in total — the
     *  two differ the moment somebody orders two of anything, and «كل واحد
     *  عايز كام كتاب» is the second number. */
    itemsSummary: '{n} كتاب — {copies} نسخة',
    /** One line: «كتاب الترم الأول ×٢ — ٥٠٠ ج». */
    itemLine: '{title} ×{quantity} — {amount} ج',
    /** The money breakdown on a row. Shown apart from the total because the
     *  delivery fee is the number people call to ask about. */
    breakdown: 'الكتب {items} ج · الشحن {shipping} ج · الإجمالي {total} ج',
    breakdownWithDiscount:
      'الكتب {items} ج · الشحن {shipping} ج · خصم {discount} ج · الإجمالي {total} ج',
    /** Shipping 0 — the price already carries delivery, so «الشحن ٠ ج» read
     *  like a forgotten fee; this says what the student was promised. */
    breakdownFreeShipping: 'الكتب {items} ج · توصيل مجاني · الإجمالي {total} ج',
    breakdownFreeShippingWithDiscount:
      'الكتب {items} ج · توصيل مجاني · خصم {discount} ج · الإجمالي {total} ج',
    adminNoteLabel: 'ملاحظة داخلية',
    /** Under the note field. The one thing that must be unambiguous about it. */
    adminNoteHint: 'الطالب مش بيشوف الملاحظة دي.',

    /*
     * ════════════════════════════════════════════════════════════════════
     * «أعدل الطلب» — the basket, the delivery fee, the discount, the address
     * and the note, in one form. See `AdminBookOrderPatchSchema`.
     * ════════════════════════════════════════════════════════════════════
     */
    editButton: 'تعديل',
    editDialogTitle: 'تعديل الطلب',
    editItemsLabel: 'الكتب',
    editAddItem: 'ضيف كتاب',
    editAddCustom: 'ضيف سطر من غير كتالوج',
    editRemoveItem: 'شيل السطر',
    editItemTitleLabel: 'اسم الكتاب',
    editItemPriceLabel: 'سعر النسخة (ج)',
    editItemQuantityLabel: 'العدد',
    editShippingLabel: 'الشحن (ج)',
    /** Says the rule the column encodes, at the field that sets it. */
    editShippingHint: 'مرة واحدة على الطلب كله. اكتب صفر لو الشحن مجاني.',
    editDiscountLabel: 'خصم (ج)',
    editTotalLabel: 'الإجمالي',
    editSubmit: 'احفظ التعديل',
    editSubmitting: 'بيتحفظ…',
    editFailed: 'مقدرناش نحفظ التعديل — نحاول تاني',
    editNoItems: 'لازم يفضل كتاب واحد على الأقل في الطلب',
    /** In the «ضيف كتاب» picker, above the catalogue list. */
    editPickBook: 'اختار من الكتب',
    editCustomTitle: 'سطر جديد',

    /*
     * ════════════════════════════════════════════════════════════════════
     * «قسم الكتب» — the catalogue itself.
     * ════════════════════════════════════════════════════════════════════
     */
    catalogTitle: 'الكتب',
    catalogSubtitle: 'اللي معروض في قسم الكتب — الأسعار والأغلفة والمخزون.',
    catalogEmpty: 'مفيش كتب في الكتالوج',
    catalogEmptyHint: 'ضيف أول كتاب، وهيظهر على طول في /books.',
    catalogNew: 'كتاب جديد',
    catalogEditTitle: 'تعديل الكتاب',
    catalogNewTitle: 'كتاب جديد',
    catalogColumnTitle: 'الكتاب',
    catalogColumnSubject: 'المادة',
    catalogColumnTerm: 'الترم',
    catalogColumnPrice: 'السعر',
    catalogColumnStock: 'المخزون',
    catalogColumnOrdered: 'اتطلب',
    /** `{n}` copies ordered, all-time. The column that makes the list worth
     *  sorting by something other than the title. */
    catalogOrderedCount: '{n} نسخة',
    /** `stock: null` — «مش بنعد», which is not the same as zero. */
    catalogStockUncounted: 'مش بنعد',
    catalogStockOut: 'خلص',
    catalogActive: 'معروض',
    catalogHidden: 'مخفي',

    fieldSlug: 'الرابط',
    fieldSlugHint: 'بيظهر في /books. من غير مسافات ولا نقط ولا شرطة مائلة.',
    fieldTitle: 'اسم الكتاب',
    fieldSubtitle: 'سطر تحت الاسم (اختياري)',
    fieldSubject: 'المادة',
    fieldSubjectNone: 'من غير مادة — يتحط في «كتب عامة»',
    fieldYear: 'الصف',
    fieldYearNone: 'من غير صف',
    fieldTerm: 'الترم',
    fieldCourse: 'الكورس المرتبط (اختياري)',
    fieldCourseNone: 'من غير كورس',
    fieldCourseHint:
      'لو الكتاب ده هو كتاب كورس، اربطه بيه — وهيظهر للطالب في صفحة الكورس. الكورس الواحد ليه كتاب واحد في نفس الوقت: عشان تربط كتاب الترم التاني، شيل الربط من كتاب الترم الأول الأول.',
    /** `{title}` — the book that already holds this course. Beside a DISABLED
     *  option, so the picker says why it will not take it instead of letting
     *  the save come back with a conflict. */
    fieldCourseTaken: 'مربوط بـ«{title}»',
    /** After a course that is not published — offered only because THIS book
     *  is already linked to it, so the picker does not silently show «من غير
     *  كورس» for a link that exists. */
    fieldCourseDraft: 'مش منشور',
    /** `{label}` the course, `{note}` the two notes above joined by « · ». */
    fieldCourseWithNote: '{label} ({note})',
    fieldPrice: 'السعر (ج)',
    fieldComparePrice: 'السعر قبل الخصم (ج، اختياري)',
    fieldComparePriceHint: 'لازم يكون أعلى من السعر الحالي، وإلا الخصم يبقى كذب.',
    fieldUnitCost: 'تكلفة النسخة (ج، اختياري)',
    /** Said plainly because the alternative reading — "what I charge" — is the
     *  field right above it, and a cost typed into a price is a margin that
     *  reports itself as zero. */
    fieldUnitCostHint: 'النسخة الواحدة بتكلّفك كام. منها بيتحسب «مكسب الكتب» في الحسابات — سيبها فاضية لو مش عارف.',
    fieldCover: 'الغلاف',
    fieldDescription: 'وصف (اختياري)',
    fieldPageCount: 'عدد الصفحات (اختياري)',
    fieldStock: 'المخزون (اختياري)',
    fieldStockHint: 'سيبه فاضي لو مش بتعد. صفر معناه خلص، والكتاب يفضل ظاهر ومش قابل للطلب.',
    fieldSortOrder: 'الترتيب',
    fieldActive: 'معروض في قسم الكتب',

    /** عربي / لغات — the same `StreamChoiceField` the course form uses, and
     *  the same three radios, so the two screens cannot describe the same
     *  distinction differently. */
    fieldStreamHint: 'الكتاب ده لمدارس عربي ولا لغات ولا الاتنين — بيظهر جنب اسمه في الطلبات وفي ملف الشحن.',

    /*
     * «أضيفه في الـlanding page ولا هنا ولا الاتنين» — placement, and the
     * hint has to say what it is NOT, because the obvious reading of two
     * unticked boxes is "the book is off".
     */
    fieldPlacementLabel: 'يظهر فين',
    fieldShowOnLanding: 'في الصفحة الرئيسية',
    fieldShowOnCourse: 'في صفحة الكورس',
    fieldPlacementHint:
      'دي أماكن الإعلان بس. الكتاب بيفضل معروض وقابل للطلب في /books في كل الحالات — «معروض في قسم الكتب» فوق هو اللي بيقفله خالص.',
    /** Shown instead of the course checkbox when nothing is linked. */
    fieldShowOnCourseNeedsCourse: 'اربط الكتاب بكورس الأول عشان يظهر في صفحته.',
    catalogColumnStream: 'المدارس',
    catalogColumnPlacement: 'يظهر فين',
    placementLanding: 'الرئيسية',
    placementCourse: 'الكورس',
    placementShopOnly: 'قسم الكتب بس',

    termFirst: 'الترم الأول',
    termSecond: 'الترم التاني',
    termFull: 'السنة كاملة',
    /** Under the three term buttons — what the choice actually DOES, because
     *  «السنة كاملة» printed over two first-term books is how this was asked. */
    fieldTermHint: 'ده العنوان اللي الكتاب بيظهر تحته في قسم الكتب.',

    /*
     * ════════════════════════════════════════════════════════════════════
     * The editor's sections, and the list's summary. «صفحة أختار فيها الكتاب،
     * تبع أنهي كورس، وأحط الصورة وكل الداتا بتاعته».
     * ════════════════════════════════════════════════════════════════════
     */
    sectionBasics: 'بيانات الكتاب',
    sectionCourse: 'الكورس والصف والترم',
    sectionPricing: 'السعر والمخزون',
    sectionCover: 'صورة الكتاب',
    sectionVisibility: 'الظهور',
    /** Under the cover field: the crop is portrait because every surface that
     *  shows a book shows it as a 3×4 jacket. */
    fieldCoverHint: 'بيتقص بالطول ٣×٤، بنفس شكل الكارت في قسم الكتب.',
    /** On a NEW book only — the slug follows the title until it is edited. */
    fieldSlugAutoHint: 'بيتكتب لوحده من اسم الكتاب — غيّره لو حابب.',
    /** `{n}` titles in the catalogue, `{active}` of them on sale. */
    catalogSummary: '{n} كتاب · {active} معروض',
    catalogCourseLabel: 'الكورس',
    catalogNoCourse: 'مش مربوط بكورس',
    /** `{n}` copies left, when stock is counted. */
    catalogStockLeft: '{n} في المخزن',
    /** `{price}` already formatted by `formatEGP`. */
    catalogPrice: '{price} ج',

    catalogSave: 'احفظ',
    catalogSaving: 'بيتحفظ…',
    catalogSaveFailed: 'مقدرناش نحفظ الكتاب — نحاول تاني',
    /** A 409 from the API: the slug, or the course, is another book's. The form
     *  greys out a taken course, so this is almost always the slug. */
    catalogConflict: 'الرابط ده أو الكورس ده مستخدم في كتاب تاني — غيّره وجرّب تاني.',
    catalogDelete: 'امسح',
    catalogDeleteConfirm: 'نمسح الكتاب ده؟ الطلبات اللي اشترته هتفضل زي ما هي.',
    catalogDeleteFailed: 'مقدرناش نمسح الكتاب — نحاول تاني',
    catalogHide: 'اخفيه',
    catalogShow: 'اعرضه',

    /** The delivery fee, edited on the catalogue screen because that is where
     *  prices live. One number for the whole shop. */
    shippingSettingTitle: 'سعر الشحن حسب المنطقة',
    shippingSettingHint:
      'بينضاف مرة واحدة على كل طلب مهما كان عدد الكتب، والرقم بيتحدد من محافظة العنوان. تغيير السعر هنا مش بيغيّر طلبات قديمة — كل طلب مجمّد سعر شحنه يوم ما اتعمل.',
    /** ⚠️ LEGACY — سعر الشحن كان رقم واحد. الحقل اتشال من الشاشة والمفتاح فاضل
     *  عشان أي كود قديم لسه شايفه ما يكسرش. الجديد `shippingZone*` تحت. */
    shippingSettingLabel: 'الشحن (ج)',
    shippingSettingSave: 'احفظ',
    /** What the COURIER charges per parcel — feeds «مكسب الكتب», not the cart. */
    multiDiscountLabel: 'خصم لو الطلب فيه أكتر من كتاب (ج)',
    multiDiscountHint: 'بيتخصم مرة واحدة من أي طلب فيه كتابين أو أكتر. ٠ = مفيش خصم.',
    courierCostLabel: 'الشحن بيكلفني كام للطرد (ج)',
    courierCostHint:
      'اللي بتدفعه لشركة الشحن على الطرد الواحد. الطالب مش بيشوفه — بيتخصم من مكسب الكتب في الحسابات. سيبه فاضي لو مش عايز تحسبه.',
    shippingSettingFailed: 'مقدرناش نحفظ سعر الشحن — نحاول تاني',
    /* ── المناطق التلاتة ──────────────────────────────────────────────────
       كل واحدة تحتها المحافظات اللي جوّاها بالاسم: «السويس وجه بحري ولا بعيد؟»
       سؤال حقيقي، والإدمن اللي بيحط سعر لليستة مش شايفها بيخمّن. */
    shippingZoneNear: 'القاهرة والجيزة (ج)',
    shippingZoneNearHint: 'القاهرة، الجيزة.',
    shippingZoneDelta: 'وجه بحري (ج)',
    shippingZoneDeltaHint:
      'الإسكندرية، بورسعيد، السويس، الإسماعيلية، دمياط، الدقهلية، الشرقية، القليوبية، كفر الشيخ، الغربية، المنوفية، البحيرة.',
    shippingZoneFar: 'الصعيد وسينا والبحر الأحمر (ج)',
    shippingZoneFarHint:
      'بني سويف، الفيوم، المنيا، أسيوط، سوهاج، قنا، أسوان، الأقصر، البحر الأحمر، الوادي الجديد، مطروح، شمال وجنوب سيناء.',
  },
  taxonomy: {
    title: 'الهيكل الدراسي',
    lead: 'الأنظمة الدراسية والمحافظات والمسارات والمواد — بما فيها الأسماء بالعربي.',
    governoratesTitle: 'المحافظات',
    systemsTitle: 'الأنظمة الدراسية',
    tracksTitle: 'المسارات',
    subjectsTitle: 'المواد',
    /**
     * «الصفوف» — the grades this platform teaches, chosen by its own admin
     * (`/admin/taxonomy/grades`, owner 2026-11-04: «هو اللي يقدر يحدد مين
     * عنده»). What is ticked is what the student is asked at signup, what the
     * home page and footer list, and what the course form offers.
     */
    gradesTitle: 'الصفوف',
    gradesLead:
      'علّم على الصفوف اللي بتدرّسها. هي دي اللي الطالب هيختار منها وهو بيسجّل، واللي هتظهر في الصفحة الرئيسية، واللي هتقدر تعمل لها كورسات.',
    gradesNote:
      'لو شلت صف، الكورسات والطلبة اللي فيه بيفضلوا زي ما هما — بس الصف ده مش هيتعرض على طالب جديد.',
    gradesStagePrep: 'المرحلة الإعدادية',
    gradesStageSec: 'الثانوية العامة',
    gradesStageBac: 'البكالوريا المصرية',
    gradesSave: 'احفظ الصفوف',
    gradesSaved: 'اتحفظت الصفوف — التغيير باين على المنصة دلوقتي.',
    gradesFailed: 'ماقدرناش نحفظ الصفوف، جرّب تاني.',
    /** Shown while nothing is ticked: saving it brings back the old questions. */
    gradesNone: 'مفيش صف متعلّم عليه — الطالب هيتسأل عن النظام والسنة زي زمان.',
    columnName: 'الاسم',
    columnSlug: 'المُعرّف',
    columnRegion: 'المنطقة',
    columnActive: 'مفعّلة',
    active: 'مفعّلة',
    inactive: 'غير مفعّلة',
    columnSortOrder: 'الترتيب',
    columnTotalMarks: 'الدرجة الكلية',
    columnPassPercent: 'نسبة النجاح %',
    columnAllowsRetakes: 'بيسمح بإعادة السنة',
    columnSystem: 'النظام',
    columnMinYear: 'أقل صف',
    columnAliases: 'أسماء بديلة',
    regionUrban: 'حضر',
    regionLower: 'وجه بحري',
    regionUpper: 'وجه قبلي',
    regionFrontier: 'حدودي',
    edit: 'تعديل',
    newTrack: 'مسار جديد',
    newSubject: 'مادة جديدة',
    slugHint: 'حروف إنجليزي صغيرة وأرقام وشرطات — ثابت بعد الإنشاء',
    slugImmutable: 'المُعرّف ثابت ومينفعش يتغيّر بعد الإنشاء',
    deleteConfirm: 'نحذف المادة دي؟',
    subjectInUse: 'المادة مرتبطة بمقرر دراسي — المقرر يتحذف الأول',
    saveSuccess: 'اتحفظ',
    saveFailed: 'مقدرناش نحفظ — نحاول تاني',
    academicYearsTitle: 'الصفوف الدراسية',
  },
  media: {
    title: 'مكتبة الوسائط',
    lead: 'الصور بتتحول لـ WebP تلقائيًا وبتتحفظ باسم عشوائي — الاسم الأصلي والبيانات المخفية بتتشال.',
    upload: 'رفع صورة',
    uploading: 'جارٍ الرفع…',
    uploadSuccess: 'اترفعت الصورة',
    uploadFailed: 'مقدرناش نرفع الصورة — تأكد إنها PNG أو JPEG أو WebP أو AVIF أو GIF وأصغر من 8 ميجا',
    /**
     * Why an upload was refused, in words an instructor can act on.
     *
     * `uploadFailed` above is the fallback and was, for a while, the ONLY
     * thing shown — the action threw away the API's reason, so a 12 MB photo
     * and a `.heic` straight off an iPhone both looked like "it just doesn't
     * work". These are the three refusals `media.service.ts` actually issues,
     * mapped in `MediaKeyField.uploadReason`.
     */
    uploadTooLarge: 'الصورة كبيرة أوي — الحد الأقصى ٨ ميجا. صغّرها وحاول تاني.',
    /** صور الآيفون (HEIC) بقت بتتقبل وبتتحوّل على السيرفر لوحدها — الجملة
     *  اللي كانت بتقول «لازم تتحوّل الأول» بقت غلط، والأسوأ إنها كانت
     *  بتحوّل مشكلتنا لشغل على اللي بيرفع. */
    uploadBadType: 'نوع الملف ده مش مدعوم. ابعت صورة (PNG أو JPG أو WEBP أو HEIC).',
    uploadUnreadable: 'مقدرناش نقرا الملف ده كصورة. يمكن يكون مش صورة سليمة.',
    /**
     * A dropped connection, NOT a refusal — so the wording sends the
     * instructor back to the same file rather than to a different one. The
     * upload now goes browser→API directly, which makes this a state a phone
     * on a weak signal will genuinely reach.
     */
    uploadNetwork: 'النت قطع في نص الرفع. نجرّب تاني بنفس الصورة.',
    /** The formats and the ceiling, shown BEFORE anything is picked. */
    uploadHint: 'PNG أو JPG أو WEBP أو GIF — ٨ ميجا كحد أقصى',
    /** Opens the full-size image in its own tab — see `MediaKeyField`. */
    viewImage: 'اعرضها بحجمها',
    /**
     * `<CoverCropper>` — «أقدر أضبط المسافات بتاعتها، أقصها».
     *
     * The crop is OPTIONAL by design, which is why `cropUseOriginal` is a
     * peer of `cropConfirm` rather than a link hidden under it: a picture
     * that is already 16:9 needs nothing done to it, and making everyone
     * pass through a crop step to upload one would be a tax, not a feature.
     */
    cropTitle: 'اقصّ الصورة',
    cropHint: 'اسحب الصورة عشان تحرّكها، والشريط اللي تحت بيكبّرها. اللي جوّه الإطار هو اللي هيتحفظ.',
    cropZoom: 'تكبير',
    cropConfirm: 'تمام، استخدمها',
    cropUseOriginal: 'من غير قص',
    cropCancel: 'إلغاء',
    cropFailed: 'مقدرناش نفتح الصورة عشان نقصّها. تنفع ترفع زي ما هي.',
    dropHint: 'سحب صورة هنا، أو دوسة لاختيار ملف',
    altLabel: 'وصف الصورة',
    altPlaceholder: 'وصف مختصر للصورة',
    archive: 'أرشفة',
    restore: 'استرجاع',
    archived: 'مؤرشفة',
    showArchived: 'اعرض المؤرشف',
    empty: 'مفيش صور لسه',
    dimensions: '{width}×{height}',
    sizeKb: '{kb} ك.ب',
    // `<MediaKeyField>` — picking a cover or a thumbnail from inside another
    // form, rather than from the library page.
    noImage: 'مفيش صورة',
    chooseImage: 'اختيار صورة',
    replaceImage: 'تغيير الصورة',
    removeImage: 'شيل الصورة',

    // ── Permanent delete ──────────────────────────────────────────────
    /**
     * «مسح خالص» — deliberately NOT «حذف».
     *
     * The library already has «أرشفة» beside this button, and an admin
     * skimming two destructive-looking words has to be able to tell which one
     * they can undo. «خالص» is doing the load-bearing work in that pair.
     */
    deleteForever: 'مسح خالص',
    deleteTitle: 'تمسح الصورة خالص؟',
    /**
     * Says what goes and where from, because the difference from archiving is
     * the entire decision being made. «مش هتترجع» is the sentence the whole
     * dialog exists to deliver.
     */
    deleteWarning:
      'الصورة هتتشال من الداتا بيز ومن السيرفر نهائيًا، ومش هتترجع تاني. ولو المطلوب تخبيتها بس من غير مسح، فيه «أرشفة».',
    /**
     * Shown ONLY when the usage check came back non-empty. A second, louder
     * paragraph rather than different wording in the first: an unused image
     * and an image the site is currently rendering are different risks, and
     * flattening them into one sentence would make the warning noise that gets
     * clicked through.
     */
    deleteInUse: 'دي مستخدمة دلوقتي في:',
    deleteInUseTail: 'لو مسحتها، الأماكن دي هتفضل من غير صورة.',
    deleteChecking: 'بنشوف الصورة دي مستخدمة فين…',
    deleteConfirm: 'أيوه، امسحها خالص',
    deleted: 'اتمسحت خالص',
    deleteFailed: 'مقدرناش نمسح الصورة — نحاول تاني',
    /**
     * `MEDIA_USAGE_KINDS` -> Arabic. The API returns kinds, never sentences
     * (Global Constraint 4), and these are the labels the delete dialog lists.
     */
    usageBrandingLogoLight: 'شعار الموقع (الوضع الفاتح)',
    usageBrandingLogoDark: 'شعار الموقع (الوضع الغامق)',
    usageBrandingFavicon: 'أيقونة الموقع',
    usageSeoOgImage: 'صورة المشاركة',
    usageHomeBlock: 'الصفحة الرئيسية',

    // ── Re-crop an asset already in the library ───────────────────────
    /**
     * «عدّل القص» rather than «اقصّ»: the picture has already been cropped
     * once, when it was uploaded, and this reopens that decision.
     */
    recrop: 'تعديل القص',
    recropTitle: 'تعديل قص الصورة',
    /**
     * The bytes change, every reference to the asset does not — which is the
     * fact that decides whether an instructor uses this or uploads a second
     * copy. Worth one sentence.
     */
    recropHint: 'التعديل هيتطبّق في كل مكان الصورة دي مستخدمة فيه.',
    recropLoading: 'بنجيب الصورة الأصلية…',
    recropSuccess: 'اتعدّلت الصورة',
    recropFailed: 'مقدرناش نجيب الصورة عشان نعدّلها — نحاول تاني',
    /**
     * The frame the crop offers, per slot. A favicon is square everywhere a
     * browser paints one, a share card is 1.91:1 by Facebook's spec, and a
     * logo has no one shape — so it gets the free-form option.
     */
    aspectSquare: 'مربّع',
    aspectWide: 'عريض (صورة المشاركة)',
    aspectFree: 'زي ما هي',
  },
  flags: {
    title: 'خصائص التشغيل',
    lead: 'تشغيل أو إيقاف خصائص المنصة من غير أي نشر جديد للكود.',
    toggleSuccess: 'اتحفظت الخاصية',
    toggleFailed: 'مقدرناش نغيّر الخاصية — نحاول تاني',
  },
  /**
   * «منصات المدرّسين» — الشاشة اللي بتوقّع مستند الصلاحيات لستاك مدرّس تاني.
   *
   * الكوبي هنا بتتكلم مع صاحب السوفتوير نفسه، مش مع مدرّس ولا طالب — وعشان
   * كده بتسمّي المتغيّرات ولوحة Dokploy بالاسم. دي الشاشة الوحيدة في اللوحة
   * اللي القارئ بتاعها بيعرف إن فيه ستاكات تانية أصلًا.
   */
  platforms: {
    /**
     * «كل مدرّس رفع كام جيجا ويتكلّف كام في الشهر» — to bill each teacher for
     * the storage that lands on the owner's Cloudflare account.
     */
    usageTitle: 'فيديوهات المدرّسين — المساحة والتكلفة',
    /** `{cost}` Cloudflare's rate, `{price}` what a teacher pays — both dollars per GB-month. */
    usageLead: 'الأرقام من كلاودفلير نفسه. التخزين عليك بـ{cost} دولار للجيجا في الشهر، والمدرّس بيدفع الضعف: {price}. المشاهدة ببلاش.',
    usageSelf: 'منصتك',
    usageTeacher: 'المدرّس',
    usageStored: 'متخزّن دلوقتي',
    usageFiles: 'ملف',
    /** Stored now × the row's rate: what a full month costs if nothing changes. */
    usageMonthly: 'في الشهر بالمساحة دي',
    usageThisMonth: 'الشهر ده لحد دلوقتي',
    usageLastMonth: 'الشهر اللي فات',
    /** Under a teacher's name: the money columns are what he PAYS, not the cost. */
    usageCharged: 'بسعر المدرّس (الضعف)',
    /** Under «منصتك»: the money columns are the cost itself. */
    usageAtCost: 'بالتكلفة',
    usageTotal: 'هتحصّله من المدرّسين',
    usageFreeTier: 'أول ١٠ جيجا في الحساب كله ببلاش كل شهر — دي بتقلّل فاتورتك إنت، مش حساب المدرّسين.',
    usageNotConfigured: 'الشاشة دي محتاجة مفتاح قراية من كلاودفلير عشان تجيب الأرقام.',
    usageNotConfiguredHint: 'اعمل API Token بصلاحية «Account Analytics: Read» على حسابك، وحطه في إعدادات ستاكك باسم:',
    usageFailed: 'كلاودفلير مردّش دلوقتي — جرّب تاني بعد شوية.',
    title: 'منصات المدرّسين',
    lead:
      'كل مدرّس عنده منصة لوحده على السيرفر. من هنا بتعمل مدرّس جديد، ' +
      'وبتتابع منصاتهم، وبتقرر الفيتشرز اللي تشتغل عند كل واحد.',
    /** Heading over the signing form, now that it shares the screen with the
     *  teacher list. */
    signTitle: 'الصلاحيات',
    signLead: 'علّم اللي يشتغل عند المدرّس، والمستند بيتوقّع بمفتاحك.',
    tenantLabel: 'المنصة',
    tenantHint: 'المفتاح ده لازم يساوي TENANT_KEY بتاع ستاكه بالحرف، وإلا المستند بيترفض.',
    tenantChoose: 'اختار منصة',
    noTenants: 'مفيش منصات متسجّلة هنا لسه.',
    noTenantsHint:
      'الليستة بتتقرا من CONTROL_PLANE_TENANTS على ستاكك، سطر لكل مدرّس بالشكل ' +
      'tenant-key=اسم المدرّس.',
    featuresTitle: 'الفيتشرز',
    featuresLead: 'علّم اللي تشتغل عنده. اللي مش متعلّم مابيظهرش عنده أصلًا — مش بيرد «ممنوع».',
    /** الخانة دي بدأت فين — عشان «شيلت العلامة» تبقى قرار واضح، مش نفس
     *  الشكل في الحالتين. */
    defaultOn: 'من غير مستند، دي شغّالة عنده.',
    defaultOff: 'من غير مستند، دي مقفولة عنده.',
    daysLabel: 'المستند صالح كام يوم',
    daysHint:
      'بعدها الستاك بيرجع للافتراضي لوحده — يعني اللي قفلته هنا هيفتح تاني. ' +
      'جدّده قبل ما يخلص.',
    sign: 'وقّع المستند',
    signing: 'بنوقّع…',
    signFailed: 'مقدرناش نوقّع المستند',
    /** Both failures point at the same field: مش موجود، أو موجود ومش مفتاح
     *  Ed25519. اللي هيقرا دي هو صاحب اللوحة نفسه. */
    missingKey:
      'مفتاح التوقيع مش موجود أو مش مظبوط. راجع CONTROL_PLANE_PRIVATE_KEY في إعدادات منصتك.',
    notOwner: 'الشاشة دي بتشتغل على منصة صاحب السوفتوير بس.',
    tokenTitle: 'المستند',
    tokenHint:
      'انسخه وحطه في TENANT_ENTITLEMENTS في إعدادات ستاك المدرّس على Dokploy، ' +
      'وبعدين اعمل Redeploy للستاك.',
    tokenRebuildNote:
      'الستاك لازم يعيد النشر عشان يقرا المستند — إعادة تشغيل الحاوية لوحدها مش كفاية.',
    expiresAt: 'صالح لحد',
    copy: 'نسخ',
    copied: 'اتنسخ',
    /** Beside the sign button when Dokploy is connected: the token goes
     *  straight into the stack instead of through the owner's clipboard. */
    apply: 'وقّع وحطّه في منصته على طول',
    applying: 'بنحطّه…',
    applied: 'اتحط في إعدادات منصته، والنشر بدأ. هيشتغل بعد ما النشر يخلص (حوالي ١٠ دقايق).',
    applyFailed: 'اتوقّع بس مقدرناش نحطه في منصته — انسخه وحطه بإيدك.',
  },
  /**
   * «المدرّسين» على شاشة المنصات، وشاشة «مدرّس جديد» — الكونترول بلين اللي
   * بيعمل ستاك كامل لمدرّس من فورم واحد، عن طريق Dokploy وكلاودفلير.
   *
   * زي `platforms` فوق: القارئ هو صاحب السوفتوير نفسه، فالكوبي بتسمّي Dokploy
   * والمتغيّرات بالاسم.
   */
  tenants: {
    listTitle: 'المدرّسين',
    listLead: 'كل منصة هنا ستاك لوحده على السيرفر: داتابيز لوحدها، وإعدادات لوحدها، ودومين لوحده.',
    newTeacher: 'مدرّس جديد',
    empty: 'لسه مفيش مدرّسين على Dokploy.',
    /** Dokploy is not connected — the list falls back to CONTROL_PLANE_TENANTS. */
    notConnected: 'وصّل Dokploy عشان تشوف حالة كل منصة وتعمل مدرّسين جداد من هنا.',
    notConnectedHint:
      'اعمل API key من Dokploy (Settings ← Profile ← API/CLI) وحطّه في إعدادات ستاكك باسم CONTROL_PLANE_DOKPLOY_KEY، وبعدين Redeploy.',
    unreachable: 'Dokploy مردّش دلوقتي، فالحالة مش ظاهرة.',
    open: 'افتح الموقع',
    openAdmin: 'لوحته',
    /** «لوحته» could not sign the one-minute key, or Dokploy does not know the
     *  stack's address. Plain text on a blank tab — nothing else is there. */
    openAdminFailed: 'مقدرناش نفتح لوحته دلوقتي. اتأكد إن Dokploy متوصّل وإن CONTROL_PLANE_PRIVATE_KEY موجود، وجرّب تاني.',
    redeploy: 'إعادة نشر',
    redeploying: 'بنبدأ النشر…',
    redeployed: 'النشر بدأ — بياخد حوالي ١٠ دقايق.',
    redeployFailed: 'Dokploy رفض يبدأ النشر.',
    edit: 'تعديل',
    editTitle: 'اسم المدرّس والمادة',
    editLead: 'الاتنين بيتبنوا جوّه الموقع نفسه، فالحفظ بيعمل نشر جديد للمنصة (حوالي ١٠ دقايق).',
    editSave: 'احفظ وانشر',
    editSaving: 'بنحفظ…',
    editSaved: 'اتحفظ — النشر بدأ، والاسم الجديد هيبان بعد ما يخلص.',
    editFailed: 'مقدرناش نحفظ التعديل.',
    finalize: 'إنهاء الإعداد',
    finalizing: 'بنقفل الإعداد…',
    finalized: 'بيانات الدخول الأولى اتشالت من إعدادات منصته.',
    finalizedZone: 'بيانات الدخول الأولى اتشالت، والدومين اتقفل على HTTPS بس.',
    finalizeFailed: 'مقدرناش نكمّل إنهاء الإعداد.',
    /** ADMIN_EMAIL/ADMIN_PASSWORD are still in that stack's environment. */
    pendingHandover: 'باسورد الدخول الأول لسه في إعدادات منصته. بعد ما يدخل ويغيّره، دوس «إنهاء الإعداد».',
    lastDeploy: 'آخر نشر',
    neverDeployed: 'لسه ماتنشرتش',
    status: {
      done: 'شغّالة',
      running: 'بتتبني دلوقتي',
      error: 'آخر نشر وقع',
      idle: 'مستنية أول نشر',
      unknown: 'حالتها مش معروفة',
    },
    /** `{date}` — when the signed entitlements document runs out. */
    entitlementsUntil: 'الصلاحيات موقّعة لحد {date}',
    entitlementsExpired: 'مستند الصلاحيات خلص — الافتراضي رجع شغّال لوحده.',
    entitlementsSoon: 'مستند الصلاحيات هيخلص يوم {date} — جدّده.',
    entitlementsNone: 'من غير مستند صلاحيات — الافتراضي شغّال.',
    webhookTitle: 'لينك النشر',
    webhookHint:
      'ده اللي بيخلّي منصته تتحدّث مع كل نشرة على main. لازم يبقى في DOKPLOY_TENANT_DEPLOY_URLS على GitHub (سطر لكل مدرّس).',
    copy: 'نسخ',
    copied: 'اتنسخ',

    // ── «مدرّس جديد» ────────────────────────────────────────────────────
    newTitle: 'مدرّس جديد',
    newLead:
      'اكتب بيانات المدرّس والدومين، والمنصة بتتعمل لوحدها: ستاك كامل على السيرفر بإعدادات وأسرار جديدة، ' +
      'والدومين بيتوصّل، وأول نشر بيبدأ. أول نشر بياخد حوالي ١٠ دقايق.',
    back: 'رجوع للمنصات',
    sectionTeacher: 'المدرّس',
    sectionTeacherNote: 'الاسم ده هيتكتب مكان اسمك في كل حتة على منصته.',
    displayName: 'اسم المدرّس زي ما هيظهر للطلبة',
    displayNameHint: 'مثال: م. محمد حسن',
    subject: 'المادة',
    subjectHint: 'المادة اللي هيشرحها — بتظهر في عنوان الموقع ونتايج جوجل، وبتتفتح لكل المسارات والسنين.',
    subjectChoose: 'اختار المادة',
    grades: 'الصفوف اللي بيدرّسها',
    gradesHint:
      'سيبها فاضية لمدرّس ثانوي عادي (الطالب بيختار النظام والسنة). لو علّمت صفوف، الطالب بيختار صفه من دول بس، ' +
      'والصفحة الرئيسية بتعرض كارت لكل صف. الإعدادي بيتفتح لوحده لو علّمته.',
    summaryGrades: 'الصفوف',
    adminName: 'اسمه في حساب الأدمن',
    adminEmail: 'إيميل الدخول للوحة',
    adminEmailHint: 'بيدخل بيه على لوحة التحكم. الباسورد بيتعمل لوحده وهيظهرلك مرة واحدة بعد ما المنصة تتعمل.',
    whatsapp: 'رقم واتساب الطلبة (اختياري)',
    whatsappHint: 'بالصيغة الدولية من غير مسافات، زي ‎+201000000000‎ — ده اللي بيظهر في الموقع للتواصل.',
    sectionDomain: 'الدومين',
    sectionDomainNote: 'دومين أساسي بتاعه هو. لو لسه ماعندوش، ساب-دومين مؤقت تحت دومينك بيشتغل لحد ما يجيبه (مستوى واحد بس).',
    appHost: 'دومين الموقع',
    appHostHint: 'الدومين لوحده من غير أي حاجة قبله ولا بعده.',
    mediaHost: 'دومين الملفات المرفوعة',
    mediaHostHint: 'لازم يبقى غير دومين الموقع — بيتملا لوحده بكلمة media قبل دومين الموقع.',
    key: 'مفتاح المنصة',
    keyHint: 'حروف إنجليزي صغيرة وأرقام وشرطة. بيتكتب في الإعدادات والسجلات، ومايتغيّرش بعد كده.',
    sectionFeatures: 'الفيتشرز',
    sectionFeaturesNote: 'نفس مستند الصلاحيات — بيتوقّع ويتحط في منصته من أول يوم، صالح سنة.',
    sectionLook: 'شكل الصفحة الرئيسية',
    sectionLookNote: 'منصته بتطلع بالشكل ده من أول يوم، وهو يقدر يغيّره بعد كده من إعداداته.',
    lookPreset: 'نسخة الصفحة',
    lookAccent: 'اللون الأساسي',
    /** Hints written for a NEW teacher's page — the settings screen's own
     *  hints describe the owner's live page and mention code. */
    lookBoardHint: 'بلوكات لون صريحة ورا بعض، الكلام في النص، وتايلات سنين كبيرة.',
    lookClassicHint: 'شاشة أولى غامقة باسمه، وبعدها كروت الكورسات والسنين.',
    lookStudioHint: 'صفحة فاتحة، وصورة المدرّس كبيرة من أول الشاشة.',
    lookRuqaaHint: 'خط الرقعة وزخرفة ذهبي، والصفوف أقواس.',
    lookKurrasaHint: 'ورق مسطّر وورق لاصق ملوّن — شكل مدرسي.',
    lookTaifHint: 'ألوان كبيرة وحركة هادية، شكل حديث.',
    lookSabbooraHint: 'سبّورة وطباشير — شكل الفصل.',
    lookRihlaHint: 'الصفوف محطات على طريق.',
    lookNujoomHint: 'سما ونجوم، والصفوف كوكبة.',
    lookNeonHint: 'صفحة غامقة بشكل شاشة كود — لمدرّسين البرمجة بس.',
    errPresetNeon: '«الترمينال» لمدرّسين البرمجة بس — اختار نسخة تانية',
    sectionExtras: 'إضافات',
    shareKeys: 'شغّل المساعد والصوت بمفاتيحي',
    shareKeysHint: 'مفاتيح الذكاء الاصطناعي بتاعتك بتتنسخ لمنصته، فالمساعد يشتغل من أول يوم — والاستهلاك بيتحسب عليك.',
    socialsTitle: 'حساباته (اختياري)',
    youtube: 'يوتيوب',
    instagram: 'إنستجرام',
    tiktok: 'تيك توك',
    facebook: 'فيسبوك',
    whatsappChannel: 'قناة واتساب',
    summaryTitle: 'هتتعمل كده',
    summarySite: 'الموقع',
    summaryMedia: 'الملفات',
    summaryKey: 'المفتاح',
    summaryDatabase: 'الداتابيز',
    summarySubject: 'المادة',
    summaryDns: 'الـDNS',
    summaryDnsAuto: 'تلقائي على كلاودفلير',
    summaryDnsManual: 'عليك (كلاودفلير مش متوصّل)',
    summaryEmpty: 'اكتب الدومين وهيبان هنا.',
    submit: 'اعمل المنصة',
    submitting: 'بنعمل المنصة…',
    notOwner: 'الشاشة دي بتشتغل على منصة صاحب السوفتوير بس.',
    notConnectedNew: 'عمل مدرّس جديد محتاج Dokploy يكون متوصّل بستاكك.',

    // ── Validation ──────────────────────────────────────────────────────
    errDisplayName: 'اكتب اسم المدرّس',
    errSubject: 'اختار المادة اللي هيشرحها',
    errAdminName: 'اكتب الاسم',
    errEmail: 'الإيميل ده مش مظبوط',
    errPhone: 'الرقم لازم يبدأ بـ‎+‎ وكود الدولة، من غير صفر بعده — زي ‎+201000000000‎',
    errHost: 'اكتب الدومين لوحده، من غير https:// ولا /',
    errSameHost: 'دومين الملفات لازم يبقى غير دومين الموقع',
    errOwnerHost: 'ده دومينك إنت — اكتب دومين المدرّس، أو ساب-دومين مؤقت زي arabito.دومينك (مستوى واحد، ومش www أو media أو video أو panel)',
    errKey: 'حروف إنجليزي صغيرة وأرقام وشرطة بس، من ٢ لـ٣١ حرف',
    errKeyReserved: 'المفتاح ده محجوز',
    errKeyTaken: 'فيه منصة تانية بالمفتاح ده',
    errHostTaken: 'الدومين ده متوصّل بمنصة تانية على Dokploy',
    errUrl: 'لينك كامل بيبدأ بـhttps://',

    // ── The run ─────────────────────────────────────────────────────────
    runTitle: 'بنعمل المنصة',
    steps: {
      env: 'الإعدادات والأسرار اتولّدت وعدّت من الفحص',
      project: 'مشروع على Dokploy',
      compose: 'الستاك اتعمل من نفس الكود ونفس البرانش',
      environment: 'الإعدادات اتحطّت في الستاك',
      domains: 'الدومينات اتوصّلت بالستاك',
      dns: 'الـDNS على كلاودفلير',
      deploy: 'أول نشر بدأ',
    },
    stepSkipped: 'اتعدّت',
    stepFailed: 'وقعت',
    /** A re-run found the stack already there and kept its secrets. */
    stepReused: 'كانت موجودة — سبناها زي ما هي',
    failedTitle: 'وقفنا في النص',
    failedHint:
      'اللي اتعمل اتعمل ومش هيتكرر. صلّح السبب ودوس «اعمل المنصة» تاني بنفس البيانات — هنكمّل من مكان ما وقفنا.',
    doneTitle: 'المنصة اتعملت',
    doneLead: 'أول نشر شغّال دلوقتي. الصفحة دي بتتابعه لوحدها.',
    credentialsTitle: 'بيانات دخول المدرّس',
    credentialsHint: 'هتظهر هنا مرة واحدة بس. ابعتهاله وقوله يغيّر الباسورد أول ما يدخل.',
    loginAt: 'يدخل من',
    /**
     * The hand-over message, ready to paste. `{url}` `{login}` `{email}`
     * `{password}`. Neutral wording on purpose — the teacher may be a woman,
     * so no masculine imperative («ادخل»، «غيّر»).
     */
    handoverMessage:
      'أهلًا! المنصة بتاعتك جاهزة: {url}\n' +
      'الدخول للوحة التحكم: {login}\n' +
      'الإيميل: {email}\n' +
      'الباسورد: {password}\n' +
      'لازم الباسورد يتغيّر بعد أول دخول.',
    copyMessage: 'انسخ رسالة للمدرّس',
    sendWhatsapp: 'ابعتها واتساب',
    email: 'الإيميل',
    password: 'الباسورد',
    nextTitle: 'الباقي عليك',
    nextNameservers:
      'الدومين اتضاف لحساب كلاودفلير بتاعك. غيّر الـNameservers عند شركة الدومين للاتنين دول — من غيرها الموقع مش هيفتح:',
    nextDnsManual: 'كلاودفلير مش متوصّل، فالـDNS عليك: سجلين A متبرتقنين (Proxied) للدومينين دول على IP السيرفر.',
    nextDnsConflict: 'فيه سجل DNS موجود قبل كده على الاسم ده بقيمة تانية — ماغيّرناهوش. راجعه بإيدك:',
    nextWebhook: 'ضيف لينك النشر ده في DOKPLOY_TENANT_DEPLOY_URLS على GitHub، عشان منصته تتحدّث مع كل نشرة:',
    nextBackups: 'فعّل النسخ الاحتياطي من تبويب Backups في Dokploy على باكِت R2 لوحده (مش prefix في باكِت مشترك).',
    nextWhatsapp: 'المدرّس يربط رقم الواتساب من لوحته: الإعدادات ← واتساب.',
    nextFinalize: 'بعد ما يدخل ويغيّر الباسورد، ارجع لشاشة المنصات ودوس «إنهاء الإعداد».',
    watchTitle: 'أول نشر',
    watchRunning: 'بيتبني دلوقتي…',
    watchDone: 'النشر خلص',
    watchError: 'النشر وقع — افتح تبويب Deployments في Dokploy عشان تشوف السبب.',
    watchLive: 'الموقع بيرد',
    watchNotYet: 'الموقع لسه مابيردش — طبيعي لحد ما الـDNS والشهادة يخلصوا.',
  },
  navigation: {
    title: 'القوائم',
    lead: 'عناصر القائمة — اسحب لإعادة الترتيب على مستويين.',
    newItem: 'عنصر جديد',
    newChild: 'عنصر فرعي',
    editItem: 'تعديل العنصر',
    label: 'النص الظاهر',
    href: 'الرابط',
    hrefHint: 'رابط داخلي بيبدأ بـ / زي /courses',
    icon: 'الأيقونة (اختياري)',
    parent: 'العنصر الأب',
    noParent: 'بدون — مستوى أول',
    visibleTo: 'يظهر لمين',
    visibleToHint: 'من غير أي صلاحية محددة، العنصر يظهر للجميع',
    published: 'منشور',
    archiveConfirm: 'نأرشف العنصر ده؟',
    archived: 'اتأرشف العنصر',
    archiveUndo: 'تراجع',
    restored: 'اترجع العنصر',
    saveFailed: 'مقدرناش نحفظ — نحاول تاني',
    saveSuccess: 'اتحفظ',
    emptyChildren: 'مفيش عناصر فرعية',
  },
  home: {
    title: 'الصفحة الرئيسية',
    lead: 'ترتيب أقسام الصفحة الرئيسية — اسحب لإعادة الترتيب.',
    addBlock: 'أضف قسم',
    preview: 'معاينة',
    emptyTitle: 'الصفحة الرئيسية لسه شغّالة بالترتيب الافتراضي',
    emptyBody:
      'الزوار بيشوفوا الصفحة كاملة عادي. دوسة هنا بتحوّل أقسامها لصفوف بتتربّت وبتتعدّل نصوصها وبيتخبّى منها اللي ملوش لزوم.',
    emptyCta: 'نبدأ من الصفحة الحالية',
    seeding: 'جارٍ التجهيز…',
    seeded: 'الأقسام اتجهّزت',
    published: 'منشور',
    unpublished: 'مسودة',
    publish: 'انشر',
    unpublish: 'إلغاء النشر',
    archiveConfirm: 'نأرشف القسم ده؟',
    archived: 'اتأرشف القسم',
    restored: 'اترجع القسم',
    saveSuccess: 'اتحفظ',
    saveFailed: 'مقدرناش نحفظ — نحاول تاني',
    blockTypeHero: 'قسم البداية',
    blockTypeWhyRail: 'ليه تتعلم هنا',
    blockTypeCourseGrid: 'شبكة كورسات',
    blockTypeBooks: 'قسم الكتب',
    blockTypeInstructor: 'كارت المحاضر',
    blockTypeYearTracks: 'مسارات الصفوف',
    blockTypeHonorBoard: 'لوحة الشرف',
    blockTypeAbout: 'نبذة عن المحاضر',
    blockTypeStats: 'إحصائيات',
    blockTypeTestimonials: 'آراء الطلبة',
    blockTypeFaq: 'أسئلة شائعة',
    blockTypeCta: 'دعوة لإجراء',
    /** Shown instead of a form for `instructor` and `yearTracks`. */
    placementOnly:
      'القسم ده بيبني نفسه من الكورسات والهيكل الدراسي، فمفيش نصوص تتعدّل فيه. اللي بيتحكم فيه هنا هو مكانه في الصفحة، ونشره من عدمه.',
    /**
     * `honorBoard` is placement-only too, but NOT for the same reason, so it
     * does not share the line above: the board is not built from the catalogue,
     * it is built from exam results that do not exist yet. An admin looking at
     * this dialog is deciding where a section that is currently EMPTY sits, and
     * that is the one fact they need before they publish it.
     */
    placementOnlyHonorBoard:
      'لوحة الشرف بتتملي لوحدها من نتايج امتحان الشهر، فمفيش نصوص تتعدّل فيها. دلوقتي هي فاضية وبتقول إنها هتبدأ بعد امتحان الجمعة — اللي بيتحكم فيه هنا هو مكانها في الصفحة، ونشرها من عدمه.',
    keyLabel: 'مُعرّف القسم',
    keyHint: 'حروف إنجليزي صغيرة وأرقام وشرطات — ثابت بعد الإنشاء',
    headline: 'العنوان الرئيسي',
    subheadline: 'العنوان الفرعي',
    ctaLabel: 'نص الزرار',
    ctaHref: 'رابط الزرار',
    blockTitle: 'عنوان القسم',
    statLabel: 'التسمية',
    statValue: 'القيمة',
    addStat: 'أضف إحصائية',
    testimonialName: 'الاسم',
    testimonialBody: 'الرأي',
    addTestimonial: 'أضف رأي',
    faqQuestion: 'السؤال',
    faqAnswer: 'الإجابة',
    addFaq: 'أضف سؤال',
    removeItem: 'حذف',
    /** «قسم الكتب» — how many covers the strip runs before the CTA. */
    bookLimit: 'عدد الكتب',
    courseLimit: 'أقصى عدد كورسات معروضة',
    // ── fields the new section blocks add ────────────────────────────────
    // `blockLead`, not `lead` — `admin.home.lead` above is the SCREEN's own
    // description ("drag to reorder"), and this is a field label inside a
    // block's edit form. Two different strings, so two different keys.
    eyebrow: 'السطر الصغير فوق العنوان',
    blockLead: 'الفقرة التعريفية',
    leadSecondary: 'فقرة تانية (اختيارية)',
    titleAccent: 'الجزء الملوّن من العنوان',
    rotating: 'الأسطر المتبدّلة',
    addRotating: 'أضف سطر',
    rotatingHint: 'السطر التاني في العنوان بيلف على دول. وتفضل فاضية لو المطلوب عنوان ثابت.',
    secondaryCtaLabel: 'نص الزرار التاني',
    secondaryCtaHref: 'رابط الزرار التاني',
    heroStats: 'الأرقام تحت الأزرار',
    addHeroStat: 'أضف رقم',
    featureTitle: 'عنوان الميزة',
    featureBody: 'شرح الميزة',
    addFeature: 'أضف ميزة',
    aboutBody1: 'الفقرة الأولى',
    aboutBody2: 'الفقرة التانية',
    aboutRole: 'الصفة تحت الاسم',
    aboutChips: 'الوسوم',
    aboutImage: 'صورة القسم',
    aboutImageHint: 'اختيارية، وبتظهر بالعرض فوق الكلام. من غيرها القسم بيبان كلام بس.',
    addChip: 'أضف وسم',
  },
  audit: {
    title: 'سجل النشاط',
    lead: 'كل تغيير في لوحة التحكم بيتسجل هنا، ومتسلسل بحيث أي تعديل عليه بعد كده بيتكشف.',
    chainOk: 'سلسلة السجل سليمة',
    chainOkCount: '{n} صف',
    chainBroken: 'سلسلة السجل اتكسرت',
    chainBrokenAt: 'أول صف مكسور: {id}',
    verifyButton: 'تحقق من السلسلة',
    verifying: 'جارٍ التحقق…',
    verifyHint: 'السجل كبير — دوسة على الزرار بتتحقق من السلسلة',
    columnTime: 'الوقت',
    columnActor: 'المستخدم',
    columnAction: 'الإجراء',
    columnResource: 'العنصر',
    columnOutcome: 'النتيجة',
    columnMetadata: 'تفاصيل',
    columnHash: 'البصمة',
    outcomeSuccess: 'نجح',
    outcomeFailure: 'فشل',
    outcomeDenied: 'اتمنع',
    noActor: 'النظام',
    filterAction: 'الإجراء',
    filterResourceType: 'نوع العنصر',
    filterActor: 'المستخدم',
    filterOutcome: 'النتيجة',
    /** The date range — validated and applied server-side since the endpoint
     *  shipped, and unreachable until now because nothing sent it. */
    filterFrom: 'من يوم',
    filterTo: 'لحد يوم',
    filterAll: 'الكل',
    viewMetadata: 'اعرض التفاصيل',
  },
  /**
   * `/admin/errors` — «إيه اللي بايظ، وإيه سببه».
   *
   * The screen that did not exist. Before it, a failure a student saw left one
   * of two traces: a line in a container log nobody reads until something is
   * already known to be wrong, or — for an error thrown while React was
   * rendering in the browser — nothing at all. The instructor found out when a
   * student told him, days later, without a route or a device or a count.
   *
   * So the wording is aimed at triage and not at reassurance: what broke, where,
   * how many students, how recently, and is it still happening.
   */
  /**
   * «الفيديوهات» — every uploaded lecture and what the bucket holds for it.
   *
   * Written for the question the owner actually asked: «إيه اللي متخزّن وبكام،
   * وأمسح إيه». So the numbers lead, the leftovers are named as money being
   * paid for nothing, and the delete says plainly that it cannot be undone.
   */
  videos: {
    /** «ارفع فيديو» — upload here first, put it on a lecture later. */
    upload: 'ارفع فيديو',
    uploadHint: 'ارفع الفيديو هنا، ولما يخلص تجهيزه هيتنقل لـ«محفوظة» وتحطه في أي محاضرة.',
    uploadStarted: 'بيترفع — هتلاقيه تحت. لما يخلص تجهيزه هيتنقل لـ«محفوظة».',
    uploadFailed: 'الرفع مابدأش. جرّب تاني.',
    uploadTooBig: 'الفيديو أكبر من المسموح.',
    uploadWrongType: 'ده مش ملف فيديو.',
    libraryUpload: 'رفع مباشر — لسه مش في محاضرة',
    /** «اترفع قد إيه» — an upload's progress on this screen, read from the bucket. */
    progress: {
      sentOf: '{sent} من {total}',
      live: 'بيترفع من الجهاز ده',
      elsewhere: 'بيترفع من تاب أو جهاز تاني',
      lastPart: 'آخر جزء وصل {ago}',
      agoNow: 'دلوقتي',
      agoMinutes: 'من {n} دقيقة',
      agoHours: 'من {h} ساعة و{m} دقيقة',
      stoppedTitle: 'الرفع واقف',
      stoppedHint: 'اختار نفس الملف من الجهاز ده أو أي جهاز تاني، وهيكمّل من {sent} مش من الأول.',
      resume: 'كمّل الرفع',
      resumeWrongFile: 'ده مش نفس الملف — لازم يكون نفس الفيديو بنفس الحجم ({total}).',
      resumeStarted: 'الرفع كمّل — تقدر تتابعه هنا أو في المربع اللي تحت.',
      resumeFailed: 'مقدرناش نكمّل الرفع. جرّب تاني.',
      noParts: 'الرفع اتقطع قبل ما أول جزء يوصل. امسحه وارفعه من الأول.',
      checking: 'بنشوف اترفع قد إيه…',
      sealing: 'الملف وصل كله — بيتجهّز دلوقتي.',
    },
    /** «شغّل» — watch any video on this screen. */
    play: 'شغّل',
    playTitle: 'مشاهدة الفيديو',
    eyebrow: 'المحتوى',
    title: 'الفيديوهات',
    subtitle: 'كل فيديو اترفع على المنصة، حجمه قد إيه، وفي أنهي محاضرة.',
    statTotal: 'المساحة كلها',
    statCount: 'فيديو في محاضرات',
    statCost: 'تكلفة التخزين في الشهر تقريبًا',
    statCostHint: 'المساحة من كلاودفلير نفسه، والتخزين بـ٠٫٠١٥ دولار للجيجا في الشهر. المشاهدة ببلاش.',
    /**
     * The same card on a teacher's stack — what HE pays, every month, at the
     * price the owner charges (`TENANT_USD_PER_GB_MONTH`), not Cloudflare's.
     */
    statCostTenant: 'هتدفعها كل شهر',
    /** `{price}` — dollars per GB-month, e.g. `0.03`. */
    statCostTenantHint: '{price} دولار لكل جيجا متخزّنة، بتتحسب كل شهر على المساحة اللي فوق. المشاهدة ببلاش.',
    perMonth: 'في الشهر',
    unitGb: 'جيجا',
    unitMb: 'ميجا',
    storageUnread: 'مقدرناش نقرا التخزين دلوقتي — المساحة هنا من غير الملفات الزيادة.',
    listTitle: 'في المحاضرات',
    empty: 'لسه مفيش فيديو اترفع.',
    emptyHint: 'أول محاضرة تترفع من صفحة الكورس هتظهر هنا بحجمها.',
    openLesson: 'افتح المحاضرة',
    status: {
      uploading: 'بيترفع',
      pending: 'مستني دوره',
      mirroring: 'بيتجهز',
      ready: 'جاهز',
      failed: 'وقع',
      disabled: 'متوقف',
    },
    quality: '{height}p',
    orphansTitle: 'ملفات من غير محاضرة',
    orphansHint:
      'دي فيديوهات محاضرتها أو الكورس بتاعها اتمسح، والملفات فضلت في التخزين بتتحسب كل شهر. مسحها مش هيأثر على أي طالب.',
    orphanLabel: 'فيديو من غير محاضرة',
    delete: 'امسح',
    deleteTitle: 'تمسح الفيديو ده؟',
    deleteBody:
      'الملفات هتتمسح من التخزين خالص، والمحاضرة هتفضل موجودة من غير فيديو. مفيش رجوع في الخطوة دي.',
    deleteOrphanBody: 'الملفات دي مش مربوطة بأي محاضرة. هتتمسح من التخزين خالص، ومفيش رجوع.',
    /** «محفوظة» — taken off a lesson but kept, to be put back. */
    archivedTitle: 'محفوظة',
    archivedHint: 'فيديوهات اتشالت من محاضراتها بس اتحفظت. تقدر ترجّع أي واحد لأي محاضرة فيديو، أو تمسحه خالص.',
    archivedFrom: 'كانت على: {lesson} — {course}',
    restore: 'رجّعه لمحاضرة',
    restoreTitle: 'ترجّع الفيديو ده لأنهي محاضرة؟',
    restoreBody: 'لو المحاضرة عليها فيديو دلوقتي، هيتحفظ هنا مكانه — مش هيتمسح.',
    restorePick: 'اختار المحاضرة',
    restoreHasVideo: '(عليها فيديو)',
    restoreConfirm: 'رجّعه',
    restored: 'الفيديو رجع للمحاضرة',
    deleteArchivedBody: 'الفيديو ده هيتمسح من التخزين خالص، ومش هتقدر ترجّعه تاني.',
    deleteConfirm: 'امسح نهائيًا',
    /**
     * The views strip above the list and the numbers on each row — the same
     * figures as «التحليلات ← الفيديوهات», over its default window, shown only
     * to a session that may read analytics.
     */
    statsLead: 'آخر ٢٨ يوم',
    statsViews: 'مشاهدة',
    statsWatchHours: 'ساعة مشاهدة',
    statsViewers: 'طالب اتفرّج',
    statsOpen: 'كل الإحصائيات',
    rowViews: '{n} مشاهدة',
    rowWatched: 'اتشاف منه {p}',
    rowNoViews: 'لسه محدش اتفرّج',
    rowStats: 'الإحصائيات',
    back: 'رجوع',
    deleted: 'اتمسح الفيديو',
    busy: 'الفيديو ده لسه بيترفع أو بيتجهز — استنى لما يخلص',
    errorGeneric: 'حصلت مشكلة ومقدرناش نمسح. جرّب تاني.',
  },
  errors: {
    eyebrow: 'المراقبة',
    title: 'الأعطال',
    subtitle: 'كل مشكلة ظهرت لطالب — إيه هي، في أنهي صفحة، وحصلت كام مرة.',
    filterOpen: 'المفتوحة',
    filterResolved: 'المتقفلة',
    filterAll: 'الكل',
    /** The two numbers the page leads with. */
    statOpen: 'مشاكل مفتوحة',
    // Distinct faults seen in the window, not occurrences of them — see the
    // `count` in `DiagnosticsService.list` for why the sum it replaced could
    // not mean what this label used to say.
    statLast24h: 'عطل ظهر في آخر ٢٤ ساعة',
    empty: 'مفيش أي عطل',
    emptyHint: 'مفيش مشكلة اتسجّلت لحد دلوقتي. الصفحة دي بتتملى لوحدها أول ما حاجة تقع عند أي حد.',
    emptyResolved: 'مفيش حاجة متقفلة',
    /** Row furniture. */
    occurrences: 'مرة',
    firstSeen: 'أول مرة',
    lastSeen: 'آخر مرة',
    route: 'الصفحة',
    digest: 'كود العطل',
    device: 'الجهاز',
    student: 'الطالب',
    signedOut: 'زائر مش مسجّل',
    resolve: 'اعتبرها اتحلّت',
    resolveAll: 'اعتبر الكل اتحل',
    reopen: 'رجّعها مفتوحة',
    resolvedAt: 'اتقفلت',
    /**
     * What each kind MEANS, in the instructor's terms rather than the
     * framework's. «server» and «client» are not words he has to learn: what
     * matters is whether the fix is on the server or in the page, and whether
     * it was simply too slow.
     */
    kindServer: 'عطل في السيرفر',
    kindClient: 'عطل في الصفحة نفسها',
    kindTimeout: 'السيرفر اتأخر ومردّش',
    /** Shown under a timeout row — the one kind with a known cause. */
    kindTimeoutHint: 'الطلب عدّى ١٥ ثانية من غير رد، فالصفحة بطّلت استنيان. غالبًا الـ API كان واقع أو بطيء وقتها.',
  },

  profile: {
    title: 'الملف الشخصي',
    subtitle: 'بيانات الحساب، وكلمة السر، والجلسات المفتوحة.',
    accountInfo: 'بيانات الحساب',
    name: 'الاسم',
    email: 'البريد الإلكتروني',
    phone: 'رقم الموبايل',
    role: 'الدور',
    activeSessions: 'الجلسات المفتوحة',
    memberSince: 'الحساب اتعمل في',
    editProfile: 'تعديل البيانات',
    saveProfile: 'حفظ البيانات',
    profileSaved: 'البيانات اتحفظت',
    /* The password fields moved to `copy/admin-account.ts` with the section
       itself; these stay for a tab still running the previous build. */
    changePassword: 'تغيير كلمة السر',
    currentPassword: 'كلمة السر الحالية',
    currentPasswordPlaceholder: 'كلمة السر الحالية',
    newPassword: 'كلمة السر الجديدة',
    newPasswordPlaceholder: '8 حروف على الأقل',
    confirmPassword: 'تأكيد كلمة السر الجديدة',
    confirmPasswordPlaceholder: 'كلمة السر الجديدة مرة تانية',
    revokeOtherSessions: 'تسجيل خروج من باقي الأجهزة',
    revokeOtherSessionsHint: 'الجهاز ده هيفضل داخل.',
    passwordChanged: 'اتغيّرت كلمة السر',
    passwordMismatch: 'التأكيد مش زي كلمة السر الجديدة.',
    passwordTooShort: 'كلمة السر الجديدة لازم تكون 8 حروف على الأقل.',
    permissionsCount: 'الصلاحيات',
    sessionSingular: 'جلسة واحدة',
    sessionPlural: '{count} جلسات',
  },
} as const;

/**
 * The «نيوز» admin: writing, editing and publishing articles.
 *
 * ⚠️ `publish` and `unpublish` are worded as the ACT, not as a state
 * («انشر المقالة», not «منشورة»), because the button performs it. A toggle
 * labelled with its current state is the single most common way an admin
 * clicks the opposite of what they meant.
 */
const adminNews = {
  /** The list is a published/draft mix; the badge was the only way to tell them
   *  apart, one row at a time. */
  filterStatus: 'الحالة',
  filterAll: 'الكل',
  filterPublished: 'منشور',
  filterDraft: 'مسوّدة',
  title: 'نيوز',
  lead: 'المقالات اللي بتظهر في قسم نيوز على الموقع. المقالة ما بتظهرش لحد لما تنشرها.',
  create: 'مقالة جديدة',
  edit: 'تعديل',
  backToList: 'كل المقالات',
  // ── the list ──────────────────────────────────────────────────────────
  empty: 'مفيش مقالات لسه. نبدأ بواحدة.',
  colTitle: 'العنوان',
  colStatus: 'الحالة',
  colUpdated: 'آخر تعديل',
  statusDraft: 'مسودة',
  statusPublished: 'منشورة',
  // ── the editor ────────────────────────────────────────────────────────
  fieldTitle: 'العنوان',
  fieldTitleHint: 'خلّيه سؤال زي ما الطالب هيكتبه في البحث — «إيه هي الحلقة التكرارية؟» بتتبحث، «الحلقات» لأ.',
  fieldSlug: 'الرابط',
  fieldSlugHint: 'بالعربي عادي. من غير مسافات ولا نقط ولا شرطة مائلة.',
  fieldExcerpt: 'الملخّص',
  fieldExcerptHint: 'دي نفسها اللي بتظهر تحت العنوان في نتايج جوجل. ١٦٠ حرف بالكتير.',
  fieldBody: 'المقالة',
  fieldBodyHint: 'Markdown: ## للعنوان، - للنقط، ``` للكود. الـ HTML بيتعرض كنص مش بيتنفّذ.',
  fieldCourse: 'الكورس المرتبط',
  fieldCourseNone: 'من غير كورس',
  fieldCourseHint: 'المقالة بتقفل بزرار على الكورس ده. سيبه فاضي وهتقفل على صفحة الكورسات.',
  save: 'حفظ',
  saving: 'بيحفظ…',
  saved: 'اتحفظ',
  publish: 'انشر المقالة',
  unpublish: 'شيلها من النشر',
  publishing: 'بينفّذ…',
  delete: 'حذف',
  deleteConfirm: 'تحذف المقالة دي نهائي؟ مفيش رجوع.',
  // ── errors ────────────────────────────────────────────────────────────
  failed: 'مقدرناش نحفظ. نحاول تاني.',
  slugTaken: 'الرابط ده مستخدم في مقالة تانية.',
  /** Shown next to the live preview so nobody wonders where it went. */
  previewTitle: 'شكلها هيبقى إزاي',
} as const;

const quizAdmin = {
  bankTitle: 'بنك الأسئلة',
  /* ── ترتيب المحاولات ───────────────────────────────────────────────────
   * الشاشة مكانش فيها ترتيب خالص — الجدول كان بيبلع onSortingChange بتاعه
   * لأن الـendpoint مكانش عنده حاجة يقدّمها. */
  sortLabel: 'الترتيب',
  sortNewest: 'الأحدث',
  sortOldest: 'الأقدم',
  /** «مين جاب أعلى درجة» — الورقة اللي جابت ٣٠٪ واللي جابت ٩٥٪ محتاجين نوعين
   *  اهتمام مختلفين، ولقيان أي منهم كان معناه تقرا القايمة كلها. */
  sortScoreDesc: 'الأعلى درجة',
  sortScoreAsc: 'الأقل درجة',
  /* ── الفلترة والبحث في البنك ──────────────────────────────────────────
   * All three were supported by the API and none was reachable: the page
   * showed the newest 50 of 704 with no pager and nothing saying so. */
  bankSearchLabel: 'دوّر في الأسئلة',
  bankSearchPlaceholder: 'كلمة من نص السؤال…',
  bankSearchSubmit: 'دوّر',
  bankCategoryLabel: 'التصنيف',
  bankAllCategories: 'كل التصنيفات',
  bankTypeLabel: 'نوع السؤال',
  bankAllTypes: 'كل الأنواع',
  /** `{n}` — how many questions match, so the size of the bank is visible
   *  rather than implied by a page that stops at fifty. */
  bankCount: '{n} سؤال',
  /* ── «ركن الأسئلة» — the bank screen, the question page, and «امسح» ──────
   * «عاوز مكان أحذف سؤال من بنك الأسئلة … يبقى فيه مكان أحط فيه الأسئلة
   * واضبطها». The delete copy says what WILL happen to each question before
   * the click, in the three outcomes the server decides
   * (`@ayman/contracts/quiz/question-removal`). */
  bank: {
    eyebrow: 'ركن الأسئلة',
    lead: 'كل سؤال بيتكتب مرة واحدة هنا، وبعدين يتحط في أي كويز أو امتحان أو لعبة.',
    add: 'إضافة سؤال',
    paste: 'لصق أسئلة كتير',
    statQuestions: 'سؤال في البنك',
    statCategories: 'تصنيف فيه أسئلة',
    statArchived: 'سؤال اتشال',
    categoriesTitle: 'التصنيفات',
    allQuestions: 'كل الأسئلة',
    /** The folded list of categories with nothing in them yet. */
    emptyCategories: 'تصنيفات لسه فاضية ({n})',
    tabBank: 'في البنك',
    tabArchived: 'اللي اتشالت',
    clearFilters: 'مسح الفلاتر',
    selectAll: 'اختيار كل اللي في الصفحة',
    selectRow: 'اختيار السؤال',
    selectedCount: '{n} متعلّم',
    deleteSelected: 'امسح المتعلّم',
    clearSelection: 'إلغاء التعليم',
    edit: 'تعديل',
    duplicate: 'نسخة',
    duplicated: 'اتعملت نسخة من السؤال',
    delete: 'امسح',
    restore: 'رجّعه للبنك',
    restored: 'السؤال رجع للبنك',
    /** How many DISTINCT quizzes hold the question — what a delete runs into. */
    usedIn: 'في {n} امتحان',
    marks: '{n} درجة',
    /** Beside the correct option(s) in a row's preview. */
    right: 'صح',
    orderingKey: 'الترتيب ده هو الصح — الطالب بيشوفه متلخبط',
    essayNote: 'سؤال مقالي — بيتصحح بالإيد من «تصحيح الورق».',
    shortAnswerNote: 'الإجابات المقبولة:',
    emptyTitle: 'البنك لسه فاضي',
    emptyHint: 'أول سؤال من «إضافة سؤال»، أو مجموعة كاملة مرة واحدة من «لصق أسئلة كتير» — وكل سؤال بيتحفظ هنا ويتحط في أي امتحان.',
    emptyFilteredTitle: 'مفيش أسئلة بالشكل ده',
    emptyFilteredHint: 'كلمة تانية في البحث، أو من غير فلاتر.',
    emptyCategoryTitle: 'التصنيف ده لسه فاضي',
    emptyCategoryHint: 'أول سؤال فيه من هنا — سؤال واحد، أو كذا سؤال بلصقة واحدة.',
    emptyArchivedTitle: 'مفيش أسئلة متشالة',
    emptyArchivedHint: 'السؤال اللي حد حلّه قبل كده مابيتمسحش — بيتشال هنا، ويرجع للبنك بضغطة.',
    /* ── the delete dialog ── */
    deleteTitle: 'مسح {n} سؤال',
    deleteTitleOne: 'مسح السؤال',
    deleteLoading: 'بنشوف كل سؤال مستخدم فين…',
    deletePlanFailed: 'مقدرناش نعرف الأسئلة دي مستخدمة فين، فمااتمسحش حاجة.',
    deleteGroupDelete: 'هيتمسح نهائي',
    deleteGroupDeleteHint: 'محدش حلّه قبل كده ومش في أي امتحان — هيتشال خالص.',
    deleteGroupArchive: 'هيتشال من البنك',
    deleteGroupArchiveHint: 'هيتشال من البنك، واللي حلّوه هيفضل في نتايجهم. ومش هيظهر في امتحان جديد ولا في الألعاب، ويرجع من «اللي اتشالت» في أي وقت.',
    deleteGroupBlocked: 'مش هيتشال',
    deleteGroupBlockedHint: 'لسه موجود في امتحان — يتشال من الامتحان الأول، وبعدين يتمسح من هنا.',
    /** A random pool of a published quiz that would be left short. */
    deleteViaPool: 'السحب العشوائي فيه مش هيلاقي أسئلة كفاية من غيره',
    deletePublished: 'منشور',
    deleteDraft: 'مش منشور',
    deleteConfirm: 'امسح {n} سؤال',
    deleteConfirmOne: 'امسح السؤال',
    deleteNothing: 'مفيش حاجة تتمسح من اللي اتعلّم.',
    deleteDoneDeleted: 'اتمسح {n} سؤال نهائي',
    deleteDoneArchived: 'اتشال {n} سؤال من البنك',
    deleteDoneBlocked: '{n} سؤال فضلوا عشان لسه في امتحانات',
    deleteFailed: 'المسح ماتمّش — مفيش حاجة اتغيّرت.',
    /* ── the question page ── */
    backToBank: 'بنك الأسئلة',
    draftNote: 'مسودة — الطلبة مش شايفين السؤال ده لحد ما يتنشر.',
    publishedNote: 'منشور — نسخة {n}. أي تعديل بيعمل نسخة جديدة، والطلبة شايفين المنشورة لحد ما الجديدة تتنشر.',
    archivedNote: 'السؤال ده اتشال من البنك — مش بيظهر في الامتحانات ولا الألعاب، ولسه ظاهر في نتايج اللي حلّوه.',
    sharedNote: 'مستخدم في {n} امتحان — أي تعديل هنا بيوصل لكلهم.',
    saveAndPublish: 'حفظ ونشر',
    saveDraft: 'حفظ كمسودة',
    savedAndPublished: 'السؤال اتحفظ واتنشر',
    /* ── «سؤال جديد» ── */
    newWriteTitle: 'سؤال واحد',
    newWriteHint: 'السؤال والاختيارات تحت، وعلامة على الإجابة الصح.',
    newPasteTitle: 'أسئلة كتير مرة واحدة',
    newPasteHint: 'من ورقة أو ملف — كل سؤال في فقرة، وبتتراجع قبل ما تتحفظ.',
    /** After «لصق أسئلة كتير» commits — the old toast reused the PREVIEW
     *  line («معاينة ٤٠ سؤال») for a question that had already been saved. */
    bulkAdded: 'اتضاف {n} سؤال للبنك',
    /* ── «انشر المسودات» — a paste can land as drafts so generated wordings
     * are read before any student gets them; these are the screen's ways to
     * read them and let them out, one, the ticked ones, or a whole category. */
    statusLabel: 'الحالة',
    statusAll: 'الكل',
    statusDraft: 'مسودات',
    statusReady: 'جاهزة',
    sortLabel: 'الترتيب',
    sortRecent: 'الأحدث الأول',
    /** Variants of one idea next to each other, to compare the wordings. */
    sortGroup: 'الصيغ جنب بعض',
    /** Beside a category in the panel — how many of its questions wait on «انشر». */
    draftsPill: '{n} مسودة',
    publishOne: 'انشر',
    publishedOne: 'السؤال اتنشر',
    publishSelected: 'انشر المحدد ({n})',
    publishCategory: 'انشر كل مسودات التصنيف ده ({n})',
    publishCategoryLead: '{n} سؤال في التصنيف ده لسه مسودة — الطلبة مش شايفينهم لحد ما يتنشروا.',
    publishCategoryReview: 'راجعهم الأول',
    publishTitle: 'نشر {n} مسودة',
    publishTitleCategory: 'نشر كل مسودات «{name}»',
    publishBody: 'كل سؤال بيتراجع زي ما بيتراجع لوحده، واللي فيه غلطة بيفضل مسودة ويظهر هنا. اللي يتنشر بيدخل الكويزات والألعاب والتحديات على طول، ومابيرجعش مسودة — أي تعديل بعد كده بيعمل نسخة جديدة.',
    publishConfirm: 'انشر {n}',
    publishing: 'بننشر…',
    publishDone: 'اتنشر {n} سؤال',
    publishNothing: 'مفيش مسودات تتنشر — يمكن اتنشروا من شاشة تانية.',
    publishFailedTitle: '{n} سؤال مااتنشرش',
    publishFailedHint: 'دول لسه مسودات — افتح كل واحد وصلّح اللي مكتوب جنبه.',
    publishFix: 'افتح وصلّحه',
    publishRequestFailed: 'النشر ماتمّش، ومفيش حاجة اتغيّرت في اللي ماوصلش — جرّب تاني.',
    /** The question's `generalFeedbackHtml`, shown under its options. */
    explanation: 'الشرح',
    noExplanation: 'من غير شرح — الطالب مش هيلاقي حاجة بعد الإجابة الغلط.',
    /** Before a variant group's key, on its tag and its heading. */
    group: 'المجموعة',
    groupCount: '{n} صيغة',
  },
  newQuestion: 'سؤال جديد',
  /**
   * The exam builder's own «write a question» entry point — see
   * `NewQuestionDialog`. Worded as «هنا» because it is the difference that
   * matters: `newQuestion` above leaves for the bank, this one does not.
   */
  newQuestionHere: 'سؤال جديد',
  newQuestionAdded: 'السؤال اتضاف للامتحان',
  /** Saved to the bank, but publishing it failed — so it is not usable yet. */
  newQuestionPublishFailed: 'السؤال اتحفظ في البنك بس مانشرش. افتحه من بنك الأسئلة واضغط «انشر السؤال».',
  /** Saved AND published, but attaching it to this exam failed. */
  newQuestionAttachFailed: 'السؤال اتحفظ واتنشر بس ماتضافش للامتحان. ضيفه من «أضف سؤال من البنك».',
  editQuestion: 'تعديل السؤال',
  duplicate: 'نسخة من السؤال',
  duplicateSuffix: '(نسخة)',
  category: 'التصنيف',
  stem: 'نص السؤال',
  generalFeedback: 'الشرح بعد الإجابة',
  graderInfo: 'ملاحظات للمصحح',
  type: 'نوع السؤال',
  types: {
    mcq_single: 'اختيار من متعدد — إجابة واحدة',
    mcq_multi: 'اختيار من متعدد — أكتر من إجابة',
    true_false: 'صح أو خطأ',
    short_answer: 'إجابة قصيرة',
    ordering: 'ترتيب',
    essay: 'سؤال مقالي',
  },
  /** Above the rows on an ordering question. The single fact an instructor has
   *  to know before typing: there is nothing to tick here, the order they type
   *  IS the key, and the student is served the same items shuffled. */
  orderingHint: 'العناصر بالترتيب الصحيح — ده هو المفتاح. الطالب بيشوفها متبعثرة ويرتبها.',
  options: 'الاختيارات',
  addOption: 'أضف اختيار',
  removeOption: 'حذف الاختيار',
  markCorrect: 'الإجابة الصحيحة',
  optionFeedback: 'تعليق على الاختيار',
  fraction: 'وزن الاختيار',
  answerPattern: 'نموذج الإجابة',
  addPattern: 'أضف نموذج إجابة',
  caseSensitive: 'يفرّق بين الحروف الكبيرة والصغيرة',
  wildcardHint: 'علامة * بتنوب عن أي جزء من الإجابة',
  defaultMark: 'درجة السؤال',
  minWords: 'أقل عدد كلمات',
  maxWords: 'أكبر عدد كلمات',
  save: 'حفظ',
  publish: 'انشر السؤال',
  published: 'السؤال اتنشر — أي تعديل بعد كده هيعمل نسخة جديدة',
  versionBadge: 'نسخة {n}',
  draftBadge: 'مسودة',
  /** Ayman's own words for it — «لصق أسئلة كتير» — rather than «استيراد»,
   *  which reads like a file upload this is not. */
  bulkImport: 'لصق أسئلة كتير',
  bulkImportHint: 'الصق الأسئلة، كل سؤال في فقرة، وحدد الإجابة بسطر ANSWER أو الإجابة. اختياري تحت كل سؤال: EXPLANATION أو الشرح (بيظهر بعد الإجابة الغلط في الألعاب)، GROUP أو المجموعة (صيغ مختلفة لنفس الفكرة بنفس الاسم — الطالب مابياخدش منهم غير واحدة لحد ما البنك يخلص)، و LESSON أو الدرس (رقم درس، يربط السؤال بيه في التحديات).',
  /** «جاهز / مسودة» على اللصق كله — المسودة مابتوصلش أي طالب لحد ما تتنشر من البنك. */
  bulkImportStatus: 'الحالة',
  bulkImportReady: 'جاهزة — تدخل على طول',
  bulkImportDraft: 'مسودة — أراجعها الأول',
  /** لما الديالوج مفتوح من صف درس — الأسئلة كلها بتتربط بيه. */
  bulkImportLinked: 'الأسئلة هتتربط بالدرس ده في التحديات.',
  bulkImportExample:
    'سؤال ١: عاصمة مصر إيه؟\nA. القاهرة\nB. الإسكندرية\nC. أسوان\nANSWER: A\n\n' +
    'سؤال ٢: النيل بيجري من الجنوب للشمال\nTYPE: true\nA. صح\nB. خطأ\nANSWER: A\n\n' +
    // The ordering block has no ANSWER line on purpose — the items ARE the
    // answer, in the order they are written. Shown here because that is the
    // one thing about this type nobody guesses.
    'سؤال ٣: رتّب من الأسرع للأبطأ\nالنوع: ترتيب\nA. CPU\nB. Cache\nC. RAM\nD. Storage\n\n' +
    // The three optional lines the challenges added. LESSON is a lesson id
    // copied from the admin; the dialog opened from a lesson row fills it in
    // for every block, so most pastes never write it.
    'سؤال ٤: range(3) بتطلّع كام رقم؟\nA. 2\nB. 3\nC. 4\nANSWER: B\nEXPLANATION: 0 و1 و2 — تلات أرقام.\nGROUP: range-1',
  bulkImportPreview: 'معاينة {n} سؤال',
  bulkImportCommit: 'أضف الأسئلة للبنك',
  quizTitle: 'إعدادات الامتحان',
  slots: 'أسئلة الامتحان',
  addSlot: 'أضف سؤال من البنك',
  addPool: 'أضف مجموعة عشوائية',
  poolPickCount: 'عدد الأسئلة المسحوبة',
  reorderHint: 'اسحب السؤال عشان تغيّر ترتيبه',
  /* ── The question, opened in place inside the exam ───────────────────── */
  /** On the row's toggle. Says what opens, not "توسيع" — the instructor is
   *  looking for the question, not for a UI gesture. */
  slotExpand: 'فتح السؤال',
  slotCollapse: 'قفل السؤال',
  slotLoading: 'بنجيب السؤال…',
  slotLoadFailed: 'مقدرناش نجيب السؤال',
  slotRetry: 'نجرّب تاني',
  /** The mark that counts HERE, said in full so it cannot be read as the
   *  bank's default — the two are different numbers and the form below
   *  deliberately does not show the other one. */
  slotMark: 'الدرجة في الامتحان ده',
  slotMarkFailed: 'الدرجة مااتحفظتش',
  /** Above the editor, whenever the entry is attached to more than one quiz.
   *  An edit here is an edit everywhere, and that has to be said before the
   *  instructor types, not after they save. */
  slotSharedWarning: 'السؤال ده مستخدم في {n} امتحان — أي تعديل هنا بيتغيّر فيهم كلهم.',
  /** Saving bumps the bank entry to a new DRAFT version, and a slot with no
   *  pinned version serves the latest READY one. So an unpublished edit is
   *  invisible to students, and this is the only place that says so. */
  slotDraftPending: 'التعديل اتحفظ كمسودة — الطالب لسه شايف النسخة القديمة لحد ما تنشره.',

  /* ── The answer key, made impossible to get wrong by accident ─────────── */
  /** Above the options while no option is marked correct. A new question
   *  starts with NONE marked: a form that pre-ticks the first option is how
   *  live questions ended up keyed on whatever happened to be typed first. */
  noCorrectYet: 'لسه مفيش إجابة صح متحددة — اضغط على الدايرة جنب الاختيار الصح.',
  /** On the option that is marked correct, beside its control. */
  correctTag: 'الإجابة الصح',
  /** Under the options, so the key is read back in words before saving. */
  correctSummary: 'الإجابة الصح: {answer}',

  /* ── «احفظ وانشر» on a question students already see ─────────────────── */
  saveConfirmTitle: 'متأكد إنك عايز تحفظ التعديل؟',
  saveConfirmLive: 'التعديل هيوصل للطلبة على طول.',
  saveConfirmShared: 'السؤال ده موجود في {n} امتحان، والتعديل هيوصل لكلهم.',
  /** Only when the key itself changed — the one edit that changes marks. */
  saveConfirmKeyChanged: 'الإجابة الصح اتغيّرت: من «{from}» لـ «{to}».',
  saveConfirmRegrade: 'صحّح من جديد إجابات الطلبة اللي حلّوا السؤال ده قبل كده ({n} إجابة)',
  saveConfirmRegradeHint:
    'اللي اختار الإجابة الصح ياخد الدرجة، واللي اختار الغلط تتشال منه. الدرجات اللي اتحطّت باليد مابتتغيّرش.',
  saveConfirmCancel: 'لأ، ارجع',
  saveConfirmAction: 'أيوه، احفظ وانشر',
  saveConfirmChecking: 'بنشوف مين حلّ السؤال ده…',
  regradeDone: 'اتصحّح من جديد — {raised} درجة زادت و{lowered} قلّت',
  regradeNoChange: 'اتصحّح من جديد — مفيش درجة اتغيّرت',
  regradeFailed: 'التعديل اتنشر، بس إعادة التصحيح ماتمّتش. جرّب «صحّح من جديد» من صفحة الامتحان.',

  /* ── The exam builder: edits nobody published, papers on an old key ──── */
  editsPendingBody: '{n} سؤال في الامتحان ده اتعدّل ومتنشرش — الطلبة لسه بيشوفوا النسخة القديمة.',
  editsStaleBody: '{answers} إجابة لـ{students} طالب اتصححت على نسخة قديمة من الأسئلة.',
  editsPublish: 'انشر التعديلات',
  editsRegrade: 'صحّح من جديد',
  editsConfirmTitle: 'نشر التعديلات',
  editsConfirmRegradeTitle: 'صحّح الامتحان من جديد',
  editsConfirmBody: 'كل سؤال متعدّل هيتنشر ويوصل للطلبة على طول.',
  editsConfirmRegradeBody: 'إجابات الطلبة اللي اتصححت على نسخة قديمة هتتصحح على النسخة الحالية من كل سؤال.',
  editsPublished: 'اتنشر {n} سؤال',
  editsPublishFailed: '{n} سؤال مااتنشرش — افتحه وصلّح اللي مكتوب فيه.',
  editsFailed: 'العملية ماتمّتش، ومفيش حاجة اتغيّرت في اللي ماوصلش — جرّب تاني.',
  /** On a builder row whose newest version is an unpublished edit. */
  pendingEditChip: 'متعدّل ومتنشرش',

  /* ── Item analysis: a key that the answers say is wrong ───────────────── */
  suspectKey: 'راجع الإجابة الصح',
  suspectKeyHint: 'أغلب الطلبة اختاروا اختيار واحد غير المتسجّل صح — غالبًا الإجابة الصح متسجّلة غلط.',
  suspectKeyBanner: '{n} سؤال أغلب الطلبة جاوبوا فيه غير الإجابة المتسجّلة — راجعهم.',
  suspectKeyOpen: 'افتح السؤال',
  /* ── The same flag, across every quiz, on the admin overview ──────────── */
  suspectKeysTitle: 'أسئلة إجابتها الصح غالبًا متسجّلة غلط',
  /** What to do, worded about the fix rather than at the reader. */
  suspectKeysLead:
    'أغلب الطلبة اختاروا اختيار واحد غير المتسجّل صح. تصليح الإجابة الصح في السؤال، وبعدها «صحّح من جديد»، بيعيد تصحيح إجابات الطلبة اللي اتحسبت غلط. ولو الإجابة المتسجّلة صح فعلًا والطلبة هم اللي غلطوا، «الإجابة المتسجّلة صح» بيقفل التنبيه ومش بيرجع تاني.',
  /** The key was checked against the book and stands — off the band for good. */
  suspectKeyConfirm: 'الإجابة المتسجّلة صح',
  suspectKeyConfirmFailed: 'التنبيه ماتقفلش — جرّب تاني.',
  suspectKeysEvidence: '{picks} من {answers} اختاروا «{picked}» — المتسجّل صح: «{key}»',
  suspectKeysQuiz: 'في {quiz}',
  /** A newer version is already published — the key is fixed, the marks are not. */
  suspectKeysEdited: 'الإجابة اتعدّلت، بس درجات الطلبة لسه على القديمة — «صحّح من جديد» من السؤال.',
  durationMinutes: 'مدة الامتحان بالدقايق',
  openFromLabel: 'يفتح من',
  openUntilLabel: 'يقفل في',
  passPercent: 'نسبة النجاح',
  /** The admin FIELD label. `copy.quiz.totalMarks` is a student-facing
   *  template carrying a `{marks}` placeholder, and was being rendered here
   *  as a label — so the form showed a literal «الدرجة الكلية {marks}». */
  gradeOutOf: 'الامتحان من كام درجة',

  // ── The two papers ────────────────────────────────────────────────────
  /** The improvement toggle. Only rendered on a course's final exam. */
  allowsImprovement: 'اسمح بامتحان تحسين',
  allowsImprovementHint:
    'الطالب ياخد محاولة واحدة زيادة على ورقة تانية، وأعلى درجة هي اللي بتتحسب.',
  /** Only a course exam may offer one, so the toggle is hidden elsewhere. */
  improvementExamOnly: 'التحسين متاح للامتحان النهائي بس',
  paperSwitchLabel: 'الورقة اللي بتحرّرها',
  papers: { original: 'الورقة الأصلية', improvement: 'ورقة التحسين' },
  paperEmpty: 'الورقة دي لسه فاضية — محتاجة أسئلة قبل النشر.',
  paperCount: '{n} سؤال · {marks} درجة',
  /** The publish guard's two refusals, stated where the admin can act. */
  improvementPaperEmpty: 'مينفعش تنشر امتحان بتحسين وورقة التحسين فاضية.',
  improvementPaperShared:
    'ورقة التحسين فيها {n} سؤال موجود في الورقة الأصلية. غيّرهم عشان التحسين يبقى امتحان حقيقي.',
  singleAttemptNote: 'كل كويز ليه محاولة واحدة. مفيش إعادة.',
  reviewMatrixReset: 'رجوع للإعداد الافتراضي',
  shuffleQuestions: 'رتّب الأسئلة عشوائيًا',
  shuffleOptions: 'رتّب الاختيارات عشوائيًا',
  navMethod: 'التنقل بين الأسئلة',
  navFree: 'حر',
  navSequential: 'بالترتيب',
  overdueHandling: 'لما الوقت يخلص',
  overdueAutosubmit: 'يتسلّم تلقائيًا',
  overdueGrace: 'مهلة إضافية للتسليم',
  overdueAbandon: 'المحاولة تتلغي',
  graceSeconds: 'مهلة التسليم بالثواني',
  reviewMatrix: 'إيه اللي الطالب يشوفه',
  windows: {
    during: 'أثناء المحاولة',
    immediatelyAfter: 'بعد التسليم مباشرة',
    laterWhileOpen: 'بعد كده والامتحان مفتوح',
    afterClose: 'بعد ما الامتحان يقفل',
  },
  flags: {
    response: 'إجابته',
    correctness: 'صح ولا غلط',
    marks: 'الدرجات',
    specificFeedback: 'تعليق كل اختيار',
    generalFeedback: 'الشرح العام',
    rightAnswer: 'الإجابة الصحيحة',
    overallFeedback: 'تعليق النتيجة',
  },
  attemptsTitle: 'محاولات الطلاب',
  unlock: 'فتح المحاولة',
  reopen: 'ارجّع المحاولة للطالب',
  grantAttempt: 'امنح محاولة إضافية',
  grantTime: 'امنح وقت إضافي',
  grantTimeMinutes: 'دقايق إضافية',
  analyticsTitle: 'تحليل الامتحان',
  scoreDistribution: 'توزيع الدرجات',
  facilityIndex: 'معامل السهولة',
  discriminationIndex: 'معامل التمييز',
  distractorAnalysis: 'تحليل الاختيارات',
  attemptCount: '{n} محاولة',
  tooFewAttempts: 'محتاجين {n} محاولة على الأقل عشان الأرقام تبقى معبّرة',
  averageScore: 'متوسط الدرجات',
  medianScore: 'الوسيط',
  passRate: 'نسبة النجاح',
  newCategory: 'فئة جديدة',
  categoryNamePlaceholder: 'اسم الفئة',
  noCategories: 'مفيش فئات لسه — أضف واحدة',
  questionsEmpty: 'مفيش أسئلة في البنك لسه',
  search: 'دور بالنص...',
  searchQuestions: 'دور على سؤال...',
  shortcutsHint: 'Ctrl/⌘+Enter للحفظ — Escape للإغلاق — Enter في آخر اختيار يضيف اختيار جديد',
  showWeights: 'وزن الاختيار (متقدم)',
  publishQuiz: 'انشر الامتحان',
  slotsEmpty: 'مفيش أسئلة في الامتحان لسه',
  slotRemove: 'حذف السؤال من الامتحان',
  poolName: 'اسم المجموعة',
  poolPoints: 'درجة كل سؤال في المجموعة',
  /** Aliased: also the aria-label prefix on the student question navigator. */
  columnQuestion: student.common.question,
  columnN: 'عدد المحاولات',
  distractorPicks: '{n} اختاروه',
  columnStudent: 'الطالب',
  columnQuiz: 'الامتحان',
  columnState: 'الحالة',
  columnScore: 'الدرجة',
  columnStarted: 'وقت البدء',
  columnDeadline: 'الموعد النهائي',
  columnActions: 'إجراءات',
  stateInProgress: 'شغال',
  stateOverdue: 'اتأخر',
  stateSubmitted: 'اتسلّم',
  statePendingReview: 'محتاج تصحيح',
  stateAbandoned: 'اتلغى',
  filterAll: 'الكل',
  searchStudent: 'دور بالاسم...',
  needsGradingOnly: 'محتاج تصحيح بس',
  confirmReopen: 'نرجّع المحاولة دي للطالب؟',
  extraSecondsLabel: 'ثواني إضافية',
  grantAttemptConfirm: 'امنح الطالب ده محاولة إضافية؟',
  actionSucceeded: 'اتنفّذ',
  actionFailed: 'مقدرناش ننفّذ الإجراء — نحاول تاني',

  /* ── «محاولات الطلاب» بالكورس — /admin/attempts ──────────────────────────
   * «الدنيا ملخبطة… عايز أعرف ده امتحان إيه وفي أنهي كورس، وكل حاجة تحت
   * الكورس بتاعها». The screen used to be one newest-first stream of every
   * sitting on every quiz.
   *
   * ⚠️ Read by SERVER components only. A tab left open across a deploy keeps
   * the copy module it loaded first, so a client component reading a key
   * added here would find `undefined` in that tab — the client controls on
   * this screen are handed their labels as props instead. */
  board: {
    lead: 'كل امتحان تحت الكورس والوحدة بتوعه، بنفس ترتيب الكورس — ومنه على محاولاته: الدرجات، والتصحيح، واللي لسه شغالين.',
    searchLabel: 'بحث في الامتحانات والطلبة',
    searchPlaceholder: 'اسم امتحان، أو اسم طالب أو رقم موبايل',
    searchSubmit: 'بحث',
    searchClear: 'مسح البحث',
    courseLabel: 'الكورس',
    allCourses: 'كل الكورسات',
    /** What the paper IS — the question the flat list could not answer. */
    kind: {
      lecture_quiz: 'كويز محاضرة',
      course_exam: 'الامتحان الشامل',
      monthly_exam: 'امتحان الشهر',
    },
    /** A lecture quiz whose lecture has a number — the number the student
     *  outline prints beside that lecture. */
    lectureQuiz: 'كويز المحاضرة {n}',
    unpublished: 'مش منشور',
    archived: 'كورس متأرشف',
    attempts: '{n} محاولة',
    students: '{n} طالب',
    average: 'المتوسط {n}٪',
    passRate: 'النجاح {n}٪',
    pending: 'محتاج تصحيح {n}',
    live: 'شغال دلوقتي {n}',
    lastActivity: 'آخر نشاط {at}',
    noAttempts: 'لسه مفيش محاولات',
    open: 'فتح المحاولات',
    coursePending: '{n} محتاج تصحيح',
    courseLive: '{n} شغالين دلوقتي',
    courseAttempts: '{n} محاولة',
    empty: 'لسه مفيش محاولات',
    emptyHint: 'أول محاولة على أي كويز أو امتحان هتظهر هنا، تحت الكورس بتاعها.',
    noMatches: 'مفيش نتايج لـ«{q}»',
    noMatchesHint: 'ممكن نجرّب جزء من الاسم بس، أو آخر أرقام الموبايل.',
    studentsHeading: 'محاولات الطلبة',
    studentsLead: '{n} محاولة لطلبة اسمهم أو رقمهم فيه «{q}»',
    quizzesHeading: 'امتحانات فيها «{q}»',

    // ── one quiz ──────────────────────────────────────────────────────────
    back: 'كل الامتحانات',
    outOf: 'الدرجة من {n}',
    passMark: 'النجاح من {n}٪',
    improvement: 'فيه امتحان تحسين',
    analytics: 'تحليل الامتحان',
    statAttempts: 'المحاولات',
    statStudents: 'الطلبة',
    statAverage: 'متوسط الدرجة',
    statPassRate: 'نسبة النجاح',
    /** Said once, under the two percentages: a paper still waiting on an
     *  essay counts that essay as zero, so it is left out of both. */
    statsNote: 'المتوسط ونسبة النجاح محسوبين على الورق اللي اتصحّح كله بس.',
    studentSearchLabel: 'بحث عن طالب',
    studentSearchPlaceholder: 'الاسم أو رقم الموبايل',
    attemptNo: 'المحاولة {n}',
    improvementPaper: 'ورقة التحسين',
    scoreOf: '{score} من {outOf}',
    percent: '{n}٪',
    /** Beside the colour, never instead of it. Nouns, so neither one is said
     *  about a boy or a girl. */
    verdictPass: 'نجاح',
    verdictFail: 'رسوب',
    pendingScore: 'لسه بيتصحح',
    started: 'البداية {at}',
    submitted: 'التسليم {at}',
    duration: 'المدة {d}',
    grade: 'تصحيح الورقة',
    moreActions: 'إجراءات تانية',
    openQuiz: 'فتح الامتحان',
    tabEmpty: 'مفيش محاولات هنا.',
    firstPage: 'أول صفحة',
    pagePrev: 'اللي قبله',
    pageNext: 'اللي بعده',
    pageOf: '{from}–{to} من {total}',
  },
} as const;

/**
 * «التحليلات» — the cohort analytics surface.
 *
 * Its own namespace rather than more keys on `admin`, because it is the one
 * screen whose vocabulary has to stay ruthlessly consistent: the same measure
 * is named the same thing on the overview, in the lesson table, on a student's
 * page and in the CSV header, or the reader stops trusting that they are the
 * same measure. Every label below is used in at least two of those four.
 */
const analytics = {
  title: 'التحليلات',
  lead: 'كل الأرقام عن المشاهدة والامتحانات — للمنصة كلها، ولكل درس، ولكل طالب.',
  navOverview: 'نظرة عامة',
  navLessons: 'تحليل الدروس',
  navStudents: 'تحليل الطلبة',
  /** `/admin/analytics/money` — shown only to a session holding `payment:read`. */
  navMoney: 'الفلوس يوم بيوم',
  /** `/admin/analytics/videos` — «إحصائيات الفيديو», per video. */
  navVideos: 'الفيديوهات',

  // ── the window / filter bar ────────────────────────────────────────────
  window: 'الفترة',
  window7: 'آخر أسبوع',
  window30: 'آخر شهر',
  window90: 'آخر ٣ شهور',
  window365: 'آخر سنة',
  course: 'الكورس',
  allCourses: 'كل الكورسات',
  /** The main download: a real workbook, right-to-left, Arabic headers. */
  exportXlsx: 'تنزيل Excel',
  exportXlsxHint: 'ملف Excel مترتب: كل رقم في عمود، والنسب والتواريخ متظبطة.',
  /** The raw file beside it — for pandas and other tools, not for Excel. */
  exportCsv: 'CSV',
  exportHint: 'نفس الأرقام كملف CSV خام — للتحليل في pandas.',

  // ── students ───────────────────────────────────────────────────────────
  students: 'الطلبة',
  studentsTotal: 'إجمالي الطلبة',
  /** Of «إجمالي الطلبة», how many are actually in a course — and the
   *  denominator of every rate further down the screen. Replaced «كمّلوا
   *  التسجيل», which was 100% by construction. */
  enrolled: 'مشتركين في كورس',
  activeLast7: 'نشطين آخر أسبوع',
  activeLast30: 'نشطين آخر شهر',
  newLast30: 'جداد آخر شهر',
  /** The denominator, said out loud. Every rate on the screen divides by it,
   *  and a rate whose denominator is hidden is a rate nobody can check. */
  eligible: 'مشتركين في الكورس',

  // ── video ──────────────────────────────────────────────────────────────
  videoTitle: 'المشاهدة',
  watchers: 'اللي فتحوا فيديو',
  watchRate: 'نسبة اللي شافوا',
  watchHours: 'ساعات المشاهدة',
  lessonsOpened: 'دروس اتفتحت',
  lessonsCompleted: 'دروس اتخلصت',
  avgCompletion: 'متوسط نسبة المشاهدة',
  completionDistribution: 'الطلبة حسب نسبة اللي شافوه من الدرس',

  // ── quiz ───────────────────────────────────────────────────────────────
  quizTitle: 'الامتحانات',
  quizzes: 'امتحانات فيها محاولات',
  attempts: 'المحاولات',
  participants: 'اللي حلّوا',
  participationRate: 'نسبة اللي حلّوا',
  meanScore: 'متوسط الدرجة',
  medianScore: 'وسيط الدرجة',
  bestScore: 'أعلى درجة',
  passRate: 'نسبة النجاح',
  meanDuration: 'متوسط زمن الحل',
  medianDuration: 'وسيط زمن الحل',
  scoreDistribution: 'توزيع الدرجات',
  scoreDistributionHint: 'كل عمود = الطلبة اللي درجتهم في الشريحة دي من ١٠٠٪.',
  durationDistribution: 'الوقت اللي قعدوه في الامتحان',
  durationDistributionHint: 'المحاولات اللي في آخر عمود اتساب فيها الامتحان مفتوح — درجتها أقل حاجة يعتمد عليها.',

  // ── grade bands ────────────────────────────────────────────────────────
  gradeBands: 'التقديرات',
  gradeBandsHint: 'الحدود ثابتة (٨٥ / ٧٥ / ٦٥ / ٥٠) عشان المقارنة بين امتحان وامتحان تبقى ممكنة — النجاح والرسوب بيتحسبوا بنسبة نجاح كل امتحان لوحدها.',
  band: {
    a: 'امتياز · ٨٥٪ فأكتر',
    b: 'جيد جدًا · ٧٥–٨٥٪',
    c: 'جيد · ٦٥–٧٥٪',
    d: 'مقبول · ٥٠–٦٥٪',
    f: 'راسب · أقل من ٥٠٪',
  },
  bandShort: { a: 'امتياز', b: 'جيد جدًا', c: 'جيد', d: 'مقبول', f: 'راسب' },

  // ── engagement split ───────────────────────────────────────────────────
  engagement: 'الطلبة عملوا إيه',
  engagementHint: 'الأربع شرايح دي بتجمع على عدد المشتركين بالظبط — مفيش طالب في اتنين.',
  segment: {
    both: 'شاف الفيديو وحلّ الامتحان',
    videoOnly: 'شاف الفيديو بس',
    quizOnly: 'حلّ الامتحان بس',
    neither: 'مافتحش حاجة',
  },

  // ── time series ────────────────────────────────────────────────────────
  activityTitle: 'النشاط على مدار الوقت',
  watchMinutes: 'دقايق مشاهدة',
  attemptsPerDay: 'محاولات امتحان',
  activeStudents: 'طلبة نشطين',

  // ── breakdowns ─────────────────────────────────────────────────────────
  byYear: 'حسب الصف',
  byGovernorate: 'حسب المحافظة',
  yearLabel: 'الصف {n}',

  // ── lessons table ──────────────────────────────────────────────────────
  lessonsTitle: 'كل درس بالأرقام',
  columnLesson: 'الدرس',
  columnCourse: 'الكورس',
  columnSection: 'الوحدة',
  columnOpened: 'فتحوه',
  columnOpenRate: 'نسبة الفتح',
  columnCompleted: 'خلّصوه',
  columnAvgCompletion: 'متوسط المشاهدة',
  columnWatchHours: 'ساعات',
  columnQuizParticipants: 'حلّوا الامتحان',
  columnQuizMean: 'متوسط الدرجة',
  columnQuizPass: 'نسبة النجاح',
  columnQuizDuration: 'وسيط الزمن',
  noQuiz: 'مفيش امتحان',
  openLesson: 'فتح التحليل',

  // ── lesson detail ──────────────────────────────────────────────────────
  lessonRoster: 'الطلبة في الدرس ده',
  rosterHint: 'كل المشتركين في الكورس هنا — حتى اللي مافتحوش الدرس خالص.',
  columnStudent: 'الطالب',
  columnYear: 'الصف',
  columnGovernorate: 'المحافظة',
  columnWatched: 'مشاهدة',
  columnProgress: 'نسبة المشاهدة',
  columnAttempts: 'محاولات',
  columnBest: 'أعلى درجة',
  columnLast: 'آخر درجة',
  columnQuizTime: 'زمن الحل',
  columnLastSeen: 'آخر مرة',
  never: 'ولا مرة',
  notStarted: 'مافتحوش',

  // ── students table ─────────────────────────────────────────────────────
  studentsTitle: 'كل طالب بالأرقام',
  searchStudent: 'دور بالاسم...',
  previousPage: 'الصفحة اللي قبلها',
  nextPage: 'الصفحة اللي بعدها',
  columnEnrollments: 'كورسات',
  columnLessonsCompleted: 'دروس خلّصها',
  columnMeanScore: 'متوسط درجاته',
  columnLastActive: 'آخر نشاط',
  openStudent: 'فتح الملف',

  // ── student detail ─────────────────────────────────────────────────────
  studentProfile: 'ملف الطالب التحليلي',
  vsCohort: 'مقارنة بالمتوسط العام',
  cohortAverage: 'المتوسط العام',
  above: 'فوق المتوسط بـ {n}',
  below: 'تحت المتوسط بـ {n}',
  sameAsCohort: 'زي المتوسط',
  coursesTitle: 'الكورسات',
  attemptsTitle: 'كل محاولاته',
  columnQuiz: 'الامتحان',
  columnAttemptNo: 'المحاولة',
  columnState: 'الحالة',
  columnScore: 'الدرجة',
  columnSubmittedAt: 'اتسلّمت',
  attemptStates: {
    in_progress: 'شغّال عليها',
    overdue: 'اتأخر',
    submitted: 'اتسلّمت',
    pending_review: 'محتاجة تصحيح',
    abandoned: 'اتلغت',
  },
  progressStates: {
    not_started: 'مافتحوش',
    in_progress: 'لسه بيتفرّج',
    completed: 'خلّصه',
    passed: 'نجح',
    failed: 'رسب',
  },

  // ── the record: every lesson he opened ─────────────────────────────────
  recordTitle: 'سجل الطالب',
  recordLead: 'كل حاجة عملها: شاف إيه، قعد قد إيه، ودخل أنهي امتحانات.',
  recordUnavailable: 'مافيش سجل للحساب ده',
  /** Shown in place of the record when the analytics read fails or the account
   *  is not a student. The page's own controls stay usable above it. */
  recordUnavailableHint: 'السجل بيتبني للحسابات الطلابية بس. ولو ده حساب طالب فعلًا، تحديث الصفحة بيجيبه.',
  /** The way OUT of that panel. An operator who lands on the analytics record
   *  for an account that has none is still looking at a real person — this is
   *  the page that does serve them. */
  recordOpenAccount: 'فتح صفحة الحساب',
  /** Not `lessonsTitle` above: that one heads the COHORT table («كل درس
   *  بالأرقام»), and this one heads one student's own list. The column labels
   *  either table needs — `columnLesson`, `columnCourse`, `columnWatched`,
   *  `columnProgress`, `columnLastSeen` — are shared and already defined. */
  recordLessonsTitle: 'الدروس اللي فتحها',
  recordLessonsHint: 'مرتّبة بالأحدث. الدرس اللي مافتحوش خالص مش موجود هنا.',
  columnOpens: 'فتحه',
  timesShort: 'مرة',
  completedVia: {
    auto: 'تلقائيًا',
    manual: 'بنفسه',
    dwell: 'بعد قراية الدرس',
  },

  // ── the record: which devices the ACCOUNT signs in from ────────────────
  //
  // ⚠️ Wording rule. These rows are per-LOGIN, and nothing joins them to a
  // lesson or an attempt — no watch table carries a device. So every string
  // here says «بيدخل من», never «اتفرّج من». A label that implied the second
  // would be a claim the database cannot support.
  devicesTitle: 'بيدخل من أنهي أجهزة',
  devicesHint: 'ده جهاز الدخول للحساب. مابنعرفش الدرس نفسه اتشاف من أنهي جهاز.',
  /** «مافيش أجهزة متسجلة», not «عمره ما دخل» — the second is a claim about the
   *  student, and it is not one an empty table can support: the account may
   *  predate the device log, or its rows may have been erased by a ban that
   *  was later lifted. The table is empty; that is all we know. */
  devicesEmpty: 'مافيش أجهزة متسجلة',
  /** Not the same fact as the line above, and the difference matters: banning
   *  DELETES the device rows, so an empty list on a banned account means we
   *  erased them, not that he never signed in. */
  devicesClearedByBan: 'الأجهزة اتمسحت لما الحساب اتحظر',
  /** Two counts, never one: a row is written per SIGN-IN, so «٩٠ مرة دخول من
   *  جهازين» is the truth and «٩٠ جهاز» is not. */
  devicesCount: '{n} جهاز مختلف',
  loginsCount: 'دخل {n} مرة',
  /** Under a type's bar: how many machines of that kind sit behind the count
   *  of logins the bar is encoding. */
  devicesOfType: '{n} جهاز',
  recentLogins: 'آخر مرات الدخول',
  lastLoginAt: 'آخر دخول',
  deviceRevoked: 'اتقفل',
  columnDevice: 'الجهاز',
  columnLoggedInAt: 'دخل',
  deviceTypes: {
    desktop: 'كمبيوتر',
    mobile: 'موبايل',
    tablet: 'تابلت',
    unknown: 'جهاز غير معروف',
  },

  // ── section bands, and where each one takes you ────────────────────────
  //
  // Every number on this screen counts rows that live on some other screen.
  // These are the labels on the links that go and get them — worded as the
  // destination, never as «اعرف أكتر», so the reader knows before pressing.
  sectionWhoTitle: 'مين موجود',
  sectionWhoLead: 'الطلبة المشتركين، ومين منهم لسه بيذاكر فعلًا.',
  sectionPlansTitle: 'مشتركين بإيه',
  sectionPlansLead:
    'اللي عندهم اشتراك شغال دلوقتي حسب الباقة، واللي اشتركوا أو جدّدوا في الفترة المختارة فوق.',
  goToSubscriptions: 'صفحة الاشتراكات',
  subscribersLive: 'مشتركين دلوقتي',
  subscribersStarted: '{n} اشتركوا في الفترة دي',
  /** Under each plan's count: its share of «مشتركين دلوقتي». */
  planShareOfLive: '{p} من المشتركين',
  plan: {
    monthly: 'شهر',
    term: 'ترم',
    yearly: 'سنة',
    /** Off the shelf; shown only while old subscriptions on it are still
     *  live or started inside the window. */
    quarterly: '٣ شهور',
    /** A course grant with no payment behind it — the plan was never written
     *  anywhere, so the screen says so instead of guessing one. */
    unspecified: 'من غير باقة',
  },
  paidRate: 'نسبة اللي دفعوا',
  paidCount: 'دفعوا',
  compedCount: 'مجاني أو بإيد الأدمن',
  unspecifiedHint: '«من غير باقة» = اشتراك اتفتح بإيد الأدمن أو بكود، من غير دفعة مربوطة بيه.',
  /** Only rendered when the plan counts really do add up past the total. */
  plansOverlapHint:
    'اللي عندهم باقتين في كورسين مختلفين بيتحسبوا في الاتنين، فمجموع الباقات بيعدّي العدد الكلي.',
  plansStarted: 'اشتركوا أو جدّدوا في الفترة دي',
  plansStartedHint:
    'كل اللي اتفتحلهم اشتراك أو اتجدّد في الفترة المختارة — حتى لو اتقفل بعدها، زي ترم خلص.',
  sectionWatchTitle: 'شافوا الفيديوهات؟',
  sectionWatchLead: 'كل رقم هنا مقسوم على عدد المشتركين النشطين، والمقام مكتوب جنبه.',
  sectionQuizTitle: 'حلّوا الامتحانات؟',
  sectionQuizLead: 'الدرجات كلها نسبة من مجموع كل امتحان لوحده — عشان المقارنة تبقى ممكنة.',
  sectionBreakdownTitle: 'التفاصيل',
  sectionBreakdownLead: 'نفس الأرقام مقسّمة — بالصف، بالمحافظة، وعلى مدار الوقت.',
  goToStudents: 'تحليل الطلبة',
  goToLessons: 'تحليل الدروس',
  goToAttempts: 'المحاولات',
  goToStudentRecords: 'بيانات الطلبة',
  goToCourse: 'فتح الكورس',
  goToLesson: 'فتح الدرس',
  goToQuizAnalysis: 'تحليل أسئلة الامتحان',
  goToQuizAttempts: 'محاولات الامتحان ده',
  /** On a row that is itself a link — screen-reader only, so the destination
   *  is never «اضغط هنا» three hundred times in a table. */
  openRow: 'فتح {name}',

  // ── videos — «الفيديو اتشاف قد إيه» ─────────────────────────────────────
  //
  // YouTube Studio's vocabulary, because that is the one the owner asked in.
  // «مشاهدة» is one SITTING, not one student — a student who comes back
  // tomorrow is a second view, exactly as on YouTube — and the screen says
  // so once, in `videosDefinition`, rather than leaving the reader to guess
  // why views outnumber students.
  videosTitle: 'كل فيديو بالأرقام',
  videosLead: 'اتشاف قد إيه، كام مرة، ومين وصل لحد فين — للفيديوهات المرفوعة واللي على يوتيوب.',
  videosDefinition:
    'المشاهدة = مرة قعد فيها طالب قدام الفيديو وهو شغّال. نفس الطالب لو رجع تاني بكرة بتتحسب مشاهدة جديدة. الأرقام من المنصة نفسها، مش من يوتيوب.',
  /** One line, under the table: the limit `VideoAnalyticsService` documents. */
  videosSwapNote: 'المشاهدات بتتسجّل على المحاضرة — لو غيّرت الفيديو اللي على محاضرة، مشاهداتها القديمة بتتحسب للفيديو الجديد.',
  period: 'الفترة',
  period7d: 'آخر ٧ أيام',
  period28d: 'آخر ٢٨ يوم',
  period90d: 'آخر ٩٠ يوم',
  periodAll: 'من الأول',
  views: 'المشاهدات',
  uniqueViewers: 'طلبة اتفرّجوا',
  watchTime: 'وقت المشاهدة',
  avgViewDuration: 'متوسط مدة المشاهدة',
  avgPercentWatched: 'متوسط اللي اتشاف منه',
  videoCompletion: 'كمّلوا الفيديو',
  /** `{n}` — views per student, e.g. «١٫٤ مشاهدة لكل طالب». */
  viewsPerViewer: '{n} مشاهدة لكل طالب',
  /** `{n}` of `{total}` videos had at least one view in the period. */
  videosWatched: '{n} من {total} فيديو اتشافوا',
  /** Under the watch-time tile: the same number in the unit a parent uses. */
  perView: 'في المشاهدة',
  viewsPerDay: 'المشاهدات يوم بيوم',
  watchMinutesPerDay: 'دقايق المشاهدة يوم بيوم',
  viewersPerDay: 'طلبة',
  viewsUnit: 'مشاهدة',
  topVideos: 'أكتر فيديوهات اتشافت',
  topVideosHint: 'في الفترة المختارة — دوس على أي واحد يفتح إحصائياته.',
  seriesCapped: 'الرسم بيعرض آخر سنة بس — الأرقام اللي فوق من الأول.',
  retentionTitle: 'الطلبة وصلوا لحد فين في الفيديو',
  retentionHint:
    'تقريبي: بنعرف لكل طالب أبعد نقطة وصلها، مش كل ثانية اتفرّج عليها — اللي قدّم لقدّام بيتحسب إنه وصل، واللي رجع يعيد جزء بيتحسب مرة.',
  /** Tooltip x: «عند ٢٥٪ من الفيديو». */
  retentionAt: 'عند {p} من الفيديو',
  /** Tooltip value: «٧٥٪ من الطلبة». */
  retentionShare: '{p} من الطلبة',
  retentionUnknown: 'مدة الفيديو مش معروفة لسه، فمنقدرش نرسم لحد فين وصلوا.',
  byHourTitle: 'بيتفرّجوا إمتى',
  byHourHint: 'المشاهدات حسب الساعة اللي بدأت فيها، بتوقيت القاهرة.',
  /** `{from}`–`{to}`, two formatted hours. */
  hourRange: 'من {from} لـ{to}',
  videoLessonsTitle: 'المحاضرات اللي عليها الفيديو ده',
  videoLessonsHint: 'الفيديو الواحد ممكن يبقى على أكتر من محاضرة — الأرقام اللي فوق مجموعهم كلهم.',
  viewersTitle: 'مين اتفرّج',
  viewersHint: 'مرتّبين بوقت المشاهدة في الفترة المختارة. «وصل لحد» هي أبعد نقطة وصلها في الفيديو من أول مرة.',
  /** `{n}` — the row cap; the full count is in the tile above. */
  viewersCapped: 'ظاهر أول {n} بس — العدد الكامل في المربع اللي فوق.',
  noViewers: 'محدش اتفرّج على الفيديو ده في الفترة دي.',
  noVideos: 'لسه مفيش فيديو على أي محاضرة.',
  columnVideo: 'الفيديو',
  columnViews: 'مشاهدات',
  columnViewers: 'طلبة',
  columnWatchTime: 'وقت المشاهدة',
  columnAvgView: 'متوسط المشاهدة',
  columnAvgPercent: 'اتشاف منه',
  columnVideoCompletion: 'كمّلوه',
  columnReached: 'وصل لحد',
  columnLastViewed: 'آخر مشاهدة',
  /** `{n}` lessons the same video is on. */
  onLessons: 'على {n} محاضرة',
  providerUpload: 'مرفوع',
  providerYoutube: 'يوتيوب',
  draftLesson: 'مسودة',
  finished: 'كمّله',
  backToVideos: 'كل الفيديوهات',
  openVideoStats: 'إحصائيات الفيديو',
  openLessonAnalytics: 'تحليل المحاضرة',
  videoLength: 'مدته',

  // ── chart chrome ───────────────────────────────────────────────────────
  showTable: 'اعرض الأرقام',
  hideTable: 'اخفي الأرقام',
  /** The accessible name of every chart's table fallback. */
  tableFallbackLabel: 'أرقام الرسم',
  columnCategory: 'البند',
  columnValue: 'العدد',
  columnShare: 'النسبة',
  noData: 'مفيش بيانات في الفترة دي',
  /** A rate with no denominator. Never «٠٪» — that is a claim we cannot make. */
  unknown: '—',
  /** A rate that is real but rounds to nothing. «٠٪» would say the opposite. */
  lessThanOnePercent: 'أقل من ١٪',
  /** …and its twin at the top: not-quite-everyone must not read as everyone. */
  almostAllPercent: 'أكتر من ٩٩٪',
  ofTotal: 'من {n}',
  minutesShort: 'د',
  hoursShort: 'س',
  secondsShort: 'ث',
  underMinute: 'أقل من دقيقة',
  overSeconds: 'أكتر من {n}',
  rangeSeconds: '{from}–{to}',
} as const;

/**
 * The full table, student namespaces included — see the header for why this
 * composes rather than replaces. Property order is irrelevant; the admin keys
 * go last only so a reader can see at a glance what this file adds.
 */

const marketing = {
  // ── the section landing (campaigns list) ────────────────────────────────
  title: 'التسويق',
  lead: 'ابعت رسالة واتساب لكل الطلبة أو لمجموعة منهم — من رقمك، بالتدريج، من غير ما ينحظر.',
  newCampaign: 'حملة جديدة',
  backToList: 'كل الحملات',

  // ── device pairing ───────────────────────────────────────────────────────
  deviceTitle: 'رقم الواتساب',
  deviceLead: 'الرقم اللي الحملات وإشعارات الشحن بتتبعت منه — من غير أي API رسمي، زي ما تفتح واتساب ويب.',
  deviceDisabled: 'الخدمة لسه مش متظبطة على السيرفر.',
  deviceDisabledHint: 'المطوّر لازم يضيف WA_SERVICE_URL وWA_SERVICE_TOKEN الأول.',
  deviceUnreachable: 'مقدرناش نوصل لخدمة الواتساب',
  deviceDisconnected: 'مفيش رقم متربط',
  deviceLinking: 'امسح الكود ده من واتساب على موبايلك',
  deviceLinkingSteps: 'واتساب ← الإعدادات ← الأجهزة المرتبطة ← ربط جهاز',
  deviceConnected: 'متربط',
  /** `{phone}` */
  deviceConnectedAs: 'متربط برقم {phone}',
  linkButton: 'اربط رقم جديد',
  linkPending: 'بنجهّز الكود…',
  unlinkButton: 'افصل الرقم',
  unlinkConfirm: 'تفصل الرقم ده؟ الحملات الشغالة هتوقف.',

  // ── لما الربط يقف من غير ما يوصل لكود ──────────────────────────────
  // بيانات الاقتران بتتخزن على قرص الخدمة وبتفضل مكانها بين النشرات. لو
  // اتكتبت نص كتابة — اتقفل الاتصال في نص المصافحة، أو الكود خلص وهو
  // بيتحفظ — واتساب بيفضل يحاول يرجّع الجلسة القديمة بدل ما يطلع كود
  // جديد، فالشاشة تفضل «مفيش رقم متربط» مهما دوست «اربط».
  //
  // الزرار ده بيمسح البيانات دي ويخلّي المحاولة الجاية تبدأ من الصفر.
  // قبل كده مكانش ليه أي طريق من الشاشة: «افصل الرقم» كان بيظهر لما
  // الجهاز يكون **متربط** بس — يعني بالظبط الحالة اللي مش محتاجاه.
  resetButton: 'امسح البيانات وابدأ من الأول',
  resetConfirm: 'هنمسح بيانات الربط المحفوظة ونبدأ من الصفر. مش هيتفصل أي رقم شغّال.',
  /** Under the badge, whenever the sidecar reported WHY it is not connected. */
  deviceDetailLabel: 'آخر سبب:',
  /** Shown beside the link button once a first attempt produced no code. */
  linkNoCodeHint: 'لو دوست وما ظهرش كود خلال شوية ثواني، امسح البيانات وابدأ من الأول.',

  // ── replacing the number ─────────────────────────────────────────────
  // «اربط رقم تاني» — one button for "this number out, that number in". It
  // used to take two (افصل، وبعدين اربط) with a page state in between that
  // looked like nothing was linked and nothing would be.
  replaceButton: 'اربط رقم تاني بدل ده',
  replaceConfirm:
    'هنفصل الرقم ده ونمسح بياناته خالص من السيرفر، وبعدين نطلع كود للرقم الجديد. أي حملة شغالة هتقف لحد ما الرقم الجديد يتربط.',

  // ── pairing by code, not QR ──────────────────────────────────────────
  // For the one case a QR cannot serve: this page open on the same phone
  // that is being linked — it cannot scan its own screen.
  pairByCodeHint: 'فاتح الصفحة دي من نفس الموبايل اللي هتربطه؟ اربط بكود بدل ما تمسح.',
  pairPhoneLabel: 'رقم الواتساب اللي هيتربط (بالكود الدولي)',
  pairPhoneButton: 'طلّع كود الربط',
  pairingCodeTitle: 'كود الربط',
  pairingCodeSteps:
    'على الموبايل: واتساب ← الإعدادات ← الأجهزة المرتبطة ← ربط جهاز ← «الربط برقم التليفون بدلاً من ذلك»، واكتب الكود ده.',

  /**
   * Why the connection closed, keyed by WhatsApp's close code — the sidecar
   * reports `closed: 401 (…)` and the page shows this sentence beside it.
   */
  closeReasons: {
    '401': 'الموبايل شال الجهاز ده من «الأجهزة المرتبطة» — محتاج تربطه من جديد.',
    '403': 'واتساب رافض الحساب ده — ممكن يكون اتحظر أو اتقفل. افتح واتساب على الموبايل وشوف فيه رسالة.',
    '408': 'الكود خلص قبل ما يتمسح. دوس «اربط» تاني وامسحه على طول.',
    '411': 'جلسة الربط القديمة مابقتش شغالة. امسح البيانات وابدأ من الأول.',
    '440': 'نفس الجلسة اتفتحت من مكان تاني. اقفل أي نسخة تانية بتستخدم الرقم ده.',
    '515': 'الربط نجح وبيعيد الاتصال…',
  },

  // ── is it actually delivering? ────────────────────────────────────────
  healthTitle: 'الإرسال في آخر ٢٤ ساعة',
  healthLead: 'كل رسالة طلعت من الرقم ده — حملات، إشعارات شحن، وتجارب — وإيه اللي حصل لها بعد ما اتبعتت.',
  healthSent: 'اتبعت',
  healthDelivered: 'وصلت',
  healthRead: 'اتقرت',
  healthRefused: 'واتساب رفضها',
  healthWaiting: 'لسه مستنيين خبر',
  /** `{rate}` — a whole percentage. Delivered (incl. read) over everything sent. */
  healthRate: 'نسبة الوصول: {rate}٪',
  healthRateNone: 'لسه مفيش رسايل كفاية نحسب منها نسبة.',
  /** `{when}` — a Cairo date and time. */
  healthLastDelivered: 'آخر رسالة وصلت: {when}',
  healthNeverDelivered: 'لسه مفيش ولا رسالة وصلت من الرقم ده.',
  healthConnectedSince: 'متوصّل من {when}',
  healthEmpty: 'مفيش رسايل اتبعتت في آخر ٢٤ ساعة.',
  /** `{used}`, `{limit}` — every sender together, today (Cairo). */
  healthCeiling: 'النهارده: {used} من {limit} رسالة مسموح بيها للرقم.',
  /** `{day}` — 1-based. */
  healthWarmup:
    'الرقم جديد (اليوم {day}) — الحد اليومي بيزيد بالتدريج على أسبوعين، عشان الرقم الجديد اللي يبعت لناس كتير مرة واحدة واتساب بيحظره.',
  healthRestricted: '⛔ واتساب مانع الرقم ده يبدأ محادثات جديدة دلوقتي. الرسايل للناس اللي كلّموا الرقم قبل كده شغالة عادي.',
  /** `{when}` */
  healthRestrictedUntil: 'المنع بيخلص: {when}',
  healthCapped: '⛔ الرقم وصل لحد المحادثات الجديدة بتاع واتساب للفترة دي.',
  /** `{used}`, `{total}` */
  healthQuota: 'حد المحادثات الجديدة من واتساب: {used} من {total}',
  healthRefusalsTitle: 'ليه واتساب رفض',
  /** `{n}` */
  healthRefusalCount: '{n} رسالة',
  healthRecentTitle: 'آخر رسايل اترفضت',
  healthLoadFailed: 'مقدرناش نجيب أرقام الإرسال دلوقتي.',
  sendSources: {
    campaign: 'حملة',
    shipping: 'إشعار شحن',
    outreach: 'رسالة تلقائية',
    test: 'تجربة',
    other: 'تانية',
    bot: 'الرد الآلي',
    inbox: 'رد من صندوق الواتساب',
    otp: 'كود تغيير كلمة السر',
    login_link: 'رابط دخول',
  },

  /**
   * What WhatsApp's refusal codes mean — the ONE place they are written.
   *
   * The sidecar relays the bare code; the API writes `waErrorFor(code)` onto
   * the campaign row, and the device page and the test send render the same
   * sentence. `{code}` in the fallback is the number itself: one nobody has a
   * sentence for is still the thing to search for.
   */
  waErrors: {
    '463':
      'واتساب مانع الرقم ده يبدأ محادثات جديدة دلوقتي (463). بيحصل للأرقام الجديدة أو اللي بعتت لناس كتير مرة واحدة. الرسايل للي كلّموا الرقم قبل كده شغالة — قلّل الإرسال واستنى المنع يخلص.',
    '479': 'واتساب رفض الرسالة (479) — غالبًا جلسة الربط قديمة. افصل الرقم واربطه تاني.',
    '403': 'واتساب رافض الرقم ده (403) — ممكن يكون اتحظر أو اتقفل.',
    '429': 'واتساب شايف إن الإرسال كتير وسريع (429). استنى شوية وقلّل السرعة.',
    '404': 'واتساب ملقاش الرقم ده (404).',
    '500': 'مشكلة عند واتساب نفسه (500). هتتجرب تاني.',
  },
  waErrorUnknown: 'واتساب رفض الرسالة (كود {code}).',
  waErrorNoCode: 'واتساب رفض الرسالة من غير ما يقول السبب.',

  /** Thrown back to a sender when the NUMBER has spent today's ceiling. */
  waCeilingReached: 'الرقم وصل لحد النهارده ({limit} رسالة) — هيكمّل بكرة الصبح.',
  /** Thrown back to a sender when WhatsApp is refusing new chats. */
  waRestricted: 'واتساب مانع الرقم يبدأ محادثات جديدة دلوقتي — جرّب بعدين.',
  /** `{until}` — «لحد …», or empty when WhatsApp gave no end time. */
  waRestrictedPause:
    'اتوقفت لوحدها: واتساب مانع الرقم يبدأ محادثات جديدة{until}. كمّل بعد ما المنع يخلص — الإرسال فيه بيطوّل المنع.',
  /** `{when}` */
  waRestrictedUntil: ' لحد {when}',

  // ── the audience picker ──────────────────────────────────────────────────
  /**
   * «عايزها تتبعت على المنصة، مش واتساب» — the delivery channel.
   *
   * The hints say what each one COSTS, not what it is: the admin already knows
   * what WhatsApp is, and what he cannot see from this screen is that one of
   * them goes out through a ban-able personal device and the other cannot
   * reach a pasted number at all.
   */
  channelTitle: 'يوصل منين؟',
  channelLabel: {
    whatsapp: 'واتساب',
    platform: 'المنصة',
    both: 'الاتنين',
  },
  channelHint: {
    whatsapp: 'من جهازك المربوط. بيوصل لأي رقم، بس محتاج الجهاز متوصّل وممكن يتبلوك.',
    platform: 'في محادثة الطالب جوّا الموقع. مابيفشلش أبدًا، بس مابيوصلش غير لطالب عنده حساب — الأرقام المكتوبة بالإيد وأرقام أولياء الأمور هتتخطّى.',
    both: 'نسخة على الاتنين. الطالب اللي عنده حساب ورقم هتوصله الرسالة مرتين.',
  },
  audienceTitle: 'مين هيوصله؟',
  audienceStudents: 'الطلبة',
  audienceStudentsHint: 'رقم الطالب اللي مسجّل بيه في المنصة',
  audienceParents: 'أرقام أولياء الأمور',
  audienceParentsHint: 'محتاجة تفكير قبل ما تفتحها — الأهل ما وافقوش على المنصة، وافقوا على رقمهم بس',
  audienceYears: 'السنة الدراسية',
  audienceYearsAll: 'كل السنين',
  audienceSchoolStreams: 'المدرسة',
  audienceSchoolStreamsAll: 'كل المدارس',
  audienceCourses: 'مسجّلين في كورس',
  audienceCoursesAll: 'بغضّ النظر عن الكورس',
  audienceNotSubscribedOnly: 'بس اللي لسه مش مشتركين',
  audienceNotSubscribedOnlyHint: 'بيستبعد اللي عنده اشتراك سارٍ في الكورس ده دلوقتي — يفضل بس اللي مسجّل ومحاولش يشترك، أو اشتراكه خلص',
  audienceNotSubscribedOnlyNeedsCourse: 'اختار كورس واحد على الأقل الأول عشان الفلتر ده يشتغل',
  /*
   * ════════════════════════════════════════════════════════════════════════
   * «أحدد الناس اللي اتشحن ليها، واللي ماتشحنتش ليها، واللي وصل ليها»
   *
   * The same five states `/admin/books` puts on its tab strip, worded from the
   * OTHER side. That screen describes an order — «اتشحنت» — and this one
   * describes the person the message is about to reach — «اتشحن ليهم». Reusing
   * `copy.admin.books.status*` here would have been one table instead of two,
   * and it would have put «وصلت للطالب» on a checkbox that selects the student
   * it is talking about, which reads as the wrong row every time.
   *
   * `audienceBookOrderState` is keyed on the wire values of
   * `BookOrderStatusSchema`; `campaign.spec.ts` fails if the two ever stop
   * covering each other, so a sixth status cannot ship a checkbox with no label.
   * ════════════════════════════════════════════════════════════════════════
   */
  audienceBookOrder: 'حالة طلب الكتاب',
  audienceBookOrderAll: 'بغضّ النظر عن طلب الكتاب',
  /** Under the checkboxes, once at least one is ticked. Says the two things
   *  that are not visible from the boxes themselves: an order the admin
   *  deleted counts for nothing, and a طلب اتعمل من غير حساب مالوش رقم هنا. */
  audienceBookOrderHint: 'بيختار الطلبة اللي عندهم طلب كتاب في الحالة دي. الطلبات المحذوفة مش محسوبة، واللي طلبوا من غير ما يعملوا حساب مش هيوصلهم من هنا.',
  audienceBookOrderState: {
    address_only: 'طلبوا ومدفعوش',
    paid: 'دفعوا ولسه ماتشحنش ليهم',
    printing: 'كتابهم في المطبعة',
    shipped: 'اتشحن ليهم',
    delivered: 'وصلهم الكتاب',
    returned: 'كتابهم رجع (مرتجع)',
    rejected: 'طلبهم اترفض',
  },
  audienceExtraPhones: 'أرقام تانية',
  audienceExtraPhonesHint: 'رقم في كل سطر. للناس اللي لسه مش مسجّلين في المنصة.',
  /*
   * ══════════════════════════════════════════════════════════════════════════
   * «عايز أحدد الأرقام اللي أبعتلها بس — رقم بعينه، مش فلاتر»
   *
   * The audience model has ALWAYS been able to do this: `students: false,
   * parents: false` with numbers in `extraPhones` resolves to exactly those
   * numbers. Nothing was missing except a way to find out — «الطلبة» is ticked
   * by default, the typed numbers ADD to it, and the summary underneath said
   * «هيوصله 486 رقم» while he was staring at one number he had just pasted.
   *
   * So this is one press that says what it does, shown only when there is
   * something to narrow TO. It is not a new mode and it stores no new state:
   * it unticks the two audience switches, which is what he would have done
   * himself if the form had ever suggested it.
   * ══════════════════════════════════════════════════════════════════════════
   */
  audienceOnlyTheseAction: 'ابعت للأرقام دي بس',
  audienceOnlyTheseHint: 'هيشيل الطلبة وأولياء الأمور من الحملة، ويبعت للأرقام اللي فوق بس.',
  /** Replaces the count line when the campaign is numbers-only, so the summary
   *  states the SHAPE of the audience and not just its size. `{n}` */
  audienceOnlyTheseActive: 'الحملة دي للأرقام اللي كتبتها بس — {n} رقم.',
  audiencePreviewLoading: 'بنحسب العدد…',
  /** `{n}` */
  audiencePreviewCount: 'هيوصله {n} رقم',
  audiencePreviewNone: 'مفيش حد هيوصله بالفلاتر دي',
  /** `{n}` */
  audienceUnreachable: '{n} رقم متجاهَل — مش رقم مصري صحيح',
  /** `{n}` */
  audienceOptedOut: '{n} رقم طلب إيقاف قبل كده',
  /** `{minutes}` — see `formatDuration`-style rendering on the page itself. */
  audienceEstimate: 'هياخد حوالي {duration} عشان يوصل للكل',

  // ── the message ────────────────────────────────────────────────────────
  messageTitle: 'الرسالة',
  fieldName: 'اسم الحملة',
  fieldNameHint: 'للأدمن بس — الطالب ما يشوفهوش',
  fieldBody: 'النص',
  fieldBodyHint: 'اكتب {{الاسم}} في أي مكان وهيتحول لاسم كل واحد. الأرقام اللي من غير اسم هتتبعتلها الجملة من غيره.',
  fieldImage: 'صورة (اختياري)',
  fieldImagePick: 'اختار من المكتبة',
  fieldImageRemove: 'شيل الصورة',
  fieldLink: 'لينك (اختياري)',
  fieldLinkHint: 'هيتضاف آخر الرسالة، إلا لو كتبت {{اللينك}} في مكان تاني بنفسك',
  previewTitle: 'شكل الرسالة',

  // ── pacing ─────────────────────────────────────────────────────────────
  pacingTitle: 'السرعة والأمان',
  pacingLead: 'دي أرقام أمان عشان رقمك ميتحظرش. متتعداش الافتراضي إلا لو عارف بتعمل إيه.',
  pacingMinDelay: 'أقل مدة بين رسالتين (ثانية)',
  pacingMaxDelay: 'أكتر مدة بين رسالتين (ثانية)',
  pacingBatchSize: 'كام رسالة قبل الراحة',
  pacingBatchPause: 'الراحة قد إيه (دقيقة)',
  pacingDailyCap: 'أقصى عدد رسايل في اليوم',
  pacingWindowStart: 'من الساعة',
  pacingWindowEnd: 'لحد الساعة',
  pacingWindowHint: 'بتوقيت القاهرة. برّه المواعيد دي الحملة بتستنى.',

  // ── confirm & create ─────────────────────────────────────────────────────
  createButton: 'جهّز الحملة',
  createConfirmTitle: 'متأكد؟',
  /** `{n}` and `{duration}` */
  createConfirmBody: 'الحملة هتتبعت لـ {n} رقم، وهتاخد حوالي {duration}. مينفعش تتراجع بعد ما تبدأ غير بالإلغاء.',
  createConfirmGo: 'أيوه، جهّزها',

  // ── the campaigns list ───────────────────────────────────────────────────
  listEmpty: 'لسه مفيش حملات. ابدأ بواحدة.',
  colName: 'الاسم',
  colStatus: 'الحالة',
  colProgress: 'التقدّم',
  colCreated: 'اتعملت',
  statusDraft: 'مسودة',
  statusRunning: 'شغالة',
  statusPaused: 'واقفة',
  statusDone: 'خلصت',
  statusCancelled: 'اتلغت',

  // ── the campaign detail ──────────────────────────────────────────────────
  detailBack: 'كل الحملات',
  startButton: 'ابدأ',
  resumeButton: 'كمّل',
  pauseButton: 'وقّف',
  cancelButton: 'إلغاء الحملة',
  cancelConfirm: 'تلغي الحملة دي؟ اللي لسه ما وصلهمش مش هيوصلهم حاجة، بس السجل بيفضل.',
  deleteButton: 'حذف',
  deleteConfirm: 'تحذف المسودة دي نهائي؟',
  editButton: 'تعديل',
  /** `{sent}` / `{total}` */
  progressLabel: '{sent} من {total}',
  /** `{n}` */
  pendingLabel: 'فاضل {n}',
  /** `{n}` */
  failedLabel: '{n} فشل',
  /** `{n}` */
  skippedLabel: '{n} اتجاهل',
  /** `{time}` */
  nextSendAt: 'الرسالة الجاية الساعة {time}',
  waitingWindow: 'مستنية الشباك يفتح',
  waitingCap: 'مستنية بكرة — وصل السقف اليومي',
  recipientsTitle: 'المستلمين',
  recipientFilterAll: 'الكل',
  recipientFilterPending: 'لسه',
  recipientFilterSent: 'اتبعت',
  recipientFilterFailed: 'فشل',
  recipientFilterSkipped: 'اتجاهل',
  /**
   * The filter that would have caught 2026-09. Not a status — these rows ARE
   * `sent`, and that is what makes them alarming.
   */
  recipientFilterUndelivered: 'اتبعتت وماوصلتش',
  colPhone: 'الرقم',
  colRecipientStatus: 'الحالة',
  colSentAt: 'وقت الإرسال',
  colDeliveredAt: 'وقت الوصول',
  colError: 'السبب',
  noName: 'من غير اسم',

  /**
   * `{n}` — how many of the sent messages a DEVICE actually acknowledged.
   *
   * Shown beside «اتبعت» and never instead of it, because the gap between the
   * two is the whole point: «٧٤ من ٧٤» said nothing about whether anybody got
   * anything, and for one campaign the honest reading of it was «صفر».
   */
  deliveredLabel: 'وصلت {n}',
  /** Shown when a campaign has sent messages and not one has been acknowledged. */
  deliveredNone: '⚠️ ولا رسالة وصلت لحد',
  /** `paused_reason` — why the runner stopped on its own. */
  pausedReasonTitle: 'الحملة وقفت لوحدها',

  // ── «رسالة تجربة» ──────────────────────────────────────────────────────
  testSendTitle: 'رسالة تجربة',
  testSendLead:
    'ابعت رسالة واحدة لرقم انت مختاره قبل ما تشغّل حملة على آلاف. لو الرسالة مستقرة على صح واحدة، الحملة كلها هتعمل نفس الحاجة.',
  testSendPhone: 'الرقم',
  testSendText: 'نص الرسالة (اختياري)',
  testSendButton: 'ابعت التجربة',
  testSendSending: 'بيبعت…',
  testSendNotOnWhatsapp: 'الرقم ده مش على واتساب أصلاً — مابعتناش حاجة.',
  testSendQueued: 'الرسالة اتبعتت. واتساب استلمها — وبنستنى دلوقتي نعرف وصلت لحد ولا لأ.',
  /** The answer everybody is here for. */
  testSendDelivered: '✅ وصلت للجهاز. الإرسال شغال.',
  testSendRead: '✅ وصلت واتقرت.',
  testSendRefused: '❌ واتساب رفض الرسالة.',
  /**
   * Deliberately NOT «فشلت». No receipt yet is the correct state for hours if
   * the phone is off, and calling it failure is the same mistake as calling
   * «اتبعت» delivery.
   */
  testSendPending: 'لسه ماجاش خبر. لو الرقم مقفول ده طبيعي — استنى وجرب تعرف تاني.',
  testSendCheckAgain: 'اعرف وصلت ولا لأ',
  /**
   * The LID line. Shown only when WhatsApp hands one back, because when it
   * does AND the message stays on one tick, that is the diagnosis.
   */
  testSendLid: 'الرقم ده عنده LID: {lid}',
  testSendNoLid: 'الرقم ده لسه على العنونة بالرقم (من غير LID).',
  /** After linking a NEW number: the one check that proves it works. */
  testSendAfterLink: 'ربطت رقم جديد؟ ابعت تجربة لموبايلك دلوقتي، ولازم تشوف علامتين (✓✓) قبل أي حملة.',

  // ── opt-outs ──────────────────────────────────────────────────────────
  optOutsTitle: 'طلبوا الإيقاف',
  optOutsLead: 'الأرقام دي معملهاش أي حملة تانية. بتتضاف تلقائي لما حد يرد بـ«قف».',
  optOutsEmpty: 'محدش طلب إيقاف لسه.',
  addOptOut: 'إضافة رقم بإيدك',
  removeOptOut: 'إلغاء الإيقاف',
  colReason: 'السبب',
  colDate: 'التاريخ',
} as const;

export const copy = { ...student, admin, adminNews, quizAdmin, analytics, marketing } as const;

export type AdminCopy = typeof copy;
