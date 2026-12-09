import { z } from '@ayman/contracts/zod';

/**
 * ما المدرّس مسموح له يشغّله على ستاكه — الكتالوج، مش القيم.
 *
 * ## ليه ده مش `admin/flags.ts` تاني
 *
 * الاتنين «بوليان لكل فيتشر»، وده كل اللي بينهم. الفرق اللي يخلّيهم ملفين:
 *
 *   · **الفلاج بتاع المدرّس.** بيتخزّن في `app.feature_flags` في قاعدته هو،
 *     وهو ماسك `flags:write`، فهو اللي بيفتحه ويقفله من `/admin/flags`.
 *   · **الـentitlement بتاع صاحب السوفتوير.** بيتخزّن في مستند موقّع في
 *     `TENANT_ENTITLEMENTS` — متغيّر بيئة على ستاك المدرّس بيقدر يقراه
 *     ومايقدرش يزوّره. لو ده كان صف في جدوله، أول حاجة يعملها إنه يفتحه.
 *
 * فمفتاح هنا ومفتاح هناك ماينفعش يتخلطوا، وعشان كده الكتالوجين منفصلين
 * والاسمين مختلفين.
 *
 * ## والليستة دي «إعلان» زي `FLAG_DECLARATIONS` بالظبط
 *
 * المستند بيحمل قيم بس. مفتاح في المستند مش هنا **يتتجاهل**، ومفتاح هنا مش
 * في المستند بيقرا `defaultForTenant`. نفس عدم التماثل اللي بيخلّي حذف
 * فيتشر آمن — بتمسح الإعلان، والقيمة اللي في المستند تبقى بايتات ميتة بدل
 * ما تبقى مفتاح مجهول.
 *
 * وده كمان اللي بيمنع اللي بيوقّع من إنه يخترع مفاتيح: نفس الانضباط اللي في
 * `permissionsForRole()` (بتفلتر من `PERMISSIONS` بدل ما تعمل concat) وفي
 * `flags.service.ts` (بترمي 404 على مفتاح مش معلن).
 */
export interface FeatureDeclaration {
  key: string;
  /** اسم قصير للشاشة — «الكتب»، «رفع الفيديو». */
  nameAr: string;
  /** جملة واحدة تقول للي بيوقّع إيه اللي هيختفي لو قفلها. */
  descriptionAr: string;
  /**
   * القيمة على ستاك **مش** بتاع أيمن لما يكون مافيش مستند.
   *
   * `false` للتلاتة اللي بيكلّفوا فلوس أو بيوصلوا لتليفون حد: الرفع بيستهلك
   * R2، والواتساب والإذاعة بيبعتوا رسايل من رقم حقيقي. الباقي `true` لأن
   * منصة من غير كتب ولا واجب ولا امتحانات مش منصة ناقصة — دي منصة فاضية،
   * والمدرّس اللي دفع هيفتح لوحته أول يوم ويلاقيها كده.
   *
   * ⚠️ ستاك أيمن مابيقراش الحقل ده خالص — كله مفتوح عنده. شوف
   * `apps/api/src/common/entitlements.ts`.
   */
  defaultForTenant: boolean;
}

export const FEATURE_DECLARATIONS = [
  {
    key: 'books',
    nameAr: 'الكتب',
    descriptionAr: 'المتجر وطلبات الكتب وشحنها، وبلوك الكتب في الصفحة الرئيسية.',
    defaultForTenant: true,
  },
  {
    key: 'homework',
    nameAr: 'الواجب',
    descriptionAr: 'واجب المحاضرة وصور الإجابات وتصحيحها.',
    defaultForTenant: true,
  },
  {
    key: 'exams',
    nameAr: 'امتحانات الشهر',
    descriptionAr: 'الامتحان الشهري المجدول ولوحة التصحيح بتاعته.',
    defaultForTenant: true,
  },
  {
    key: 'assistant',
    nameAr: 'المساعد',
    descriptionAr: 'شات الطلبة وصندوق الوارد اللي بيرد عليه.',
    defaultForTenant: true,
  },
  {
    key: 'marketing.whatsapp',
    nameAr: 'حملات الواتساب',
    descriptionAr: 'الجهاز المرتبط والحملات اللي بتتبعت منه. بيبعت من رقم حقيقي.',
    defaultForTenant: false,
  },
  {
    key: 'honorBoard',
    nameAr: 'لوحة الشرف',
    descriptionAr: 'بلوك المتفوقين في الصفحة الرئيسية وصفحة الأرشيف.',
    defaultForTenant: true,
  },
  {
    key: 'video.upload',
    nameAr: 'رفع الفيديو',
    descriptionAr: 'رفع المحاضرة مباشرة بدل رابط يوتيوب. بيتخزّن على حسابنا.',
    defaultForTenant: false,
  },
  {
    key: 'broadcast',
    nameAr: 'الإذاعة',
    descriptionAr: 'رسالة واحدة لكل الطلبة أو لشريحة منهم.',
    defaultForTenant: false,
  },
  {
    key: 'transfers',
    nameAr: 'التحويلات',
    descriptionAr: 'تحويلات إنستاباي الواردة ومطابقتها على الاشتراكات.',
    defaultForTenant: true,
  },
  {
    /*
     * «لأيمن بس» — الحساب عند Torod حسابه هو، ومدرّس تاني محتاج حساب شحن
     * بتاعه قبل ما يتفتحله. ومن غير `TOROD_LOGIN`/`TOROD_PASSWORD` على ستاكه
     * مش هيشتغل حتى لو اتفتح.
     */
    key: 'books.courier',
    nameAr: 'ربط شركة الشحن',
    descriptionAr: '«اتشحن» بيبعت الطلب لشركة الشحن، وحالة الشحنة بترجع للطلب وللطالب لوحدها.',
    defaultForTenant: false,
  },
  {
    /*
     * مقفولة افتراضيًا على أي ستاك تاني: اتعملت لأيمن بطلبه («لأيمن بس»)، ولسه
     * بتتجرّب. لو مدرّس تاني عايزها، بتتفتح من مستند الصلاحيات من غير كود.
     */
    key: 'quizGame',
    nameAr: 'تحدّي الأسئلة',
    descriptionAr: 'لعبة سباق وقت على أسئلة الكويزات اللي الطالب امتحنها قبل كده.',
    defaultForTenant: false,
  },
  {
    /*
     * «لأيمن الأول» — اتعملت بطلبه، ومقفولة على أي ستاك تاني لحد ما يفتحها
     * لمدرّس بعينه من المستند. الكارت بيحمل اسم المدرّس ولينك منصته هو، فلما
     * تتفتح بتشتغل على طول من غير أي ضبط؛ التنين بس ورا `aymanOnly`.
     */
    key: 'shareCards',
    nameAr: 'كارت النتيجة والشهادة',
    descriptionAr: 'صورة نتيجة الامتحان للستوري، وشهادة إتمام الكورس باسم الطالب.',
    defaultForTenant: false,
  },
  {
    /*
     * «لأيمن الأول». بتحتاج تخزين الفيديو نفسه (`video.upload`) مظبوط على
     * الستاك، لأن الفيديوهات بتتخزّن في نفس الباكت — من غيره الراوتس بترد
     * إن التخزين مش مفعّل بدل ما تفشل في النص.
     */
    key: 'montage',
    nameAr: 'المونتاج',
    descriptionAr: 'حساب للمونتير يرفع الفيديوهات الجاهزة، وتنزّلها أو تحطها في درس.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first". A public page that takes real deposits, so it stays off
     * on every other stack until the owner opens it. Nothing on it carries his
     * identity; once opened it also needs a centre with reservations switched
     * on before the page lists anything.
     */
    key: 'centerReservations',
    nameAr: 'حجز السناتر',
    descriptionAr: 'صفحة حجز عامة: سنتر بعربون وصورة تحويل أو أونلاين، ولوحة لكل صاحب سنتر.',
    defaultForTenant: false,
  },
  {
    /*
     * «لأيمن الأول» — on for him, off on every other stack until the owner
     * opens it. It moves WALLET MONEY (a credit to two students per paying
     * friend), so a teacher must decide to fund it; and even once opened the
     * program itself stays off until that teacher sets the amounts and turns
     * it on from «التسويق ← دعوة الصحاب».
     */
    key: 'referrals',
    nameAr: 'دعوة الصحاب',
    descriptionAr: 'لينك دعوة لكل طالب، ورصيد في المحفظة له ولصاحبه لما صاحبه يدفع أول مرة.',
    defaultForTenant: false,
  },
  {
    /*
     * «لأيمن الأول» — اتعملت بطلبه بعد ما ركّب اللوحة على الآيفون. ولا حاجة
     * فيها بتحمل اسمه، فلما تتفتح لمدرّس بتشتغل على طول.
     */
    key: 'adminMobile',
    nameAr: 'لوحة التحكم على الموبايل',
    descriptionAr:
      'رقم الطلبات المستنية على أيقونة التطبيق، ومراجعة الاشتراكات واحد واحد، وملخص آخر اليوم، وتنبيه لو الواتساب فصل أو رفع فيديو فشل.',
    defaultForTenant: false,
  },
  {
    /*
     * «لأيمن الأول». بيبعت من الرقم المربوط من غير ما حد يدوس — فلازم يبقى
     * مقفول على أي ستاك تاني لحد ما يتفتح بقصد، وبيحتاج `marketing.whatsapp`
     * وجهاز مربوط كمان عشان يبعت أي حاجة.
     */
    key: 'outreach.whatsapp',
    nameAr: 'رسايل الواتساب التلقائية',
    descriptionAr: 'تذكير «كمّل الدفع» للي فتح الدفع وماكمّلش، ورسالة للي سجّل ومااشتركش في أي كورس.',
    defaultForTenant: false,
  },
  {
    /*
     * «لأيمن الأول»، زي `shareCards`. البوستات بتتنشر على صفحة المدرّس هو
     * وبالتوكن بتاعه هو، فلما تتفتح لمدرّس مفيش حاجة من بتاعة أيمن بتعدّي.
     */
    key: 'socialPosts',
    nameAr: 'بوستات السوشيال',
    descriptionAr: 'بوستات جاهزة من لوحة الشرف والنتايج والشهادات والمحتوى الجديد، وتقويم ونشر على فيسبوك وإنستجرام.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first", like `socialPosts`. Each stack connects ITS teacher's own
     * channel through Google OAuth, so opening it for a teacher carries nothing
     * of Ayman's — but it also needs the stack's own OAuth client
     * (`YOUTUBE_OAUTH_CLIENT_ID`/`_SECRET`) before the button does anything.
     */
    key: 'youtubeStudio',
    nameAr: 'قناة اليوتيوب',
    descriptionAr: 'ربط قناة المدرّس على يوتيوب، وتعديل عناوين الفيديوهات ووصفها والتاجز والصورة المصغّرة من المنصة.',
    defaultForTenant: false,
  },
  {
    /*
     * «البث المباشر» — a YouTube Live run entirely from the platform: the
     * teacher's OWN channel carries the stream, so nothing of Ayman's is
     * involved when it is opened for another stack. It needs the channel
     * linked, so on its own it also unlocks the channel-connect routes of
     * `youtubeStudio` (`@RequireFeature(['youtubeStudio', 'live'])`) — but
     * NOT the video-editing studio itself. Same per-stack OAuth client
     * requirement as `youtubeStudio`.
     */
    key: 'live',
    nameAr: 'البث المباشر',
    descriptionAr: 'بث لايف على قناة المدرّس في يوتيوب يتدار كله من المنصة، يتفرّج عليه المشتركين بس، وتسجيله يتمسح لوحده بعد المدة المختارة.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first": built at his request and off on every other stack until
     * the owner opens it from the signed document. It replies FROM a real
     * WhatsApp number, so it also needs `marketing.whatsapp` (the linked
     * device) to do anything at all.
     */
    key: 'whatsapp.bot',
    nameAr: 'الرد الآلي على الواتساب',
    descriptionAr: 'ردود تلقائية على الأسئلة المتكررة، وقائمة «المهتمين»، وصندوق محادثات الواتساب.',
    defaultForTenant: false,
  },
  /*
   * The engagement features (`contracts/engagement.ts`). Ayman first, like
   * everything new: on for him, off on any other stack until the owner opens
   * them one by one. None carries his identity, so an opened stack works at
   * once with its own name on it.
   */
  {
    key: 'dailyQuestion',
    nameAr: 'سؤال اليوم',
    descriptionAr: 'سؤال واحد كل يوم من كورسات الطالب، وسلسلة الأيام اللي جاوب فيها.',
    defaultForTenant: false,
  },
  {
    key: 'lessonNotes',
    nameAr: 'ملاحظاتي',
    descriptionAr: 'ملاحظات الطالب على المحاضرة، متعلّمة على دقيقة في الفيديو، وصفحة بيها كلها.',
    defaultForTenant: false,
  },
  {
    key: 'studyPlan',
    nameAr: 'خطة المذاكرة',
    descriptionAr: 'الطالب يختار ميعاد امتحانه، والمنصة توزّع اللي عليه على الأيام الباقية.',
    defaultForTenant: false,
  },
  {
    key: 'badges',
    nameAr: 'أوسمتي',
    descriptionAr: 'أوسمة برونز وفضة ودهب على المحاضرات والكويزات والسلسلة وغيرها.',
    defaultForTenant: false,
  },
  {
    key: 'monthlyRecap',
    nameAr: 'ملخص الشهر',
    descriptionAr: 'الشهر بالأرقام — ساعات المذاكرة والدرجات والأيام — وصورة ستوري يشيّرها.',
    defaultForTenant: false,
  },
  {
    key: 'flashCards',
    nameAr: 'بطاقات المراجعة',
    descriptionAr: 'أسئلة الكورس كبطاقات يقلبها الطالب، واللي مش حافظه بيرجعله لحد ما يحفظه.',
    defaultForTenant: false,
  },
  {
    key: 'focusRoom',
    nameAr: 'أوضة المذاكرة',
    descriptionAr: 'تايمر مذاكرة ٢٥ دقيقة وبريك، وعدد الطلاب اللي بيذاكروا معاه في نفس اللحظة.',
    defaultForTenant: false,
  },
  {
    key: 'weeklyLeague',
    nameAr: 'دوري الأسبوع',
    descriptionAr: 'نقط على شغل الأسبوع وترتيب مع طلاب نفس السنة، بيبدأ من جديد كل سبت.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first", like everything new: on for him, off on any other stack
     * until the owner opens it. Nothing in it carries his identity — the
     * pictures and links are whatever the teacher uploads — so an opened
     * stack works at once.
     */
    key: 'promoBanners',
    nameAr: 'البانرات الترويجية',
    descriptionAr: 'صور ترويجية فوق لوحة الطالب — عرض، كورس جديد، كتاب نزل — بلينك ومدة وسنة دراسية.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first": on for him, off on every other stack until the owner
     * opens it. Nothing in it is his — the numbers are typed by each stack's
     * own admin and the links are that stack's own `contact` — so an opened
     * stack shows its own counts, or nothing until it types some.
     */
    key: 'socialCounts',
    nameAr: 'عدد السوشيال ميديا',
    descriptionAr: 'عدد المتابعين على يوتيوب وفيسبوك وإنستجرام وتيك توك، بيتكتب من الإعدادات ويظهر في الصفحة الرئيسية.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first", like everything new: on for him, off on every other stack
     * until the owner opens it. It changes what a student PAYS, so a teacher
     * must decide to offer discounts — and nothing in it carries his identity,
     * so an opened stack works at once.
     */
    key: 'coupons',
    nameAr: 'كوبونات الخصم',
    descriptionAr: 'أكواد خصم بنسبة أو بمبلغ على الاشتراكات، بمدة وعدد مرات، والطالب يكتب الكود وهو بيدفع.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first", like everything new: on for him, off on every other stack
     * until the owner opens it. It only reads that stack's own students and
     * grants, and carries nothing of his, so an opened stack works at once.
     */
    key: 'subscribersReport',
    nameAr: 'المشتركين وغير المشتركين',
    descriptionAr: 'مين مشترك ومين لأ في كل كورس وكل شهر، بالأسامي والأرقام، وملف جاهز لإعلانات فيسبوك.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first", like everything new. It changes what a student PAYS, so a
     * teacher decides to run offers — and with the feature off no sale price
     * can be set or charged, so every student on that stack pays the one
     * price, exactly as before.
     */
    key: 'courseSale',
    nameAr: 'عروض الكورسات',
    descriptionAr: 'سعر عرض للشهر والترم والسنة لكل الطلبة، لوقت محدد أو مفتوح، والسعر الأصلي ظاهر جنبه متشطّب.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first", like everything new: built for HIS main number, the one
     * students have been writing to for years. Off on every other stack until
     * the owner opens it. It reads only what that stack's own linked number
     * sends on link, and carries nothing of his — but like `whatsapp.bot` it
     * needs `marketing.whatsapp` (the linked device) to receive anything.
     */
    key: 'whatsapp.history',
    nameAr: 'مين كلّمني على واتساب',
    descriptionAr: 'المحادثات اللي كانت على الرقم قبل ربطه — فلتر «كلّمني / مكلّمنيش» في الطلبة والحملات.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first", like everything new — and closed for a second reason:
     * it writes into the account of a REAL WhatsApp number, thousands of
     * times. A teacher opens it when they have a linked number and want it.
     * It carries nothing of his: names and numbers come from that stack's
     * own students.
     */
    key: 'whatsapp.contacts',
    nameAr: 'حفظ الطلبة في واتساب',
    descriptionAr: 'الطلبة بيتحفظوا جهات اتصال في واتساب الرقم المربوط بس، مش في التليفون، عشان الاستوري توصلهم.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first", like everything new. It makes discount codes on its own
     * and sends them from the WhatsApp number, so it only does anything on a
     * stack where `marketing.whatsapp` and `coupons` are open too — the runner
     * pauses a campaign rather than send a code the checkout would refuse.
     * Nothing in it carries his identity: the link is built from the stack's
     * own `APP_URL`.
     */
    key: 'campaignCoupons',
    nameAr: 'كود خصم يومي في الحملات',
    descriptionAr: 'الحملة تعمل كود خصم لكل يوم بتبعت فيه، بخصم لكل نوع اشتراك، ولينك لصفحة الاشتراك والكود مكتوب فيها.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first". Sends a code FROM the stack's linked WhatsApp number to
     * any registered student who asks, so it also needs `marketing.whatsapp`
     * (the device) AND a Turnstile key pair on the stack — without either,
     * the request step answers «إرسال الكود واقف» for everyone and nothing
     * leaves (fail closed: no human check means no codes). Off by default
     * because every code to a student who never wrote to the number is a new
     * chat on THAT teacher's personal account, and that is his to agree to.
     */
    key: 'passwordReset',
    nameAr: 'نسيت كلمة السر',
    descriptionAr:
      'الطالب يغيّر كلمة السر لوحده بكود بيوصله على الواتساب من رقم المنصة المرتبط. محتاج «حملات الواتساب» ومفتاح Turnstile على الستاك — من غيرهم الصفحة بتقول «إرسال الكود واقف».',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first". A scoped, revocable key that lets an AI assistant (Claude,
     * through the platform MCP server in `tools/platform-mcp`) call the admin
     * API with the permissions ticked on the key — and nothing else. Off by
     * default because a key is a credential that lives outside the browser,
     * and whether a stack has those at all is its owner's call. With it off,
     * `AuthGuard` refuses every key before looking it up.
     */
    key: 'agentTokens',
    nameAr: 'ربط Claude بالمنصة',
    descriptionAr:
      'مفاتيح بصلاحيات محددة بتختارها، يستخدمها Claude عشان يصحح الواجب والامتحانات ويشتغل على المنصة من غير ما يدخل من المتصفح. كل مفتاح يتلغي بضغطة.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first". The SCREEN only — «متابعة التنزيل», the list of accounts
     * that opened many lectures in a day. The wrapped key, the rate ceiling
     * and the staff notification protect every stack's uploads and ship to
     * all; this is the place to watch those accounts over days.
     */
    key: 'videoKeyWatch',
    nameAr: 'متابعة تنزيل المحاضرات',
    descriptionAr: 'قايمة بالحسابات اللي فتحت محاضرات كتير في يوم واحد، وأنهي محاضرات، وكام مرة اتكررت — عشان تعرف مين بيحاول ينزّل الكورس.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first". The review still reaches the student's thread with the
     * feature off — as the plain message it always was — so closing it costs
     * a teacher the frame, never the words. Nothing in the card is his: the
     * byline above it is already gated, and the title and mark are that
     * stack's own lecture and that stack's own marking.
     */
    key: 'homeworkChatCard',
    nameAr: 'تصحيح الواجب في الشات',
    descriptionAr: 'رد الواجب بيوصل للطالب في الشات ككارت: المحاضرة والدرجة، نقط القوة ونقط التحسين، وزرار يفتح التصحيح كامل.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first". «راح للمطبعة» tells the student — a chat message in their
     * thread plus a bell notification — once per order. With it off the button
     * does exactly what it did before: moves the order and tells nobody. Off
     * by default because a teacher who presses «راح للمطبعة» for bookkeeping
     * may not want every student told, and that is his to decide.
     */
    key: 'bookPrintNotice',
    nameAr: 'رسالة «الكتاب في الطباعة»',
    descriptionAr: 'لما الطلب يروح للمطبعة، الطالب بتوصله رسالة في الشات وإشعار إن الدفع اتأكد والكتاب في الطباعة — مرة واحدة لكل طلب.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first". «اكتب الحل»: a student on the ministry tablet (a Samsung
     * Galaxy Tab) can type the homework answer instead of photographing it.
     * Offered only on a Galaxy Tab — `isMinistryTabletModel` — and with it off
     * the card is exactly the photo upload it always was.
     */
    key: 'homework.typedAnswer',
    nameAr: 'حل الواجب كتابة على تابلت الوزارة',
    descriptionAr: 'الطالب اللي فاتح من تابلت الوزارة يقدر يكتب حل الواجب بدل ما يصوّره، والمصحّح بيقرا الحل مكتوب.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first". «السؤال المقالي اليومي»: one written question a day that
     * the teacher schedules ahead with its model answer, the student answers
     * on paper (photographed) or typed, and a person marks. Off for a tenant
     * by default because it is marking WORK — a stack that opens it has to
     * have somebody reading the answers. Nothing in it carries his identity.
     */
    key: 'dailyEssay',
    nameAr: 'السؤال المقالي اليومي',
    descriptionAr: 'سؤال مقالي كل يوم بإجابته النموذجية: الطالب يجاوب بصورة من الكراسة أو كتابة، والمصحّح يحط الدرجة، وكله في قسم واحد عند الطالب.',
    defaultForTenant: false,
  },
  {
    /*
     * "Ayman first", like everything new — and this key closes the REPORT
     * only. Recording which ad link an account came through runs on every
     * stack, ungated, so a teacher opened later finds their history already
     * there instead of starting from the day of the checkbox. It reads that
     * stack's own accounts and payments and carries nothing of his.
     */
    key: 'signupSources',
    nameAr: 'مصادر التسجيل',
    descriptionAr: 'كل لينك إعلان جاب كام حساب جديد، وكام واحد منهم دفع، ودفعوا كام — من غير أي كود من فيسبوك أو غيره.',
    defaultForTenant: false,
  },
] as const satisfies readonly FeatureDeclaration[];

export type FeatureKey = (typeof FEATURE_DECLARATIONS)[number]['key'];

/** كل المفاتيح المعلنة، لفلترة أي حاجة جاية من بره. */
export const FEATURE_KEYS = FEATURE_DECLARATIONS.map((entry) => entry.key) as readonly FeatureKey[];

/** حالة كل فيتشر على الستاك ده، بعد ما الافتراضي والمستند اتجمعوا. */
export type Entitlements = Record<FeatureKey, boolean>;

/**
 * الجهة الوحيدة اللي توقيعها بيتقبل.
 *
 * سترنج ثابتة مش دومين، لأنها مالهاش علاقة بأي هوست: لو أيمن غيّر دومينه
 * بكرة، كل مستند وقّعه قبل كده لازم يفضل صالح. ودي كمان السبب إن الاسم ده
 * مش اسم مدرّس — `sub` هو اللي بيحمل ده.
 */
export const CONTROL_ISSUER = 'ayman-platform-control';

/**
 * نسخة الشكل بتاع البايلود، مش نسخة الكتالوج.
 *
 * بتتزوّد لما **معنى** حقل يتغيّر (مثلًا لو `features` بقت تشيل حاجة غير
 * بوليان)، مش لما مفتاح فيتشر يتضاف — إضافة مفتاح مغطّاة بالإعلانات فوق.
 * ستاك قديم بيشوف `ver` مايعرفهاش بيرفض المستند ويرجع للافتراضي، وده أأمن
 * من إنه يفسّر حقل بشكل غلط.
 */
export const ENTITLEMENTS_VERSION = 1;

/**
 * البايلود جوّه الـJWS، بعد ما التوقيع يعدّي.
 *
 * ⚠️ الترتيب مهم: `jwtVerify` هو اللي بيتحقق من التوقيع و`exp`/`nbf`/`iss`/
 * `sub`، والسكيما دي بتشتغل على اللي طلع منه. عمرها ما تتنده على توكن
 * ما اتتحققش — إنها تعدّي مابيقولش إن حد وقّعه.
 *
 * `features` بتتقرا كـ`Record<string, boolean>` مقصود: المستند ممكن يكون
 * اتوقّع من نسخة أحدث فيها مفاتيح الستاك ده مايعرفهاش، والفلترة على
 * `FEATURE_DECLARATIONS` بتحصل بعدين. لو اتعملها `z.enum` هنا، مفتاح واحد
 * جديد كان هيرمي المستند كله ويقفل فيتشرز شغالة.
 */
export const EntitlementsDocumentSchema = z.object({
  iss: z.literal(CONTROL_ISSUER),
  sub: z.string().min(1),
  ver: z.literal(ENTITLEMENTS_VERSION),
  iat: z.number().int(),
  nbf: z.number().int(),
  exp: z.number().int(),
  features: z.record(z.string(), z.boolean()),
});

export type EntitlementsDocument = z.infer<typeof EntitlementsDocumentSchema>;

/** رد `GET /api/entitlements` — الماب وبس، زي ما الويب بيقراها. */
export const EntitlementsResponseSchema = z.object({
  features: z.record(z.string(), z.boolean()),
});

export type EntitlementsResponse = z.infer<typeof EntitlementsResponseSchema>;

/**
 * الافتراضي لستاك مدرّس: اللي معلن `defaultForTenant` بتاعه، من غير أي مستند.
 *
 * ده اللي بيترجع لما المستند ناقص أو غلط أو منتهي — **مش** «كله مقفول».
 * منصة بتتقفل كلها عشان توكن انتهى مش عزل، دي عطل؛ والمدرّس اللي بيدفع
 * مش هيفهم إن اللي حصل ده قرار.
 */
export function tenantDefaults(): Entitlements {
  const out = {} as Entitlements;
  for (const declaration of FEATURE_DECLARATIONS) out[declaration.key] = declaration.defaultForTenant;
  return out;
}

/**
 * الافتراضي، وفوقه اللي المستند قاله بالنص — فتح أو قفل.
 *
 * ## ليه ده مش additive زي `runtimeGrants`
 *
 * اتكتب additive أول مرة، والحجة كانت مستعارة من `auth/permissions.ts`:
 * مافيش آلية تشيل من الـbaseline. بس الاتنين مش نفس السؤال. الـgrant بيوسّع
 * عقد رول، فسحب صلاحية منه بيبان كمنصة بايظة. وده عقد **بيع**: صاحب
 * السوفتوير بيقرر مين بيشغّل إيه، و«صبري مايعرضش كتب» طلب حقيقي مالوش أي
 * شكل تاني في منظومة بتفتح بس.
 *
 * والشكل الـadditive مكانش بيعمله: `books` افتراضيه `true`، فأي `false` في
 * مستنده كانت بتتتجاهل. الطريقة الوحيدة لقفلها كانت تغيير الإعلان فوق —
 * يعني تقفل الكتب على **كل** مدرّس وتفتحها لكل واحد بمستند، وساعتها أول
 * توكن ينتهي بيطفّي كتب مدرّس دافع. الخطر اللي الـadditive اتعمل عشانه
 * بيرجع من الباب ده بالظبط.
 *
 * ## واللي فضل زي ما هو، وهو اللي بيمنع الكارثة
 *
 * القفل بيجي من مستند **اتتحقّق منه**، وبس. مستند ناقص أو منتهي أو توقيعه
 * غلط مابيقفلش حاجة: المتصل بيرجع لـ`tenantDefaults()`. فمافيش أي مسار فشل
 * بيضيّق المنصة — أوسع حاجة ممكن تحصل إنها ترجع للافتراضي المعلن.
 *
 * ومفتاح مش في `FEATURE_DECLARATIONS` بيتتجاهل، ومفتاح ناقص من المستند بياخد
 * افتراضيه. فاللي ماسك مفتاح التوقيع مايقدرش يخترع فيتشر مالهاش كود، ومستند
 * اتوقّع قبل ما مفتاح جديد يتضاف مابيقفلش المفتاح ده بالسكوت.
 */
export function applyEntitlements(features: Readonly<Record<string, boolean>>): Entitlements {
  const out = tenantDefaults();
  for (const declaration of FEATURE_DECLARATIONS) {
    const stated = features[declaration.key];
    // `typeof` مش `!== undefined`: البايلود JSON جاي من بره، و`null` جوّه
    // `features` لازم تتقرا «ماقالش حاجة» مش «قفلها».
    if (typeof stated === 'boolean') out[declaration.key] = stated;
  }
  return out;
}

/** كله مفتوح — ستاك أيمن، وبالحرف زي ما المنصة شغالة النهاردة. */
export function allEnabled(): Entitlements {
  const out = {} as Entitlements;
  for (const declaration of FEATURE_DECLARATIONS) out[declaration.key] = true;
  return out;
}
