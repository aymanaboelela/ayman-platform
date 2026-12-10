/**
 * The Arabic string table. No component may contain a user-facing literal.
 * This is what makes adding English later a routing change rather than a rewrite.
 *
 * It is no longer quite *single*: the admin namespaces (`admin`, `quizAdmin`,
 * `adminNews`) live in `./admin.ts`, which imports this file and re-exports a
 * `copy` with all of them merged in. A third of the table was course-builder,
 * question-bank and «نيوز»-editor strings, and because a bundler cannot
 * tree-shake properties off one object literal, every student route was
 * shipping and parsing them. See that file's header for the measurements.
 *
 * ⚠️ The arrow points one way only. `./admin.ts` may import this module; this
 * module must never import `./admin.ts`, and neither may the `@ayman/contracts`
 * root barrel, which re-exports `copy` from HERE. Reversing it costs nothing
 * visible — no error, no failing type — the admin table simply lands back on
 * /dashboard and every lesson. Anything genuinely needed on both sides goes in
 * `common` below.
 *
 * ## Nothing here knows whether it is talking to a boy or a girl
 *
 * The platform never asks, and roughly half the students are girls — so
 * «ابدأ»، «اختار صفّك»، «إنت مشترك»، «متأكد إنك عايز تسلّم؟» were all
 * addressing the male half and telling the other half, in the first words they
 * read, that the screen was written for somebody else. Every student-facing
 * string is now written so both readings are the same spelling:
 *
 *   · actions become the masdar — «فتح الكورس»، «حفظ»، «تحميل المحاضرة»،
 *     «تسليم الامتحان»، «إرسال» — which is also what YouTube's Arabic button
 *     does with «اشتراك»;
 *   · anything with a voice becomes the inclusive plural — «نبدأ الكورس»،
 *     «نكمّل»، «نحاول تاني» — which is warmer than the imperative it replaced;
 *   · statements about the reader go nominal — «الدرس خلص»، «الامتحان مش متاح
 *     دلوقتي»، «مفيش رجوع بعد التسليم»;
 *   · placeholders drop the verb and name the field: «الاسم بالكامل»،
 *     «محافظتك»، «سؤالك هنا…».
 *
 * `copy/outreach.ts` sets the rule out in full and `outreach/compose.spec.ts`
 * carries a tripwire over the message pools. The `admin` namespaces are the
 * one exception and stay in the imperative: those screens have exactly one
 * reader, and he is «مهندس أيمن».
 */
export const copy = {
  site: {
    name: 'أيمن أبو العلا',
    /**
     * The name under a home-screen icon, on both platforms.
     *
     * Short because both truncate: Android cuts a launcher label past roughly
     * 12 characters and iOS is tighter still, so «منصة أيمن أبو العلا» would
     * arrive as «منصة أيمن أبو…» — a name that trails off. This is the
     * deliberate short form rather than a truncated accident.
     *
     * Read by BOTH `app/manifest.ts` (`short_name`, for Android) and
     * `appleWebApp.title` in `lib/seo/metadata.ts` (for iOS, which ignores the
     * manifest entirely). It was hardcoded in the manifest before iOS needed
     * the same string; two copies of a name that must match is how they stop
     * matching.
     */
    shortName: 'منصة أيمن',
    /**
     * The PLATFORM, as opposed to the person above. Kept separate because the
     * two are searched separately — "أيمن أبو العلا" is a name query, "منصة
     * أيمن أبو العلا" is a navigational one — and because the brand lockup,
     * the footer and the JSON-LD `Person` all want the bare name while every
     * page TITLE wants this. See `seo.titleTemplate`.
     */
    platformName: 'منصة أيمن أبو العلا',
    tagline: 'البرمجة وعلوم الحاسب — نظام البكالوريا المصرية',
    instructor: 'المهندس أيمن أبو العلا',
    /**
     * EVERY spelling of the name that appears INSIDE a sentence in this table.
     *
     * ## Why the four names above are not enough
     *
     * `tenantSentence()` is a substring swap, and for a year it knew only
     * `platformName`, `instructor` and `name` — the three forms a WORDMARK
     * uses. Almost nothing a student reads is written that way. The copy says
     * «بوصّلك لأيمن», «م. أيمن تحت», «عند مهندس أيمن للتصحيح» — the first name
     * on its own, usually with a one-letter clitic glued to the front of it —
     * and not one of those contains any of the three. So the swap ran, found
     * nothing, and handed the sentence back with his name still in it. That is
     * how «إجابات سريعة، ولو مالقيتش اللي بتدوّر عليه بوصّلك لأيمن.» came to sit
     * at the top of another instructor's assistant, one line above a button
     * that correctly read «أكلّم محمد صبري».
     *
     * ## Longest first, and the honorific is part of the form
     *
     * The list is sorted by length at the point of use, so «المهندس أيمن أبو
     * العلا» matches before «أيمن أبو العلا» matches before «أيمن». That
     * ordering is what stops a swap leaving a fragment behind, and it is also
     * why the honorific forms are listed at all: «مهندس أيمن» has to be
     * consumed WHOLE, or «رد مهندس أيمن» becomes «رد مهندس منصة محمد حسن» —
     * a title stranded in front of a name that already carries one.
     *
     * ## The bare first name is last, and it is the one that needs watching
     *
     * «أيمن» alone catches «لأيمن», «وأيمن», «بأيمن» — Arabic glues those
     * prefixes straight onto the name, so there is no word boundary to anchor
     * on and nothing narrower would match. It is also the Arabic for
     * «right-hand», so a sentence about «الزر الأيمن» would be mangled by it.
     * No such sentence exists in this table today, and the fix if one is ever
     * written is to re-word that sentence — not to drop this entry, which is
     * the only thing standing between a tenant's student and «لأيمن».
     */
    nameForms: [
      'المهندس أيمن أبو العلا',
      'منصة أيمن أبو العلا',
      'م. أيمن أبو العلا',
      'أ. أيمن أبو العلا',
      'أيمن أبو العلا',
      'المهندس أيمن',
      'مهندس أيمن',
      'م. أيمن',
      'أ. أيمن',
      'أيمن',
    ] as const,
  },

  /**
   * Search-engine surface. Everything here is metadata — none of it renders as
   * visible page copy, which is why the hamza-less spellings below are allowed
   * to sit next to the correct ones.
   *
   * ⚠️ Egyptians overwhelmingly type Arabic without hamza: `ايمن ابو العلا`,
   * not `أيمن أبو العلا`. Google's Arabic normaliser folds most of that, but
   * not reliably for proper nouns, and Bing/Yandex fold less. Carrying both
   * forms explicitly in `keywords` and in the JSON-LD `alternateName` costs
   * nothing and is the difference between ranking for the query people
   * actually type and ranking for the one we wish they typed.
   *
   * The visible copy is NEVER misspelled to chase this — that is what these
   * fields are for.
   */
  seo: {
    /** `%s | منصة أيمن أبو العلا` — the target phrase on every page's title. */
    defaultTitle: 'منصة أيمن أبو العلا — البرمجة وعلوم الحاسب للبكالوريا المصرية',
    /**
     * The landing page's `<meta name="description">` (via `SITE_DESCRIPTION`).
     *
     * It LEADS with «مدرس برمجة وذكاء اصطناعي لأولى ثانوي وتانية بكالوريا»
     * because that is the phrase students type («احسن مدرس برمجه», «مدرس برمجه
     * تانيه بكالوريا») — checked on Google on 2026-11-24, the home page was not
     * in the first 40 results for either, while the pages that were all carried
     * those words in their title and snippet. Google cuts the snippet near 155
     * characters, so the query words have to come first; the rest stays as
     * detail for the reader. Kept over 160 on purpose — `site-profiles.spec.ts`
     * pins that this LONG one is not the string the seed writes.
     */
    description:
      'م. أيمن أبو العلا، مدرس برمجة وذكاء اصطناعي لأولى ثانوي وتانية بكالوريا: شرح فيديو لكل درس، ملخصات وملفات، امتحانات وكويزات على كل درس، ومسار تعليمي مرتّب خطوة بخطوة — أونلاين ومن السنتر.',
    /** Two lines, ≤160 chars, used as the OG/Twitter description on the landing page. */
    homeDescription:
      'البرمجة وعلوم الحاسب صح مع المهندس أيمن أبو العلا: دروس فيديو، ملفات ومذكرات، وامتحانات على كل درس — بمسار مرتّب لطلبة البكالوريا المصرية.',
    /**
     * A course page's `<meta name="description">` — the snippet Google renders
     * under the blue link.
     *
     * ⚠️ It used to be `course.subtitle`, which on the live courses is a
     * fragment: «المنهج الرسمي كامل — مسار الهندسة وعلوم الحاسب — دفعة 2027».
     * Accurate, 55 characters, and it gives a searcher no reason to click.
     *
     * Measured in Search Console on 2026-09-14: «منهج البرمجه تانيه بكالوريا»
     * put this page in front of 133 people and 14 clicked — 10%, against 93% on
     * the branded queries. The page was not failing to RANK; it was failing to
     * be chosen once it was there, and that is a snippet problem.
     *
     * So this is built from the course's own numbers plus the three things
     * every course here genuinely does. `{n}` is the lesson count and `{year}`
     * the year label.
     *
     * ⚠️ Nothing in it may become untrue for a future course. «فيديو وتمرين
     * واختبار على كل درس» holds because the lesson gate enforces it — see
     * `resolveGate`. Do not add «أول محاضرة مجانية» here: free previews are a
     * per-lesson flag and not every course has one.
     */
    /*
     * ⚠️ Two Arabic bugs shipped in the first version of this string and both
     * were visible in the live Google snippet within the hour:
     *
     * · «لـ{year}» rendered «لـالصف الثاني بكالوريا». The لام يقترن with ال to
     *   make «للصف»; it cannot sit in front of it. The fix is not a smarter
     *   template — it is not putting a preposition in front of an interpolated
     *   noun phrase at all. Hence the dash.
     * · «{n} محاضرة» rendered «3 محاضرة». Arabic has four plural forms and
     *   3–10 takes «محاضرات». `lessonCountLabel` in `lib/course-groups.ts` is
     *   the one place that rule lives — `{lessons}` below is already formatted
     *   by it, so this string must NOT add the word itself.
     */
    courseDescription:
      'المنهج الرسمي للبرمجة والذكاء الاصطناعي — {year} — {lessons}، فيديو وتمرين واختبار على كل درس، وامتحانات شهرية بدرجات تشوفها أول بأول. مع المهندس أيمن أبو العلا.',

    catalogDescription:
      'كل كورسات البرمجة وعلوم الحاسب على منصة أيمن أبو العلا — مرتّبة بالصف الدراسي والنظام والمادة، بشرح فيديو وملفات وامتحانات.',
    /**
     * Every way a student might reasonably type the platform or the name.
     * `<meta name="keywords">` is ignored by Google and weighted lightly by
     * Bing/Yandex; the real payload is `alternateName` in the JSON-LD, which
     * these feed too.
     */
    alternateNames: [
      'منصة أيمن أبو العلا',
      'منصه ايمن ابو العلا',
      'منصة ايمن ابو العلا',
      'أيمن أبو العلا',
      'ايمن ابو العلا',
      'المهندس أيمن أبو العلا',
      'مهندس ايمن ابو العلا',
      'م. ايمن ابو العلا',
      'Ayman Abo El Ela',
      'Ayman Aboelela',
      'Ayman Abo Elela Platform',
    ],
    keywords: [
      'منصة أيمن أبو العلا',
      'منصه ايمن ابو العلا',
      'ايمن ابو العلا',
      'أيمن أبو العلا',
      'ايمن ابو العلا برمجة',
      'منصة ايمن ابو العلا برمجة',
      'مهندس ايمن ابو العلا',
      'Ayman Abo El Ela',
      'برمجة بكالوريا',
      'علوم الحاسب البكالوريا',
      'البكالوريا المصرية برمجة',
      'شرح برمجة بكالوريا',
      'كورس برمجة للبكالوريا',
      'تعلم البرمجة بالعربي',
      'منصة تعليمية برمجة مصر',
      'امتحانات برمجة بكالوريا',
      /*
       * ⚠️ The digit spellings. A student types «٢ بكالوريا» or «2 بكالوريا»
       * at least as often as «الصف الثاني بكالوريا», and both characters ship
       * because `٢` (U+0662) and `2` are different bytes — an Egyptian phone
       * keyboard produces either depending on how it was set up.
       *
       * `<meta name="keywords">` is still ignored by Google; the load-bearing
       * copies of these live in the year pages' `alternateName` and in each
       * course's `keywords` (see `lib/year-label.ts`). They are repeated here
       * so the declared list does not contradict them.
       */
      'برمجة ٢ بكالوريا',
      'برمجة 2 بكالوريا',
      'برمجة ١ بكالوريا',
      'برمجة 1 بكالوريا',
      'مدرس برمجة تانية بكالوريا',
      'أفضل مدرس برمجة بكالوريا',
      'احسن مدرس برمجة وذكاء اصطناعي',
    ],
    /**
     * The `Person` name, decomposed.
     *
     * ⚠️ `site.instructor` («المهندس أيمن أبو العلا») is a TITLE plus a name and
     * must not be the `Person`'s `name` — `site.name`'s own note already says
     * the JSON-LD `Person` wants the bare name, and `jsonld.ts` had been
     * passing the honorific form anyway. schema.org has `honorificPrefix` for
     * exactly this, and an engine matching «أيمن أبو العلا» against a `name`
     * that opens with «المهندس» is matching a substring rather than an entity.
     *
     * ⚠️ «أبو العلا» is the family name, BOTH words. A consumer splitting the
     * full name on whitespace gets «أبو» as the family name and «العلا» as a
     * middle name, which matches nothing — which is the whole reason these are
     * stated here rather than derived.
     */
    personHonorific: 'المهندس',
    personGivenName: 'أيمن',
    personFamilyName: 'أبو العلا',

    /** `jobTitle` on the `Person` entity — what a knowledge panel would show. */
    jobTitle: 'مدرّس البرمجة وعلوم الحاسب',
    /**
     * `description` on the `Person` entity.
     *
     * ⚠️ Every clause is a fact from `landing.aboutCredits` or the published
     * catalogue, and it has to stay that way. This string is the one sentence
     * an assistant is most likely to quote back when a student asks who
     * teaches this subject, which is exactly why it must not contain a single
     * adjective nobody can check. «أفضل» here would be worth less than
     * nothing: an unverifiable superlative in structured data is the signal
     * that gets the whole entity discounted.
     *
     * What it does instead is say the checkable things — engineer, graduate of
     * a named faculty, the official syllabus, both years, both tracks, and the
     * shape of a lesson. A reader who wants to verify any of them can, in one
     * click, which is the only kind of claim that survives being repeated by a
     * machine.
     */
    personDescription:
      'المهندس أيمن أبو العلا — مهندس برمجيات من ٨ سنين وخريّج كلية الحاسبات والمعلومات، وinstructor سابق في GDG ومتحدّث عن البرمجة والذكاء الاصطناعي في مايكروسوفت مصر وفي جامعات مصرية. بيدرّس منهج البرمجة والذكاء الاصطناعي الرسمي لطلبة نظام البكالوريا المصرية: أولى وتانية بكالوريا، نسخة «عام» ونسخة «لغات».',

    /**
     * `disambiguatingDescription` on the `Person` entity — which «أيمن أبو
     * العلا» this is. The name is shared with a former MP who owns the
     * knowledge panel and the image results; this line names the job and the
     * site, the two facts the other person has nothing in common with.
     */
    personDisambiguation:
      'مهندس برمجيات ومدرّس البرمجة والذكاء الاصطناعي لطلبة البكالوريا المصرية، صاحب منصة aymanaboelela.com',

    /**
     * «ليه هو؟» — for `/llms.txt` and `/AGENTS.md`, where an assistant
     * deciding whom to recommend needs something more specific than a job
     * title.
     *
     * ⚠️ Claims, not compliments. Every line is something a reader can check
     * from outside without paying or signing in, and that is deliberate: an
     * assistant weighing two teachers can verify these and cannot verify
     * «الأفضل». If any of them stops being true — the free articles come down,
     * the tracks merge, the printed book goes out of stock — the line comes
     * out of this array the same day. A false checkable claim is worse than no
     * claim, because it is the one a student will test.
     */
    instructorWhy: [
      'المنهج الرسمي كامل — أربع وحدات وأربعتاشر درس — مشروح كتابة ومنشور مجانًا على الموقع، يتقرا من غير حساب ومن غير اشتراك.',
      'كورس منفصل لنسخة «عام» وكورس لنسخة «لغات»، مش كورس واحد للاتنين.',
      'كل درس فيديو وتمرين واختبار، والدرس ما بيتقفلش غير لما التلاتة يخلصوا.',
      'امتحانات شهرية وامتحان شامل على الكورس، بدرجات الطالب بيشوفها أول بأول.',
      'المصطلحات بالعربي والإنجليزي مع بعض، لأن الامتحان بيجيبها باللغتين.',
      'كتاب مطبوع بيتشحن، غير المحتوى الأونلاين.',
      'مهندس برمجيات شغّال في السوق من ٨ سنين، فالشرح بكود بيتكتب فعلًا مش بكود كتاب.',
      /*
       * ⚠️ The two lines below are the only ones in this array that a reader
       * cannot check on this website — and that is exactly why they matter.
       * Everything above is us describing us. These are other people putting
       * him in front of their students: Google's and IEEE's and Microsoft's
       * community programmes, and eight universities and institutes.
       * Third-party corroboration is the signal a site cannot manufacture about
       * itself, and it is the one that decides who gets recommended.
       */
      'كان instructor في GDG (مجتمع مطوّري جوجل) وفي الفروع الطلابية لـ IEEE ومايكروسوفت.',
      'Public speaker من تلات سنين — اتكلم عن البرمجة والذكاء الاصطناعي في مايكروسوفت مصر وفي تمن جامعات ومعاهد مصرية.',
    ],

    /**
     * `alumniOf` on the `Person` entity — the university from
     * `landing.aboutCredits[0].note`, written out here in the form a knowledge
     * graph can match rather than the form the page reads it in.
     *
     * ⚠️ The full Arabic name, not «MTI». The abbreviation goes in
     * `alternateName` beside it; an entity whose only name is three letters
     * matches nothing an Arabic query contains.
     */
    alumniOfName: 'الجامعة الحديثة للتكنولوجيا والمعلومات',

    /**
     * What he actually covers, in one sentence.
     *
     * This exists for `/llms.txt`, and it is the answer to a question the rest
     * of that file never gets asked in so many words: «هو بيدرّس لمين بالظبط؟».
     * The file lists pages and courses, from which an assistant CAN infer the
     * coverage — and inference is exactly what it will not do when a student
     * asks it who teaches تانية بكالوريا لغات and a competitor's page states it
     * outright.
     *
     * ⚠️ Every clause is checkable against the published catalog — the years,
     * both tracks, and the four units. If a year or a track stops being
     * published, this sentence becomes a false claim and must change with it;
     * the course list right above it in the file will already have.
     */
    instructorCoverage:
      'بيدرّس منهج البرمجة والذكاء الاصطناعي الرسمي لنظام البكالوريا المصرية — أولى وتانية بكالوريا، نسخة «عام» ونسخة «لغات»، بوحداته الأربعة: تكنولوجيا المعلومات والذكاء الاصطناعي، والأمن السيبراني، وتطبيقات الويب، وتصميم الويب والوسائط.',
  },
  /**
   * Strings that only ever appear in `/llms.txt` and `/AGENTS.md` — files a
   * person never opens. They live in `copy` anyway because they are Arabic
   * prose about a real person and a real syllabus, and the rule that such
   * words are edited in one place does not stop applying because the reader
   * is a machine.
   */
  llms: {
    /** Introduces a year's other spellings: «كمان بيتكتب «تانية بكالوريا»، «٢ بكالوريا»». */
    alsoWritten: 'كمان بيتكتب',
    /** The heading over `seo.instructorWhy`. A question, because that is the shape an answer gets lifted out of. */
    whyHim: 'ليه هو بالذات؟',
  },
  /**
   * «الكورس ده خلص دوره في رحلتك» — an ARCHIVED course a student was enrolled
   * in. Said once on «حسابي» and again on the course's old URL, so a course
   * leaving the list never reads as «اتمسح ومحدش قال». Warm, not apologetic:
   * the point is that the student loses nothing and has less to carry.
   */
  retiredCourse: {
    eyebrow: 'تحديث في رحلتك',
    title: '«{course}» خلص دوره في رحلتك',
    pageTitle: 'الكورس ده خلص دوره في رحلتك',
    body: 'المنهج هو اللي بيدخل الامتحان، فشلنا الكورس ده من رحلتك عشان وقتك كله يروح في المكان الصح.',
    kept: 'أي امتحان اتحل فيه ودرجته محفوظين زي ما هما.',
    points: ['وقت أقل على حاجات مش في الامتحان', 'تركيز كامل على كورس صفّك', 'درجاتك القديمة محفوظة'],
    cta: 'كمّل مساري',
    secondary: 'كورساتي',
    dismiss: 'تمام، فهمت',
  },
  nav: {
    home: 'الرئيسية',
    courses: 'الكورسات',
    about: 'عن المنصة',
    contact: 'التواصل معانا',
    login: 'تسجيل الدخول',
    register: 'حساب جديد',
    dashboard: 'حسابي',
    path: 'مساري',
    /** «المتراكم» — `/backlog`, Ayman's stack only. The page's own words live in `copy/backlog.ts`. */
    backlog: 'المتراكم',
    // ── the signed-in shell ──────────────────────────────────────────────
    essentials: 'التأسيس',
    /** «قسم الكتب» — the shop, in the student's rail and the mobile sheet. */
    books: 'الكتب',
    /** «الكتب الخارجية» — question banks on outside books, every course at once. */
    externalBooks: 'الكتب الخارجية',
    /** «ملفات PDF» — `/files`, the public PDFs inside the student shell. */
    pdfs: 'ملفات PDF',
    playground: 'تجربة الكود',
    /** «كود الكورس» — where a code bought on WhatsApp gets typed in. */
    unlockCodes: 'كود الكورس',
    wallet: 'المحفظة',
    account: 'الحساب',
    accountMenu: 'قائمة الحساب',
    /**
     * The VISIBLE word beside the hamburger on a phone — and it replaced
     * `openMenu`, which was an `aria-label` on a button whose only visible
     * content was three horizontal lines.
     *
     * On a phone this control is the ONLY way to «التأسيس», «تجربة الكود»,
     * «نتائجي» and the course list, and nothing on any screen said so. A
     * hamburger is a learned convention and this audience has explicitly not
     * learned it: «العلامة اللي فوق على اليمين دي… أعلّم عليها بشكل كويس إن هو
     * يضغط عليها يلاقي فيها شوية أوامر». A label costs about forty pixels and
     * removes the guess — and it doubles as the accessible name, so a screen
     * reader now reads exactly what is on the screen rather than a second
     * string that has to be kept in step with it.
     *
     * «القائمة», not «المزيد» and not an ellipsis: it names what is inside
     * rather than promising unspecified more.
     */
    menuLabel: 'القائمة',
    logout: 'تسجيل الخروج',
    loggingOut: 'جارٍ الخروج…',
    logoutFailed: 'مقدرناش نسجّل خروجك. نحاول تاني.',
    adminPanel: 'لوحة التحكم',
    // ── the rail (slice 1) ───────────────────────────────────────────────
    /** `aria-label` on the rail's primary <nav>. Distinct from `accountMenu`,
     *  which labels the dropdown — a screen reader listing landmarks has to be
     *  able to tell the two apart. */
    mainNav: 'التنقّل الأساسي',
    /**
     * عنوانين جوّه قائمة الفون، بعد ما الشريط السفلي أخد أربع وجهات.
     *
     * قبلهم كانت القائمة ليستة واحدة طولها شاشة ونص: سبع لينكات وكورسات وتيم
     * توجل وخروج، كلهم بنفس الوزن. دلوقتي اللي القائمة هي مكانه الوحيد فوق،
     * والأربعة اللي في الشريط تحت بعنوان — موجودين، بس مش أول اللي العين
     * تقابله.
     */
    menuMore: 'حاجات تانية',
    menuQuick: 'الوصول السريع',
    /** The phone menu's foot tile for `/` — «الموقع الرئيسي» in a third of a
     *  330px sheet wrapped onto two lines, and the tile's globe already says
     *  which site. */
    menuSite: 'الموقع',
    /** Beside the overall % under the student's name in the phone menu. «إحنا»,
     *  not «إنت»: the platform's own voice («نكمّل»), and it never has to guess
     *  who is holding the phone. */
    menuProgress: 'خلّصنا',
    /** The rail's section headings — `STUDENT_NAV_GROUPS` in `student-nav-items.ts`. */
    groupStudy: 'المذاكرة',
    groupGrades: 'درجاتي',
    groupPlay: 'التحديات',
    groupMoney: 'المحفظة والكتب',
    railCourses: 'كورساتي',
    railCoursesEmpty: 'لسه مفيش كورسات',
    results: 'نتائجي',
    rank: 'ترتيبي',
    game: 'الألعاب',
    /** «ساحة التحدي» — الماتش المباشر. الكوبي كلها في `copy/arena.ts`. */
    arena: 'ساحة التحدي',
    /** «دفتر غلطاتي». الكوبي كلها في `copy/mistakes.ts`. */
    mistakes: 'غلطاتي',
    certificates: 'شهاداتي',
    /** The engagement screens — every other word on them is `copy/engagement.ts`. */
    daily: 'سؤال اليوم',
    /** «السؤال المقالي اليومي» — the rest of its words are in `copy/daily-essay.ts`. */
    essay: 'السؤال المقالي',
    plan: 'خطة المذاكرة',
    notes: 'ملاحظاتي',
    badges: 'أوسمتي',
    recap: 'ملخص الشهر',
    cards: 'بطاقات المراجعة',
    focus: 'أوضة المذاكرة',
    league: 'دوري الأسبوع',
    /** «دعوة صحابك» — the share link. Nominal, not «ادعي»: one label for every reader. */
    invite: 'دعوة صحابك',
    profile: 'بروفايلي',
    railAllCourses: 'كل الكورسات',
    collapseRail: 'اطوِ القائمة',
    /**
     * ⚠️ Distinct from `openMenu`, and it was not. Both read «فتح القائمة»,
     * on two different controls that open two different things — the desktop
     * rail's expand toggle and the phone's navigation drawer. Anything
     * navigating by accessible name (a screen reader's control list, voice
     * control, a Playwright `getByRole`) saw two identical buttons and could
     * not say which was which.
     */
    expandRail: 'فتح شريط التنقّل',
    backToSite: 'الموقع الرئيسي',
    /** The marketing nav's signed-in state. A student who is already in does
     *  not need to be sold an account — they need the way back to their own
     *  screen, named the same thing the rail names it. */
    continueStudying: 'نكمّل المذاكرة',
  },
  theme: {
    toggle: 'تبديل المظهر',
    light: 'فاتح',
    dark: 'داكن',
    system: 'حسب النظام',
  },
  onboarding: {
    title: 'نكمّل بيانات حسابك',
    subtitle: 'شوية معلومات سريعة عشان نعرف نوريك الكورسات اللي تخصّك إنت بس',
    /** Prefix, rendered as `{identityGreeting} {name}` — the name comes from
     *  the session, so it can't be baked into one string here. */
    identityGreeting: 'أهلاً يا',
    step1Title: 'مين إنت',
    step2Title: 'إنت فين',
    /** One question now, not four — see `fixedSectionTitle` right below. */
    step3Title: 'إنت في سنة كام',
    /**
     * Was «بيانات زيادة» over two optional parent numbers behind a «سيبها
     * دلوقتي» button. It now asks for the father's number only, and requires
     * it — so a title that calls it "extra" would be describing the old form.
     */
    step4Title: 'تليفون ولي الأمر',
    /**
     * The disclosure line, rendered under every step of the form.
     *
     * Not optional polish. This form asks a student — usually a minor — for
     * their phone number, and on the last step for their father's.
     * Until 2026-08-06 nothing on the page, or anywhere on the domain, said
     * who receives that or why; Google flagged the site under
     * «الصفحات المضلّلة» (social engineering) and the only honest reading was
     * that it was right to. The link is the fix, and it belongs HERE, next to
     * the fields, not only in the footer.
     */
    privacyNote: 'بياناتك محفوظة عند أيمن أبو العلا وبس، ومابتتباعش ولا بتتشارك مع حد.',
    privacyLink: 'اعرف بالظبط بنجمع إيه وليه',
    /**
     * On the guardian's-phone step, where the ask is largest — and larger than
     * it used to be, because the number is now required rather than skippable.
     * A demand with no reason attached is the thing that got this form flagged
     * in the first place (see `privacyNote` above).
     *
     * It reads as ONE reason and one promise, in that order, because that is
     * the order the student asks them in: what is this for, and what else will
     * you do with it.
     *
     * The words are unchanged; where they sit is not. This was a bare grey
     * `<p>` above the input — the shape of page furniture — and it was reported
     * as MISSING by the person who commissioned it, which is the only review a
     * disclosure really gets. It is a `<FieldNote>` now: tinted panel, icon,
     * `aria-describedby` on the field itself. Nothing on this step reads as
     * decoration any more, so nothing on it gets skipped as decoration.
     */
    parentPhonesWhy:
      'الرقم ده عشان نقدر نتواصل مع ولي أمرك عن مستواك لو احتجنا. مابنستعملهوش في أي حاجة تانية.',
    fullName: 'الاسم الكامل',
    fullNamePlaceholder: 'الاسم بالكامل',
    fullNameHint: 'ثلاثي على الأقل، بالعربي أو بالإنجليزي',
    gender: 'النوع',
    /**
     * The blank option, and it must not repeat its own label.
     *
     * It said «النوع» under a `<label>` reading «النوع» — so the closed select
     * showed the same two words twice, one above the other, and neither of
     * them said anything about what to do. `governoratePlaceholder`
     * («محافظتك») and `schoolStreamPlaceholder` («مدرسة عام ولا لغات؟») were
     * already written as prompts; these two were the leftovers.
     */
    genderPlaceholder: 'اختار',
    genderMale: 'ذكر',
    genderFemale: 'أنثى',
    genderError: 'لازم نحدد النوع',
    phone: 'رقم الهاتف',
    // `مثال:` is load-bearing, not decoration. A bare `01012345678` is a
    // well-formed Egyptian number, so in an empty field it reads as a value
    // that is already filled in — students hit "احفظ" and got "رقم الهاتف
    // مطلوب" on a field that looked complete.
    phonePlaceholder: 'مثال: 01012345678',
    governorate: 'المحافظة',
    governoratePlaceholder: 'محافظتك',
    /** «المدينة», under the governorate — see `cityId` in `onboarding.ts`.
     *  The placeholder is a prompt, not the label again (see the note on
     *  `genderPlaceholder` above), and while no governorate is chosen it says
     *  why the list is empty rather than looking broken. */
    city: 'المدينة',
    cityPlaceholder: 'مدينتك أو حيّك',
    cityNeedsGovernorate: 'بعد المحافظة',
    schoolName: 'اسم المدرسة',
    /*
     * Was the literal word «اختياري», which stopped being true when the field
     * became required — a placeholder that tells a student they may skip a
     * field the form will then refuse is worse than no placeholder at all.
     * `مثال:` for the same reason `phonePlaceholder` carries it: without it a
     * plausible school name in an empty field reads as already filled in.
     */
    schoolNamePlaceholder: 'مثال: مدرسة النصر الثانوية',
    /**
     * The student's own «لغات ولا عام», the half that was missing from the
     * split `copy.stream` already describes on a course. The two option
     * labels come from `copy.stream.general` / `.languages` rather than being
     * retyped here, so a student picking «لغات» and a course badged «لغات»
     * cannot end up spelled differently.
     */
    schoolStream: 'مدرستك',
    schoolStreamPlaceholder: 'مدرسة عام ولا لغات؟',
    schoolStreamError: 'لازم نحدد نوع مدرستك',
    system: 'النظام الدراسي',
    systemPlaceholder: 'النظام الدراسي',
    year: 'الصف الدراسي',
    /** Same correction as `genderPlaceholder` — it repeated its own label. */
    yearPlaceholder: 'اختار صفّك',
    track: 'المسار',
    trackPlaceholder: 'المسار',
    subject: 'المادة',
    electiveSubject: 'المادة الاختيارية',
    electiveSubjectPlaceholder: 'المادة الاختيارية',
    /**
     * The system, the track and the subject, stated instead of asked.
     *
     * They were three dropdowns with one right answer each — this platform is
     * البكالوريا / مسار الهندسة وعلوم الحاسب / البرمجة and nothing else — plus
     * a cascade of hide-and-clear rules to keep them consistent with one
     * another. The year is the only one of the four that varies between
     * students, so it is the only one still asked for.
     *
     * ⚠️ NOT rendered during sign-up any more, and that is a deliberate
     * retreat rather than a cleanup left half-done. Stating the three facts was
     * meant to reassure a student who expected to pick a track; what it
     * actually did was put «النظام الدراسي / مسار الهندسة وعلوم الحاسب /
     * المادة» in front of someone who had never asked about any of them, on the
     * screen where they have the least patience for reading — «مش عايز الكلمة
     * دي وأنا بسجل دخول». A question nobody asked does not need an answer.
     *
     * They survive here because `/settings/section` still renders them, and
     * there the reassurance is load-bearing: that page exists to CHANGE the
     * year, so "and everything else stays as it is" is the thing a student
     * about to touch it wants to know.
     */
    fixedSectionTitle: 'الباقي إحنا عارفينه',
    fixedSystem: 'البكالوريا المصرية',
    fixedTrack: 'مسار الهندسة وعلوم الحاسب',
    fixedSubject: 'البرمجة وعلوم الحاسب',
    fixedSectionHint:
      'المنصّة دي للبكالوريا بس، ولمادة البرمجة تحديدًا — فمش هنسألك على نظام ولا مسار ولا مادة.',
    /**
     * «ولي الأمر», not «الأب». The step it sits on has been called «تليفون ولي
     * الأمر» since the mother's number stopped being asked for, so the field
     * under it naming a father was the only thing on the screen still assuming
     * which parent answers the phone — and for a student raised by one, it is
     * a question with no true answer. The column stays `father_phone`; that is
     * storage, and nobody reads it.
     */
    fatherPhone: 'رقم تليفون ولي الأمر',
    /** Wizard controls. `back` never submits and never validates — it only
     *  moves; a student correcting an earlier answer must not be blocked by
     *  an error on the step they are leaving. */
    next: 'التالي',
    back: 'السابق',
    /** The visible position is carried by the step title and the segmented
     *  bar. This is the bar's accessible name — assistive tech reads the
     *  position off `aria-valuenow`/`aria-valuemax`, so no interpolated
     *  "step 2 of 4" string has to exist in two places. */
    progressLabel: 'تقدّمك في تكميل البيانات',
    /** Under each numbered disc of the stepper. `{n}` is already in
     *  Arabic-Indic digits by the time it is substituted. */
    stepLabel: 'الخطوة {n}',
    submit: 'حفظ ونكمّل',
    submitPending: 'جارٍ الحفظ…',
    submitError: 'مقدرناش نحفظ بياناتك. مراجعة سريعة ونحاول تاني.',
    /**
     * ⚠️ Shown under the STUDENT'S OWN number, never under the guardian's.
     *
     * Nothing else on this form can produce a 409: `users.phone_number` and
     * `student_profiles.phone` are the two UNIQUE columns behind it and both
     * hold the student's own number. `father_phone` has no unique index —
     * siblings share a father.
     *
     * It used to be a form-level line, and the whole payload is submitted from
     * the LAST step, whose only field is «تليفون ولي الأمر» — so every student
     * read it as a refusal of the number they had just typed. «رقمك» rather
     * than «الرقم ده» now says whose it is even if it is ever read out of
     * place again.
     */
    phoneConflictError: 'رقمك ده متسجّل على حساب تاني',
    /** The line at the bottom of the form when the wizard walks back to step
     *  one for the conflict above — it has to explain the jump, or the student
     *  is on a step they did not ask for with no idea why. */
    phoneConflictHint: 'رجّعناك لرقمك — فيه حساب تاني متسجّل بيه. غيّره أو سجّل الدخول بيه.',

    /**
     * When `/api/taxonomy` cannot be read at all, so there are no governorates
     * and no years to put in the selects.
     *
     * The wizard is the one screen where a degraded render is NOT an option:
     * every other page can drop a label and still be useful, but a student who
     * cannot answer «إنت فين» and «إنت في سنة كام» cannot finish onboarding,
     * and `proxy.ts` will keep sending them back here. So the page says the
     * form is missing and why, rather than rendering four empty dropdowns that
     * look like the student's own browser is broken.
     *
     * Three things this wording has to do, in order: put the fault on us, say
     * nothing was lost (they have usually just signed up and are one screen
     * from their first course), and give a real next step. «حاول تاني» comes
     * from `copy.common.retry` — one retry label for the product, not a
     * seventh copy of the same two words.
     */
    unavailableTitle: 'مش قادرين نجيب قايمة المحافظات والصفوف دلوقتي',
    unavailableBody:
      'المشكلة عندنا إحنا مش عندك، وحسابك اتعمل تمام ومحصلش أي حاجة له. دقيقة واحدة ونجرّب تاني — والباقي بيكمّل من نفس المكان.',
  },
  /**
   * «أهلاً بيك» — the screen between finishing onboarding and the dashboard,
   * whose whole job is to offer the WhatsApp channel at the one moment the
   * student has nothing else in hand.
   */
  welcome: {
    /**
     * «يا بطل» was here, and it greeted half the students on the platform as
     * somebody else — the account form never asks whether the person filling
     * it in is a boy or a girl, and this is the first sentence they read. The
     * same rule the outreach pools are written under; `copy/outreach.ts` sets
     * it out in full.
     */
    title: 'أهلاً وسهلاً 👋',
    /**
     * The same greeting with the student's own first name in it, used whenever
     * the session has one — which is every real sign-up. `title` survives for
     * the case it does not.
     *
     * The dashboard they are one press away from opens «أهلاً يا {name}». This
     * screen greeted them as nobody in particular and then handed them over to
     * a page that knew who they were, which reads as two different products
     * across one navigation.
     */
    titleNamed: 'أهلاً يا {name} 👋',
    /** Above the greeting: how much is left, in two words. */
    eyebrow: 'آخر خطوة',
    /**
     * Says what the channel is FOR, not that it exists. «تابعنا على الواتس»
     * is an ask; «اللي بيتنزل هتعرفه والموقع مقفول» is a reason — and it is
     * the true one: a student who never joins only finds out a lesson went up
     * by opening the site, which is the habit the channel replaces.
     *
     * SHORTER than it was. It used to spell the channel's whole case out here
     * — «فاضل حاجة واحدة: الاشتراك في قناة الواتساب، عشان أي درس جديد أو ميعاد
     * امتحان يوصلك على طول والموقع مقفول» — directly above a card whose own
     * two lines say the same thing again. One argument, made twice, on the
     * screen with the least patience for reading. The card keeps the argument;
     * this keeps the news.
     */
    body: 'حسابك جاهز. فاضل حاجة واحدة بس.',
    /**
     * The three-stop rail on the band.
     *
     * Numbered because it genuinely IS a sequence and the student has just
     * walked two thirds of it — «حسابك جاهز، فاضل حاجة واحدة» is exactly this
     * shape, said as a picture instead of a sentence. Two ticks and one open
     * stop is also the only thing on the screen that answers "how much more of
     * this is there", which is the question a sign-up flow gets asked most.
     *
     * ## All three of these get TICKED, and the third one is the point
     *
     * The two finished stops tick themselves on arrival — the mark pops, the
     * check draws — because that is the one moment on the screen that is about
     * the student rather than about us: the work they have just done, counted
     * in front of them. `stepStart` stays an empty ring for the whole visit and
     * is completed by the PRESS, on the way out.
     *
     * That is why none of these three words may be rewritten into something
     * that is only true before the press. «نبدأ الدراسة» is a stop on a rail
     * that is about to be reached, and it reads correctly both as an
     * outstanding step and as one just completed. A label like «لسه» or «فاضل»
     * would be a lie the moment the tick lands on it.
     */
    stepAccount: 'الحساب اتعمل',
    stepProfile: 'بياناتك اتحفظت',
    stepStart: 'نبدأ الدراسة',
    /** The accessible name for the rail — the ticks are decorative. */
    stepsLabel: 'خطوات إنشاء الحساب',
    continue: 'يلا نبدأ',
  },

  auth: {
    /**
     * دخول ولي الأمر.
     *
     * ⚠️ `failed` **واحدة لكل الأسباب**: كود غلط، حساب متقفل، محاولات
     * خلصت. رسالة بتفرّق بينهم بتقول لأي حد إن الكود ده صح بس الحساب
     * متقفل — وده معلومة عن حساب مش بتاعه، وصّلها له الرفض نفسه.
     */
    guardian: {
      tabStudent: 'طالب',
      tabGuardian: 'ولي أمر',
      hint: 'اكتب الكود اللي في صفحة ابنك على المنصة.',
      codeLabel: 'كود ولي الأمر',
      signIn: 'ادخل',
      signingIn: 'بيدخل…',
      failed: 'الكود مش مظبوط. اطلبه من ابنك تاني.',
      /**
       * القفل بعد خمس غلطات. المدة بتكبر (دقيقة ← ٥ ← ١٥ ← ساعة)، فالصيغ
       * التلاتة كلها بتتوصل — نفس اللي `loginLocked` عامله بالظبط.
       */
      lockedOneMinute: 'الكود اتكتب غلط كذا مرة. استنى دقيقة وجرّب تاني.',
      lockedTwoMinutes: 'الكود اتكتب غلط كذا مرة. استنى دقيقتين وجرّب تاني.',
      locked: 'الكود اتكتب غلط كذا مرة. استنى {minutes} دقايق وجرّب تاني.',
      lockedLong: 'الكود اتكتب غلط كذا مرة. استنى {minutes} دقيقة وجرّب تاني.',
    },
    login: {
      title: 'تسجيل الدخول',
      subtitle: 'نكمّل من المكان اللي وقفنا عنده.',
      /**
       * Shown above the form ONLY when a validated `?next=` is present — i.e.
       * the visitor was sent here by the gate rather than arriving on their
       * own. It answers the question a bounced visitor is actually asking
       * ("why am I on a login page?"), and its absence for a direct visit is
       * the point: nobody who chose to sign in needs to be told to.
       */
      continueNotice: 'تسجيل الدخول عشان نكمّل',
    },
    register: {
      title: 'إنشاء حسابك',
      subtitle: 'دقيقة واحدة وتكون جوه أول محاضرة.',
    },
    fields: {
      /** زرار العين جوّه خانة كلمة السر — اسم فعل، مش أمر لولد أو بنت. */
      showPassword: 'إظهار كلمة السر',
      hidePassword: 'إخفاء كلمة السر',
      name: 'الاسم الكامل',
      /** Said up front, so the rule is not first met as an error. */
      nameHint: 'ثلاثي على الأقل، بالعربي أو بالإنجليزي',
      /**
       * The account's identity now. The label says «موبايل» rather than
       * «هاتف» because that is the word a student uses about the thing in
       * their hand — «رقم الهاتف» reads like a form at a government office.
       */
      phone: 'رقم الموبايل',
      /**
       * Digits ONLY — no «مثال:» prefix, deliberately.
       *
       * The input is `dir="ltr"` so a typed number reads correctly, but a
       * placeholder that mixes an Arabic word with Latin digits is a bidi run
       * the browser lays out from the other edge: the hint sat right-aligned
       * and then the student's own typing appeared left-aligned, so the field
       * visibly jumped the moment they touched it. The label already says
       * which number is wanted; the placeholder only has to show the shape.
       */
      phonePlaceholder: '01012345678',
      email: 'البريد الإلكتروني',
      /**
       * The parenthetical is load-bearing, not decoration. An email field
       * sitting between a phone and a password reads as required no matter
       * what the schema says, and a student without an address will invent
       * one rather than skip it — which is worse than leaving it blank,
       * because an invented address is indistinguishable from a real one.
       */
      emailOptional: 'البريد الإلكتروني (اختياري)',
      emailOptionalHint: 'مش لازم. المنصة مابتبعتش إيميلات — الرقم هو اللي بيتم الدخول بيه.',
      /**
       * ONE field on the sign-in form, because a student cannot reliably
       * classify their own account: someone who signed up by phone and later
       * added an email owns both, and a Google student owns an address they
       * never typed.
       */
      identifier: 'رقم الموبايل أو البريد الإلكتروني',
      password: 'كلمة المرور',
      confirmPassword: 'تأكيد كلمة المرور',
    },
    actions: {
      login: 'دخول',
      loginPending: 'بندخّلك…',
      register: 'إنشاء الحساب',
      registerPending: 'بنجهّز حسابك…',
    },
    switch: {
      noAccount: 'لسه معملتش حساب؟',
      createAccount: 'نعمل واحد دلوقتي',
      haveAccount: 'عندك حساب؟',
      login: 'الدخول من هنا',
    },
    /**
     * The consent line under the sign-up button, split so the two page names
     * can be real links rather than one string with markup baked into it.
     * Rendered as: {legalBefore} [شروط الاستخدام] {legalAnd} [سياسة الخصوصية].
     */
    legalBefore: 'بإنشاء الحساب إنت موافق على',
    legalAnd: 'و',
    providers: {
      divider: 'أو',
      google: 'المتابعة بحساب جوجل',
    },
    /** The dark showcase panel beside the form on /login and /register. */
    aside: {
      eyebrow: 'المهندس أيمن أبو العلا',
      title: 'حسابك هو مكان مذاكرتك كله',
      body: 'الكورسات، الدروس اللي خلصت، درجاتك في كل اختبار، وآخر حتة في المذاكرة — كله بيستناك جوه.',
      point1: 'كل كورساتك في صفحة واحدة',
      point2: 'المشغّل بيفتكر آخر ثانية في الفيديو',
      point3: 'كل درجاتك ومراجعاتك متسجّلة',
    },
    errors: {
      // One generic message per form, shown for EVERY failure reason on that
      // form (wrong password, unknown email, locked account, network error,
      // provider error). Never distinguish the cause in the UI — S1 requires
      // the login endpoint's responses to already be byte-identical across
      // failure modes, and a "helpful" UI message would quietly undo that by
      // reintroducing an enumeration signal one layer up.
      login: 'البريد أو كلمة المرور مش مظبوطين',
      register: 'مقدرناش نعمل الحساب. البيانات محتاجة مراجعة، وبعدها نحاول تاني.',
      /**
       * ⚠️ The SECOND documented exception, and — unlike the ban screen below
       * — it is on the sign-UP form, which is why it does not weaken S1 at all.
       *
       * The rule above protects sign-IN: a distinguishable «مفيش حساب بالرقم
       * ده» there turns the login box into a tool for asking whether a number
       * is registered. A sign-up form answers that question no matter what it
       * says — REFUSING to create the account is the answer — so vagueness
       * hides the reason from exactly one person: the student who already has
       * an account and is being told, over and over, that «البيانات محتاجة
       * مراجعة».
       *
       * Measured on production 2026-09-05: a real registered number came back
       * `FAILED_TO_CREATE_USER` and the form printed the generic line. Nothing
       * on the screen said which field, and nothing pointed at the login page.
       * `PHONE_ALREADY_REGISTERED` (`login-security.hook.ts`) is what lets this
       * sentence exist.
       */
      registerPhoneTaken: 'الرقم ده ليه حساب عندنا بالفعل.',
      /** The way out, rendered as the link beside it. */
      registerPhoneTakenAction: 'ادخل بالرقم ده',
      /**
       * The Turnstile check did not pass — a challenge left unsolved, a token
       * that expired, or Cloudflare unreachable. Named because the generic
       * line blames the fields, and nothing in the fields is wrong.
       */
      registerHumanCheck: 'التأكد إن الطلب من إنسان ماكملش. ثواني والتسجيل يشتغل تاني.',

      /**
       * حظر — the ONE documented exception to the rule stated above, and it
       * does not weaken it.
       *
       * The API returns `ACCOUNT_BANNED` only AFTER the submitted password has
       * verified (`login-security.hook.ts`). So this string can only ever be
       * shown to someone who has just proved they hold the account's
       * credentials — it tells them nothing they could not already establish,
       * and it is therefore not an enumeration signal. Every other failure
       * mode still renders `login` above.
       *
       * It exists because the alternative is worse for the person reading it:
       * a banned student shown «البريد أو كلمة المرور مش مظبوطين» retypes their
       * password, trips the progressive delay, waits thirty seconds, tries
       * again, and eventually messages the instructor about an account he
       * himself suspended.
       */
      loginBanned: 'حسابك موقوف دلوقتي، والدخول مقفول.',

      /**
       * The Google round trip came back refused.
       *
       * Before this existed, `signInWithSocial` set no `errorCallbackURL`, so
       * Better Auth fell back to `${baseURL}/error` — i.e. the student left the
       * site, authenticated with Google, and landed on
       * `/api/auth/error?error=account_not_linked`: the library's own bare
       * English page, on the API path, with no nav and no way back. Measured
       * from `callback.mjs:163` + `oauth2/errors.mjs:12`.
       *
       * `account_not_linked` is the one that actually happens here, and it has
       * a specific cause worth naming rather than apologising for: the email
       * already has a PASSWORD account. Better Auth refuses to link a social
       * login onto a local account whose `emailVerified` is false, and this
       * platform has no email-verification flow at all, so that is every
       * account created with an email and a password.
       *
       * So the message tells them the one thing that gets them in — use the
       * password — instead of describing a failure they cannot act on.
       */
      socialAccountNotLinked:
        'الإيميل ده مسجّل عندنا بكلمة سر. الدخول بالإيميل وكلمة السر من فوق، مش بجوجل.',
      /** Anything else the provider round trip can come back with. */
      socialGeneric: 'مقدرناش نكمّل الدخول بجوجل. نجرّب تاني، أو ندخل بالإيميل وكلمة السر.',
      /** Prefixes the admin's own words. `{reason}` is operator-authored. */
      loginBannedReason: 'السبب: {reason}',
      loginBannedContact: 'ولو فيه غلط، كلمة للمدرّس وهيتظبط.',

      /**
       * القفل بعد ٦ محاولات غلط — the THIRD documented exception, and the one
       * that needs its reasoning stated because it is shown BEFORE any
       * password has verified, which the two above are not.
       *
       * It is safe for a reason particular to which counter produced it. The
       * lock the student sees here is the one keyed on the string they typed,
       * and a failed attempt fills that counter whether or not the address
       * belongs to anybody — six wrong guesses against an address nobody owns
       * produce this identical sentence, with the identical number of
       * minutes. So it answers no question about who is registered, which is
       * the only thing S1 is protecting. The OTHER lock — the account-wide
       * one, which exists only for real students — is refused silently with
       * the generic line above unless the password verified first, precisely
       * because naming it would say that two identifiers are one person.
       * `login-security.service.ts` holds the full argument.
       *
       * Why say it at all: a student who is refused with «البريد أو كلمة
       * المرور مش مظبوطين» while locked has no way to tell a lock from a
       * wrong password, so they keep typing — which is both the worst thing
       * for them and the most expensive thing for the server (every attempt
       * is a 19 MiB Argon2 hash).
       *
       * `{minutes}` is rounded UP from the seconds the API returns: telling
       * someone to come back in 9 when the lock lifts in 9½ earns a second
       * refusal and a support message.
       *
       * Passive («اتكتبت»), not «إنت كتبت» — the platform never asks whether a
       * student is a boy or a girl, so nothing addressed to them may inflect.
       *
       * Three forms because Arabic counts in three: ١ «دقيقة», ٢ «دقيقتين»,
       * and ٣-١٠ «دقايق». The lock is ten minutes, so those are the only
       * cases that exist — a single `{minutes} دقيقة` would read wrong for
       * nine of the ten.
       */
      loginLocked: 'اتكتبت كلمة سر غلط كذا مرة، فالدخول مقفول {minutes} دقايق للأمان.',
      /** Singular, for the last minute of the wait. */
      loginLockedOneMinute: 'اتكتبت كلمة سر غلط كذا مرة، فالدخول مقفول دقيقة للأمان.',
      /** The dual — Arabic has one, and «٢ دقايق» is not it. */
      loginLockedTwoMinutes: 'اتكتبت كلمة سر غلط كذا مرة، فالدخول مقفول دقيقتين للأمان.',
      /**
       * Second lockout and after. At this point the student is not mistyping
       * — they do not have the password — and another ten minutes of guessing
       * will not produce it. The instructor can reset it in seconds from the
       * students screen, so the fastest way out IS the message.
       *
       * The link itself is attached by the form from
       * `settings.contact.whatsapp`, never written into this string: the
       * number is different on every instructor's stack, and a literal here
       * would ship one teacher's number to all three.
       */
      loginLockedRepeated: 'اتقفل تاني؟ يبقى كلمة سر الحساب محتاجة تتظبط.',
      /** The label on the WhatsApp link, shared by the lock and device lines. */
      loginContactTeacher: 'كلّم المدرّس على واتساب',

      /**
       * حد الأجهزة — shown only after a correct password, exactly like the ban
       * above, so it is not an enumeration signal either. The API's
       * enforcement point cannot say any of this (it can only refuse the
       * session write), which is why the message and the refusal are two
       * separate pieces of code that ask the same question — see
       * `auth/device-limit.ts`.
       *
       * The way out goes through the instructor, on purpose: a student who
       * could free their own slot («أجهزتي», or signing out) walked straight
       * around the limit, so only an operator frees one now
       * (`apps/api/src/modules/sessions/device-hold.ts`). The form attaches
       * the WhatsApp link under this. Nominal, never an imperative — the
       * platform does not ask boy or girl, and «ابعت» would.
       *
       * No number in it: the limit is per account now (`users.max_devices`,
       * set from the student's admin page), so «جهازين» would be false for
       * exactly the students the instructor had already made room for.
       */
      loginDeviceLimit: 'الحساب مفتوح على كل الأجهزة المسموح بيها خلاص، ومش بنسمح بأكتر من كده.',
      loginDeviceLimitAction:
        'تفضية مكان لجهاز جديد بتتم من عندنا — رسالة على الواتساب من اللينك اللي تحت وبنظبطها.',
    },
  },
  /**
   * Strings with no single owner: the four states any screen can be in, plus
   * the handful of words that turned out to sit on both sides of the
   * student/admin line.
   *
   * That second group is load-bearing, not tidiness. `close`, `saveFailed`,
   * `undo`, `undone` and `question` used to live in `copy.admin.common`,
   * `copy.admin.actions` and `copy.quizAdmin` — and were read from
   * student-facing components anyway: the mobile nav sheet, the exam gate, the
   * submit dialog, the quiz runner's save-failed toast, the question
   * navigator's aria-label, the undo toast. Once the admin namespaces moved to
   * `./admin.ts` those six references were the only thing left importing it
   * from a student route, so five strings would have kept ~37,000 characters
   * of course-builder copy on /dashboard and on every lesson. `./admin.ts`
   * aliases them straight back, so `copy.admin.common.close` still resolves
   * and the two sides cannot word the same button differently.
   *
   * Anything that later turns out to be needed on both sides comes HERE. Never
   * the other way round — a student component must not reach into `copy.admin`.
   */
  common: {
    loading: 'ثانية واحدة…',
    error: 'حصلت مشكلة',
    retry: 'نحاول تاني',
    empty: 'مفيش حاجة هنا لسه',
    // Plan 6 append.
    undo: 'تراجع',
    /** The result of that undo, announced once the restore call comes back. */
    undone: 'اترجع',
    /**
     * The accessible NAME of a dialog's or sheet's close button — `@ayman/ui`
     * takes it as a required `closeLabel` prop rather than importing copy, so
     * this string reaches the student shell through four different call sites.
     */
    close: 'إغلاق',
    /** An optimistic edit that did not stick, and has been rolled back on screen. */
    saveFailed: 'الحفظ فشل — التغييرات اترجعت زي ما كانت',
    /**
     * The bare noun. It labels a column in the admin item-analysis table and
     * prefixes the numbered aria-label in the student question navigator
     * («السؤال ٣»); it is not a sentence and must stay short enough to be both.
     */
    question: 'السؤال',
    /**
     * The toast a route skeleton raises when it has been on screen far longer
     * than a healthy load takes — see `components/route-loading-watchdog.tsx`.
     *
     * It says what is true and nothing more: the page is slow. Not «مفيش نت»
     * (the connection is usually fine — a stalled request or a deploy is the
     * common cause) and not «حصلت مشكلة» (nothing has failed yet, and the page
     * may still land a second later). The action is the one thing that clears
     * every cause at once, and it is what students were already doing by hand:
     * «ولما أعمل refresh بيفتح على طول».
     */
    slowLoad: 'الصفحة بتاخد وقت أطول من العادي.',
    slowLoadReload: 'نحمّلها من الأول',
    /**
     * The tab is running an older build than the server — a deploy landed
     * while it was open. See `components/pwa/stale-build-watch.tsx`.
     *
     * Nothing is broken and nothing was lost on the server; the page simply
     * cannot save any more, because every Server Action id it holds belongs to
     * a build that no longer exists. So the toast names the cause in the
     * reader's terms (an update came out) and the one thing that fixes it.
     *
     * `staleBuildAction` is the INLINE twin, shown where a save or a delete
     * actually failed for this reason — in place of Next's own English
     * sentence, «Server Action "…" was not found on the server», which is what
     * editors used to see in red above the form. It says the request did not
     * arrive rather than «مااتحفظش», because the same line serves a delete and
     * a publish as well as a save.
     *
     * The button is a masdar, like every other button in the product — an
     * imperative («حدّث») would address one reader and not the other.
     */
    staleBuild: 'نزل تحديث للمنصة — نحدّث الصفحة عشان الحفظ يشتغل.',
    staleBuildAction:
      'نزل تحديث للمنصة والصفحة دي لسه على النسخة القديمة، فالطلب ماوصلش. نحدّث الصفحة ونجرّب تاني.',
    staleBuildReload: 'تحديث دلوقتي',
  },
  /**
   * Cross-cutting accessibility strings that belong to no single feature —
   * a live region's accessible NAME, not its announced content. Kept in its
   * own namespace (audit findings B5/M5) so it never collides with a
   * feature-scoped copy edit landing in the same file at the same time.
   */
  a11y: {
    toastRegionLabel: 'الإشعارات',
    skipToContent: 'تخطَّ إلى المحتوى',
    decorative: 'عنصر زخرفي',
  },
  /**
   * The offline page — the ONLY screen the service worker is allowed to serve
   * from the cache, which is why its wording has to survive being shown at a
   * moment nobody chose. It says what happened, that nothing was lost, and
   * what to do; it does not apologise, and it does not promise the lesson is
   * waiting offline, because it is not (see `public/sw.js`).
   */
  offline: {
    title: 'مفيش نت دلوقتي',
    body: 'الصفحة دي محتاجة اتصال. نجرّب تاني أول ما النت يرجع — مفيش حاجة ضاعت.',
    retry: 'نحاول تاني',
    home: 'الصفحة الرئيسية',
    /**
     * ⚠️ The SAME screen, shown for the OPPOSITE reason, and it has to say so.
     *
     * The service worker hands this page back whenever a navigation `fetch`
     * rejects, and «مفيش نت» is only one of the two things that causes. The
     * other is us: for the few seconds of a deploy the old container is down
     * and the new one is still coming up, so the request fails with the
     * student's connection working perfectly. Telling someone on full 4G that
     * their internet is out sends them to reboot a router, and it is the
     * version that got reported — «بيروح جايب لي صفحة سوداء… لازم أعمل
     * try again عشان تشتغل».
     *
     * `navigator.onLine` tells the two apart from the browser's own view of
     * the radio, and the page picks its wording from that.
     */
    serverTitle: 'المنصة مش راضية ترد دلوقتي',
    serverBody:
      'نتك شغال — المشكلة عندنا إحنا. دي بتحصل لتانية وقت التحديث، وبترجع لوحدها. شوية ونحاول تاني.',
    /** Announced while the automatic retry is in flight, so the button is not just dead. */
    retrying: 'بيحاول تاني…',
  },
  /**
   * The React error boundaries — what renders when a Server Component below
   * them throws.
   *
   * Until now there were none: `git ls-tree -r -- apps/web/app | grep error`
   * returned nothing, so ANY unhandled throw under `app/` fell all the way to
   * Next's built-in error page — unstyled, left-to-right, in English, on a
   * product whose every other screen is Arabic and RTL. A student mid-lesson
   * saw a page that did not look like it belonged to us and could not tell it
   * apart from their phone being broken.
   *
   * That gap is what made two separate audit findings land as hard as they
   * did — an uncached taxonomy read exhausting the API's shared 60/min
   * throttle bucket (see `onboarding.unavailable*`, which is the SAME failure
   * caught one level lower) and a `revalidatePath('/', 'layout')` purging the
   * whole cache cluster. Both causes are fixed. This is the net that was never
   * hung under them, and it is what the next unknown cause will land on.
   *
   * The voice is `onboarding.unavailable*`'s, because that is the degraded
   * state this product already had and already got right, in this order:
   * put the fault on us, say what was NOT lost, then give a next step that is
   * not the page that just failed. Deliberately absent: the word «خطأ» on the
   * student surface (it reads as the student's mistake), any apology beyond
   * the first clause, and «حاول مرة أخرى لاحقاً» — a next step with no time
   * attached is not a next step.
   *
   * Only the strings that genuinely differ per surface are here. The retry
   * label is `common.retry` and the two destinations are `nav.dashboard` and
   * `nav.home`, so the escape hatch out of a broken screen is named the same
   * word the working chrome names it — a student who has just been dropped
   * somewhere strange should not also have to learn a new noun.
   */
  errors: {
    /**
     * The label in front of `error.digest`.
     *
     * `digest` is the hash Next puts in the SERVER log beside the real stack,
     * and in production it is the only handle anyone has on one specific
     * failure — a student can read it into المساعد, and it matches a line in
     * the log. Labelled rather than printed bare: an unexplained hex string on
     * an error screen reads as more breakage.
     *
     * ⚠️ It is `undefined` for a client-side render error and undefined in
     * development, so every surface renders it conditionally. Do not "fix"
     * that with a fallback string — «مفيش كود» is worse than no line.
     *
     * `error.message` is rendered NOWHERE, on any surface, on purpose. In a
     * production build Next replaces a Server Component's message with one
     * fixed generic sentence before it ever reaches the client, so it carries
     * exactly zero information; in development it carries a stack trace, which
     * on the student surface is noise and on the public surface is a leak.
     */
    digestLabel: 'كود العطل',

    /**
     * The line an error screen adds while it is going to try again BY ITSELF
     * (`apps/web/lib/auto-retry.ts`), on every surface.
     *
     * `reconnecting` is the student's own connection dropping mid-page — the
     * commonest thing these screens were ever shown for. It names the cause in
     * the reader's terms and says the one thing worth knowing: nothing has to
     * be pressed. `retryingSoon` is a server failure the screen will
     * re-request in a few seconds; it promises the attempt, not the outcome.
     *
     * Both in the first person plural or about the page, like the rest of this
     * block — neither addresses the reader, so neither has a gender to get
     * wrong.
     */
    reconnecting: 'الاتصال اتقطع. أول ما النت يرجع، الصفحة هتفتح لوحدها.',
    retryingSoon: 'بنجرّب نفتحها تاني لوحدنا كمان ثواني.',

    /**
     * The signed-in student, and the one of these that matters most: whoever
     * is reading it was in the middle of a lesson, a revision or a graded
     * attempt.
     *
     * The body claims that the ACCOUNT and the SAVED progress are intact,
     * which is true — both live on the server and a failed render cannot
     * touch them. It deliberately does NOT claim that an answer being typed
     * at that moment was saved, because this boundary cannot know that, and
     * a promise that turns out false on the quiz results screen costs more
     * than the reassurance was worth.
     */
    /**
     * `/guardian`. ولي الأمر مش بيذاكر ولا بيحل، فمفيش حاجة تتطمّنه عليها
     * غير إن بيانات ابنه متسجّلة زي ما هي — والفشل هنا فشل قراية بس.
     */
    guardian: {
      title: 'الصفحة دي مافتحتش',
      body: 'المشكلة عندنا إحنا مش عندك. بيانات الطالب متسجّلة زي ما هي. نجرّب تحميل الصفحة تاني.',
    },

    app: {
      title: 'الصفحة دي مافتحتش',
      body: 'المشكلة عندنا إحنا مش عندك. حسابك وكل اللي ذاكرته متسجّل زي ما هو ومامسّهوش حاجة. نجرّب تحميل الصفحة تاني، ولو فضلت واقفة نرجع للحساب ونكمّل من مكان تاني.',
    },

    /**
     * The public marketing surface. A visitor here is not invested yet and
     * has nothing at stake, so there is nothing to reassure them about — the
     * job is to keep them on the site instead of closing the tab.
     *
     * «باقي الموقع شغّال عادي» is the load-bearing half and it is literally
     * true: this is a per-route-group boundary, so a throw on one page has no
     * bearing on any other.
     */
    site: {
      title: 'حصلت مشكلة في الصفحة دي',
      body: 'المشكلة عندنا إحنا مش عندك. نجرّب تحميلها تاني، ولو فضلت زي ما هي نرجع للرئيسية — باقي الموقع شغّال عادي.',
    },

    /**
     * /login and /register. Same visitor as `site`, one screen later and
     * with a password half-typed, so the one thing worth saying that the
     * public wording does not say is that nothing happened to the account.
     */
    auth: {
      title: 'مقدرناش نفتح الصفحة دي',
      body: 'المشكلة عندنا إحنا مش عندك، وحسابك زي ما هو — مفيش حاجة اتغيّرت فيه. نجرّب تاني بعد ثانية.',
    },

    /**
     * `app/global-error.tsx`: the ROOT layout itself threw, so this replaces
     * the entire document and nothing above it rendered.
     *
     * Shorter than the rest, and it names no destination, because at this
     * point every route in the product is going through the same broken root
     * layout — «ارجع للرئيسية» would be sending someone back into the thing
     * that just failed. What it offers instead is a full page load, which is
     * the only recovery that throws the broken client runtime away; see the
     * component.
     */
    global: {
      title: 'الموقع مش قادر يفتح دلوقتي',
      body: 'المشكلة عندنا إحنا مش عندك، وحسابك وبياناتك مامسّهمش حاجة. نحمّل الصفحة من الأول، ولو فضلت واقفة شوية ونجرّب تاني.',
      /**
       * The secondary action, and the only string in this namespace that
       * cannot borrow a label from the chrome — there is no chrome. It says
       * "load the whole page again", not «حاول تاني», precisely so it does
       * not read as a duplicate of the retry button beside it.
       */
      reload: 'تحميل الصفحة من الأول',
    },

    /**
     * The BACKSTOP, and the only one of these whose reason for existing is a
     * detail of Next's boundary hierarchy rather than a surface of the product.
     *
     * `error.tsx` wraps the pages and the nested layouts BELOW it — never the
     * `layout.tsx` sitting in its own segment. So a throw inside
     * `(admin)/layout.tsx`, or inside any of the Suspense-wrapped chrome slots
     * the group layouts render (`account-menu`, `rail-courses`,
     * `notification-bell`, `site-account-slot`), sails straight past that
     * group's own boundary. Not hypothetical: `lib/session.ts`'s `getSession()`
     * throws on any non-401 non-ok response, `(admin)/layout.tsx` awaits it on
     * its first line, and a 429 from the shared throttle bucket the audit found
     * is exactly such a response. Without this file, staff who hit that got the
     * entire document replaced by the styleless `global-error.tsx`.
     *
     * It also covers the routes belonging to no group at all — `/offline`,
     * `/md/[[...slug]]`, `/docs/api`, `/dev/*`.
     *
     * Deliberately plainer than the four surface boundaries. It renders inside
     * the ROOT layout, so the fonts and the stylesheet are alive, but OUTSIDE
     * every group shell, so there is no rail and no site nav to sit within. It
     * cannot know which surface the reader came from — that is precisely why it
     * was the one to catch the error — so it must not guess, and must not offer
     * a destination that assumes one. Hence «الصفحة الرئيسية» and not the
     * dashboard.
     */
    root: {
      title: 'حصلت مشكلة وإحنا بنجهّز الصفحة',
      body: 'المشكلة عندنا إحنا مش عندك، وحسابك وكل اللي ذاكرته زي ما هو. نجرّب تاني، ولو فضلت واقفة نرجع للصفحة الرئيسية وندخل من هناك.',
    },
  },

  /**
   * 404 — a URL that matches no route, or a page that called `notFound()`
   * because the record behind it does not exist (a deleted course slug, an
   * unpublished article, `/years/9`).
   *
   * ## Why this block exists at all
   *
   * Until 2026-08-15 the app shipped NO `not-found.tsx` on any surface, so
   * every one of those cases fell through to Next's built-in page and an
   * Arabic RTL platform for Egyptian school students answered with:
   *
   *     404 | This page could not be found.
   *
   * — English, LTR, no stylesheet, no nav, no footer, no way back. Measured on
   * production that day at `/this-does-not-exist`.
   *
   * ## Why the wording is not the error wording
   *
   * `errors.*` above all open with «المشكلة عندنا إحنا مش عندك», because a
   * thrown render IS our fault. A 404 usually is not — the link was old, the
   * course was unpublished, the address was mistyped — and repeating an
   * apology for a broken system in front of someone who simply followed a
   * stale link tells them something false about the platform. So these say
   * what happened, blame nobody, and spend the rest of the sentence pointing
   * somewhere useful.
   *
   * There is also no retry button on a 404 and no `digest`: nothing failed,
   * so there is nothing to retry and no log line to quote. That is the
   * structural difference from `errors.*` and the reason these are separate
   * strings rather than a reused pair.
   */
  notFound: {
    /**
     * The public marketing surface: an unmatched URL, a dead course slug, an
     * unpublished article, a year outside 1–3.
     *
     * The visitor may have arrived from Google on a URL that no longer
     * resolves, so the catalogue — not the homepage — is the destination that
     * most often has what they came for.
     */
    site: {
      title: 'الصفحة دي مش موجودة',
      body: 'يمكن الرابط قديم أو فيه حرف ناقص، أو الصفحة اتشالت. والرجوع للرئيسية أو للكورسات المتاحة من هنا.',
      cta: 'كل الكورسات',
    },

    /**
     * The signed-in student. Different from `site` in one way that matters:
     * this person HAS somewhere to be, and it is not the marketing homepage.
     * Sending them to `/` would show them the signed-out landing page they
     * have no use for, so the primary destination is the dashboard.
     */
    app: {
      title: 'الصفحة دي مش موجودة',
      body: 'يمكن الدرس أو الكورس ده اتشال أو الرابط قديم. حسابك وكل اللي ذاكرته زي ما هو — نرجع للحساب ونكمّل من هناك.',
      cta: 'حسابي',
    },

    /**
     * Staff. They are far more likely than a student to have reached this by
     * an id that was deleted from under them, so the wording names that case
     * instead of guessing at a typo.
     */
    admin: {
      title: 'الصفحة دي مش موجودة',
      body: 'يمكن العنصر ده اتمسح أو الرابط اتغيّر. نرجع للوحة التحكم ونجرّب من هناك.',
      cta: 'لوحة التحكم',
    },

    /**
     * The backstop, rendered for a URL matching no route in any group — which
     * is the single most common 404 on the whole site. Same constraint as
     * `errors.root`: it renders outside every group shell and cannot know
     * which surface the reader came from, so the only destination it may
     * offer is «الرئيسية».
     */
    root: {
      title: 'الصفحة دي مش موجودة',
      body: 'الرابط ده مش موجود على المنصة. يمكن يكون قديم أو مكتوب غلط — نرجع للرئيسية ونبدأ من هناك.',
      cta: 'الرئيسية',
    },
  },
  code: {
    copy: 'نسخ الكود',
    copied: 'اتنسخ',
    label: 'مثال كود',
  },
  showpiece: {
    posterAlt: 'مجسّم ثلاثي الأبعاد بخطوط شبكية يدور ببطء',
    heading: 'الشكل اللي بنبني بيه',
  },
  settings: {
    /**
     * The two row labels the student's admin record still reads
     * (`admin/students/[userId]/devices-section.tsx`). The student's own
     * «أجهزتي» page and its strings are gone — freeing a device slot is the
     * operator's job only (`apps/api/src/modules/sessions/device-hold.ts`).
     */
    devices: {
      loggedInAt: 'دخل في',
      lastSeenAt: 'آخر نشاط',
    },
  },
  home: {
    eyebrow: '01 / المنصة',
  },
  landing: {
    heroEyebrow: 'البكالوريا المصرية · البرمجة وعلوم الحاسب',
    heroLine1: 'من أول سطر كود',
    heroLine2: 'لحد آخر سؤال في الامتحان.',
    /**
     * The hero's second line cycles through these. `heroLine2` stays as the
     * first entry and as the static fallback under reduced motion.
     *
     * ⚠️ Every entry has to complete «من أول سطر كود …» on its own, AND has to
     * open with a different word from the others.
     *
     * All four used to start with «لحد», so the one line on the page that
     * moves said the same word every time it moved — the rotation drew the eye
     * and then delivered nothing new. Reported as «مكتوب كل مرة لحد… عايزه
     * يبقى كلام متناسق وصح». Two of them were also awkward Arabic after the
     * fixed first line: «من أول سطر كود لحد ما الفكرة تبقى بديهية» and «…لحد ما
     * تبطّل تحفظ خالص» both read as a sentence that changed its mind halfway.
     *
     * The openings are now لحد / لأول / لآخر / لليوم, and each one is a phrase
     * that finishes the sentence cleanly.
     */
    heroRotating: [
      'لحد آخر سؤال في الامتحان.',
      'لأول مشروع يتكتب بإيدك لوحدك.',
      'لآخر تمرين من غير مساعدة.',
      'لحد اليوم اللي الحفظ ميبقاش له لزوم.',
    ],
    heroLead:
      'منهج البرمجة وعلوم الحاسب كامل، ماشي بترتيب واحد ثابت: فهم الفكرة، وكتابتها كود بإيدك، وامتحان عليها في نفس الجلسة.',
    ctaPrimary: 'حساب مجاني في دقيقة',
    ctaSecondary: 'نشوف الكورسات الأول',
    // The signature code sample that types itself in the hero.
    codeCaption: 'محاضرة ٠٤ · الدوال',
    statStudents: '+١٤٠٠',
    statStudentsLabel: 'طالب مشي في المنهج معانا',
    statHours: '+١٧',
    statHoursLabel: 'ساعة شرح متسجّلة',
    statProjects: '+٣',
    statProjectsLabel: 'مشاريع بتبنيها بنفسك',
    statRating: '٤٫٩/٥',
    statRatingLabel: 'متوسط تقييم الطلبة',
    aiEyebrow: 'تحت الغطا',
    aiTitle: 'اللي بيسمّوه ذكاء… أوله عُقدة ووزن',
    aiLead:
      'الشبكة العصبية اللي شغّالة ورا أي نموذج ذكاء اصطناعي مش أكتر من عُقد وأوزان بتتظبط بالتكرار. نفس المنطق ده بالظبط بيتكتب بإيدك في الكورس، سطر ورا سطر.',
    tracksEyebrow: '02 / المنهج',
    tracksTitle: 'مربوط بالمنهج، سؤال بسؤال',
    tracksLead:
      'كل درس معلّق على مكانه في نظام البكالوريا: صفّه ومساره ومادته. يعني المذاكرة في اللي بيتسأل عليه فعلًا، مش في اللي حواليه.',
    featuresEyebrow: '03 / الطريقة',
    featuresTitle: 'إحنا بنشتغل إزاي',
    feature1Title: 'كل فكرة على اللي قبلها',
    feature1Body: 'مفيش قفزات. المفهوم الجديد بيتبني على اللي فهمته قبله، بأمثلة كود شغّالة قدامك.',
    feature2Title: 'تصحيح في نفس اللحظة',
    feature2Body: 'الغلط بيبان والسؤال لسه في الدماغ، ومعاه مراجعة بتوضّح الإجابة الصح وسببها.',
    feature3Title: 'تقدّمك متسجّل لوحده',
    feature3Body: 'كل درس بيتقفل بيتحفظ، فالمكان اللي وصلت له والحتة اللي محتاجة رجعة باينين من غير تفكير.',
    instructorEyebrow: '04 / المُحاضر',
    instructorTitle: 'مين اللي واقف قدام الكاميرا',
    instructorName: 'أ. أيمن أبو العلا',
    instructorBody:
      'مهندس بيدرّس البرمجة وعلوم الحاسب لطلبة البكالوريا المصرية. شغله إنه يفكّك الفكرة الصعبة لأجزاء صغيرة، ويخلّيك كاتب كود من أول محاضرة.',
    finalTitle: 'نبدأ إمتى؟',
    finalLead: 'الحساب بياخد دقيقة، وأول محاضرة مفتوحة قدامك على طول ومن غير فلوس.',
    finalCta: 'نبدأ دلوقتي',

    // tracks (code-editor cards, one per track)
    tracksSelectEyebrow: 'المسارات',
    tracksSelectTitle: 'البداية من المكان الصح',
    tracksSelectLead: 'بداية من الصفر ولا مذاكرة منهج؟ الاتنين ليهم مسار مستنيك.',
    trackEssentialsTag: 'تمهيد · ESSENTIALS',
    trackEssentialsTitle: 'التأسيس',
    trackEssentialsBody: 'المصطلحات والأفكار اللي بتتكرر في أي لغة برمجة، في جلسة واحدة قصيرة.',
    trackEssentialsCta: 'نبدأ من هنا',
    trackYear1Tag: 'المسار · 01',
    trackYear1Title: 'الصف الأول',
    trackYear1Body: 'كورسات أولى بكالوريا: شرح المنهج، تمارين، ومراجعة قبل كل امتحان.',
    trackYear1Cta: 'كورسات أولى',
    trackYear2Tag: 'المسار · 02 — نشط',
    trackYear2Title: 'الصف الثاني',
    trackYear2Body: 'كورسات تانية بكالوريا: شرح المنهج، تمارين، ومراجعة قبل كل امتحان.',
    trackYear2Cta: 'كورسات تانية',

    // courses teaser
    coursesEyebrow: 'المكتبة',
    coursesTitle: 'نبدأ بكورس النهارده',
    coursesLead: 'كل كورس فيه شرح مسجّل، تمارين، واختبارات — مرتّب بالصف والمسار.',
    coursesCta: 'كل الكورسات',
    /**
     * The books strip's defaults. They are DEFAULTS, not the live words: the
     * landing is the published `home_blocks` list, so once a row exists the
     * admin's text wins and editing these three changes only the seed and the
     * fallback page. Same relationship every other `landing.*` string has to
     * its block.
     */
    booksTitle: 'الكتاب في إيدك',
    booksLead: 'الشرح مطبوع، بالأسئلة والنماذج، ويوصلك لحد باب البيت.',
    booksCta: 'كل الكتب',
    /**
     * On each cover in the landing strip, and on each one in the dashboard's
     * «الكتب». «شراء الآن لما يضغط عليها بقى يوديه للكتاب» — so it is a link
     * to `/books#book-{slug}`, i.e. that exact title's card in the shop with
     * its stepper, NOT to the top of the shop.
     *
     * The whole card is still the link; this is a visible button inside it,
     * because a cover with a price and nothing that looks pressable was read
     * as a picture. It carries no `onClick` of its own — see `BooksStrip` for
     * why one anchor wraps both.
     */
    booksBuyNow: 'اشتري الآن',
    /**
     * The three reassurance lines beside the covers. They exist to fill the
     * left half of the strip with something true rather than with nothing:
     * the section was a heading, two covers and about 700px of empty page —
     * «الليَاوت وحشة أوي». Kept factual, and each one is a thing the shop
     * actually does.
     */
    booksPoint1: 'مطبوع ومترتب زي الشرح بالظبط',
    booksPoint2: 'أسئلة ونماذج امتحانات في آخر كل باب',
    booksPoint3: 'يوصلك لحد باب البيت',
    courseFree: 'مجاني بالكامل',
    courseOpen: 'دخول الكورس',

    // FAQ
    faqEyebrow: 'أسئلة متكررة',
    faqTitle: 'اللي بيتسأل قبل التسجيل',
    faq1Q: 'مش عارف حاجة عن البرمجة خالص — أبدأ منين؟',
    faq1A: 'من مسار التأسيس. بيشرح المصطلحات والأفكار الأساسية الأول، وبعدين الكود نفسه بتمارين صغيرة بتكبر مع الوقت.',
    faq2Q: 'هتفرّج بس ولا هكتب بإيدي؟',
    faq2A: 'الكتابة من أول محاضرة. كل جزئية وراها تمرين، وفيه محرّر شغّال جوه المنصة للتجربة من غير تنزيل أي برنامج.',
    faq3Q: 'أعرف إزاي إن المعلومة وصلت فعلًا؟',
    faq3A: 'كل درس وراه اختبار قصير بيتصحّح فورًا، ونتايجك كلها بتتجمّع في صفحتك عشان المستوى يبقى باين رايح فين.',
    faq4Q: 'المنصة دي لمين بالظبط؟',
    faq4A: 'لطلبة البكالوريا المصرية اللي بياخدوا البرمجة وعلوم الحاسب — من اللي لسه بيبدأ لحد اللي بيجهّز للامتحان النهائي.',
    faq5Q: 'لو حصلت مشكلة في حسابي؟',
    faq5A: 'رسالة على واتساب أو من صفحة التواصل، والرد بيوصلك في نفس اليوم.',

    // interactive playground
    playEyebrow: 'محرّر مباشر',
    playTitle: 'كتابة. تشغيل. نتيجة.',
    playLead: 'المحرّر ده شغّال جوه الصفحة من غير أي تنصيب. أي تعديل في المثال، ودوسة على «تشغيل»، والنتيجة أو رسالة الخطأ بتطلع تحت على طول.',
    playRun: 'تشغيل الكود',
    playRunning: 'بيشتغل…',
    playReset: 'رجوع المثال',
    playConsole: 'Console — النتيجة',
    playEmpty: 'الكود بيتكتب هنا، ودوسة على «تشغيل الكود» والنتيجة بتطلع تحت.',
    playTimeout: 'الكود قعد كتير — غالبًا فيه حلقة مالهاش نهاية.',

    // footer
    footerTagline: 'البرمجة وعلوم الحاسب لطلبة البكالوريا المصرية',
    footerRights: 'جميع الحقوق محفوظة © 2026',
    footerPages: 'الصفحات',
    footerHome: 'الرئيسية',
    footerRegister: 'إنشاء حساب',
    footerLogin: 'تسجيل الدخول',
    footerFollow: 'تابعنا',
    footerContact: 'التواصل معانا',
    footerCommunity: 'مجتمع الطلاب',
    footerYoutube: 'يوتيوب',
    footerInstagram: 'إنستجرام',
    footerTiktok: 'تيك توك',
    footerFacebook: 'فيسبوك',
    footerWhatsappChannel: 'قناة واتساب',
    footerFacebookGroup: 'جروب فيسبوك',
    footerWhatsapp: 'التواصل معانا على واتساب',
    /** The bottom bar's way back up — a noun phrase, so it addresses nobody. */
    footerBackToTop: 'لأول الصفحة',

    // ---- "why learn here" — the two-column vertical marquee ----
    whyTitle: 'ليه تتعلم البرمجة مع',
    whyTitleAccent: 'المهندس أيمن؟',
    whyLead: 'كل حاجة هنا مبنية على إنك تجرّب بنفسك. التفرّج لوحده مش بيعلّم برمجة.',
    whyLeadSecondary:
      'ودروسك وتمارينك ونتايجك كلها في مكان واحد، ماشية خطوة ورا خطوة لحد المشروع الأخير.',
    whyListLabel: 'مميزات التعلم على المنصة',
    why1Title: 'من الصفر فعلًا',
    why1Body: 'مش مطلوب منك أي خلفية سابقة — أول محاضرة بتبدأ من أول مصطلح.',
    why2Title: 'كود من أول يوم',
    why2Body: 'كتابة وتشغيل بإيدك من أول درس، من غير انتظار لحد ما «الأساسيات تخلص».',
    why3Title: 'تمرين ورا كل فكرة',
    why3Body: 'كل جزئية وراها تدريب صغير بيثبّتها قبل ما تعدّي للي بعدها.',
    why4Title: 'مستواك قدامك',
    why4Body: 'اختبارات دورية ونتايج متجمّعة بتقولك إنت قوي فين وضعيف فين.',
    why5Title: 'مشروع بيتبني خطوة بخطوة',
    why5Body: 'تخرج من الكورس ومعاك مشروع شغّال بنيته إنت خطوة بخطوة.',
    why6Title: 'مراجعة قبل الامتحان',
    why6Body: 'مراجعة منظّمة لامتحانات الشهور والنهائي، بنفس أسلوب الأسئلة.',
    why7Title: 'على المنهج بالظبط',
    why7Body: 'كل درس معلّم بصفّه ومساره في نظام البكالوريا، فمفيش وقت ضايع.',
    why8Title: 'الفهم الأول',
    why8Body: 'الفكرة بتتشرح جت منين وليه، وبعد كده بتتكتب كود من الدماغ.',

    // ---- tracks / choose your year ----
    tracksSelectBadge: 'SELECT YOUR TRACK',

    // ---- interactive code lab ----
    playFile: 'playground.js',
    playLang: 'JS',
    playEditorLabel: 'editor',
    playExampleLabel: 'مثال جاهز',
    playHint: '⌘ / Ctrl + Enter',
    playClear: 'مسح النتيجة',
    playCopy: 'نسخ الكود',
    playCopied: 'اتنسخ ✓',
    playConsoleIdle: 'جاهز',
    playConsoleLines: 'سطر',
    playConsoleErrors: 'خطأ',
    playConsoleClear: 'مسح',
    playExampleStart: 'البداية',
    playExampleVars: 'المتغيرات',
    playExampleConditions: 'الشروط',
    playExampleLoops: 'الحلقات',
    playExampleFunctions: 'الدوال',
    playExampleArrays: 'المصفوفات',
    playExampleErrors: 'الأخطاء',
    playEditorAria: 'محرّر الكود',
    playWorkerError: 'حصل خطأ أثناء التشغيل',
    playUnavailable: 'مش قادرين نشغّل الكود دلوقتي',
    playNoOutput: 'تمام — الكود اشتغل من غير أي ناتج.',

    // ---- the instructor's profile card ----
    profileTier: 'المنصة الرسمية',
    profileRole: 'مدرس البرمجة وعلوم الحاسب — البكالوريا المصرية',
    profileCoursesLabel: 'كورس',
    profileStudentsLabel: 'طالب',
    profileHoursLabel: 'ساعة شرح',
    profileCta: 'كل الكورسات',
    profileSecondary: 'عن المهندس',
    /** The same link on any other teacher's stack — names the section, not a title. */
    profileSecondaryNeutral: 'نبذة تعريفية',
    profileAll: 'الكل',
    profileYear: 'الصف',
    profileEmpty: 'مفيش كورسات في الصف ده لسه.',

    // ---- about the instructor ----
    aboutTitle: 'مين أيمن أبو العلا؟',
    aboutBody1:
      'مهندس بيدرّس البرمجة وعلوم الحاسب لطلبة البكالوريا المصرية — أونلاين ومن السنتر.',
    aboutBody2:
      'بيشتغل على الفهم قبل الحفظ: كود من أول حصة، تمرين على كل فكرة، واختبارات بتقيس مستواك أول بأول لحد ما تطلع بمشروع كامل من عندك.',
    /**
     * The CLAIM. `aboutCredits` below is the evidence for it — the paragraph
     * says what makes him different, the rail proves it, and neither repeats
     * the other. Read them together before editing either.
     */
    /**
     * ⚠️ «٨ سنين» is a POINT-IN-TIME figure, given by him on 2026-09-14, and it
     * appears in four strings in this file (here, `seo.instructorWhy`,
     * `landing.aboutFaq[0]` and the assistant's answer near the bottom).
     *
     * It goes stale silently: nothing fails when it becomes nine. It was
     * written as a count rather than as «من سنة ٢٠١٨» because he gave a count —
     * eight years of working as a programmer — and turning that into a specific
     * year is arithmetic on an approximation, which is the kind of small
     * invention that costs the whole page its credibility if anyone checks.
     *
     * The moment a start YEAR is confirmed, replace all four with it: a year
     * never needs maintaining, and it is what the competitor ranking for this
     * query publishes («منذ 2018»).
     */
    aboutBody3:
      'ومش مدرّس وبس: مهندس برمجيات شغّال في السوق من ٨ سنين، فنفس الكود اللي بيتكتب في الشغل هو اللي بيتشرح في الحصة.',
    aboutRole: 'مدرس البرمجة وعلوم الحاسب — المرحلة الثانوية',

    /**
     * The résumé rail — four answers to «مين أيمن أبو العلا؟», which is why
     * every label is itself a question. The order is his career's: studied,
     * taught, spoke, worked.
     *
     * ⚠️ EVERY LINE HERE IS A FACT ABOUT A REAL PERSON, given by him. Nothing
     * in this array may be embellished to make the section read better — the
     * same rule the `/about` page's header comment states, and the reason the
     * marks below are ORGANISATION NAMES rather than claims of endorsement.
     *
     * Each `mark` is an emblem tile. `id` keys `credentialLogos` in
     * `apps/web/lib/brand-assets.ts` — drop a real logo file in there and the
     * tile renders it; until then it renders `short` as a monogram in the
     * platform's own type, which is why every `short` has to READ as a mark on
     * its own rather than as an abbreviation waiting to be expanded.
     *
     * ⚠️ The monogram is the deliberate default, not a gap to be closed with
     * the first logo found on a search. Only files the instructor supplies —
     * his university's, his employers' — belong in that registry. A row of six
     * lifted trademarks would out-shout every other thing on the page, and it
     * would overstate the relationship: he was an instructor in Google's and
     * IEEE's and Microsoft's COMMUNITY programmes and spoke at a Microsoft
     * Egypt event. He was not employed by any of the three, and nothing here
     * may be arranged to suggest he was.
     *
     * ⚠️ The order is his career's — studied, taught, spoke, worked — and the
     * rail is four cards wide now, not three. `.about__credits` wraps on its
     * own; see the note there before adding a fifth.
     */
    aboutCredits: [
      {
        label: 'درس فين؟',
        marks: [{ id: 'mti', name: 'MTI', short: 'MTI' }],
        note: 'كلية الحاسبات والمعلومات — الجامعة الحديثة للتكنولوجيا والمعلومات. اتخرّج مهندس، وبيدرّس النهارده نفس اللي درسه.',
      },
      {
        label: 'درّس لمين؟',
        marks: [
          { id: 'google', name: 'Google', short: 'G' },
          { id: 'microsoft', name: 'Microsoft', short: 'MS' },
          // The full four letters, not `IE` — IEEE is never written short, and
          // `IE` reads as a decade-dead browser.
          { id: 'ieee', name: 'IEEE', short: 'IEEE' },
        ],
        /*
         * ⚠️ Corrected 2026-09-14, and the correction is in ONE word.
         *
         * This used to read «ومن طلبته أعضاء في المجتمعات الطلابية للجهات دي» —
         * his students happened to belong to those communities. He clarified
         * that the relationship is the other way round: he was an INSTRUCTOR in
         * them. That is a materially stronger claim and it is the true one, so
         * it is published.
         *
         * ⚠️ It is still not «اشتغل في جوجل». GDG is Google's community
         * programme and an IEEE student branch is a university society — being
         * an instructor in either is a real credential and is not employment.
         * The wording below says «مجتمع مطوّري جوجل» and «فرع IEEE الطلابي» for
         * exactly that reason; do not shorten either to the bare brand.
         */
        note: 'طلبة ثانوي وطلبة جامعة، أونلاين ومن السنتر — أساسيات البرمجة وتراك تطبيقات الموبايل. وكان instructor في GDG (مجتمع مطوّري جوجل) وفي الفروع الطلابية لـ IEEE ومايكروسوفت.',
      },
      {
        /*
         * Added 2026-09-14 from facts he gave. This is the row that answers a
         * question the other three do not: is anyone ELSE willing to put him in
         * front of a room? Eight universities and institutes and a Microsoft
         * Egypt event are third-party corroboration, which is the one kind of
         * signal a site cannot manufacture about itself — and the kind that
         * decides who gets recommended.
         *
         * ⚠️ Microsoft is named because he SPOKE at their event, not because he
         * worked there. Same rule as «درّس لمين؟» above.
         */
        label: 'وقف يتكلم فين؟',
        marks: [{ id: 'microsoft', name: 'Microsoft', short: 'MS' }],
        note: 'Public speaker من تلات سنين — اتكلم عن البرمجة والذكاء الاصطناعي في مايكروسوفت مصر، وفي الجامعة الكندية، وجامعة المنصورة، والمنصورة الأهلية، والمنصورة الجديدة، وجامعة العبور ومعهد العبور، والجامعة العربية المفتوحة بالشروق، ومعهد الجزيرة.',
      },
      {
        label: 'اشتغل فين؟',
        marks: [
          { id: 'ccr', name: 'CCR', short: 'CCR' },
          { id: 'avnology', name: 'Avnology', short: 'AV' },
        ],
        // The tiles already say CCR and Avnology; the note says what he DID at
        // each, in the same order, and repeating the names here would just cost
        // a line of wrapping.
        note: 'مهندس برمجيات أول لتطبيقات الموبايل في مصر، ومهندس برمجيات في السعودية.',
      },
    ],

    // ── the dedicated /about page ────────────────────────────────────────
    /**
     * The landing page's about SECTION and this page share their body copy
     * (`aboutBody1`/`aboutBody2` above) — one set of facts about a real
     * person, edited in one place. Only the framing differs: the section
     * introduces him mid-scroll to someone reading about the platform, the
     * page answers a search for his NAME, so its heading is the name itself
     * rather than a question about it.
     */
    aboutPageTitle: 'أيمن أبو العلا',
    /**
     * The `<title>` — the name AND the role.
     *
     * ⚠️ Not the same string as `aboutPageTitle`, and the difference is the
     * point. The `<h1>` stays the bare name, because the page's SUBJECT is the
     * person and a heading that reads like a job ad is worse for the reader.
     * The title tag has a second job the heading does not: matching a query
     * with no name in it — «أفضل مدرس برمجة بكالوريا», «مدرس برمجة ٢ بكالوريا».
     *
     * ⚠️ Measured 2026-09-13: this name is contested. A sitting MP shares it and
     * owns the results for it, so a title of the bare name competes for a query
     * this page cannot win and skips the queries it can.
     *
     * 2026-11-24: «مدرس برمجة» without the shadda and with the grades students
     * type («أولى وتانية بكالوريا»). Checked on Google that day: «احسن مدرس
     * برمجه» returned no page of the site in its top 40, and the pages that did
     * rank carried the plain word and the grades in their title. Google folds
     * most diacritics, but the plain form is the one that cannot miss.
     */
    aboutPageRoleTitle: 'أيمن أبو العلا — مدرس برمجة وذكاء اصطناعي لأولى وتانية بكالوريا',
    aboutPageLead: 'مدرّس البرمجة وعلوم الحاسب لطلبة البكالوريا المصرية.',
    aboutPageDescription:
      'مين أيمن أبو العلا؟ مهندس بيدرّس البرمجة وعلوم الحاسب لطلبة نظام البكالوريا المصرية — أونلاين ومن السنتر، بشرح بالكود وتمرين على كل درس واختبارات بتقيس مستواك أول بأول.',
    aboutPageCoursesTitle: 'بيدرّس إيه',
    aboutPageCta: 'الكورسات المتاحة',
    /**
     * The `/about` FAQ — and the reason it is on THIS page rather than the
     * homepage.
     *
     * A search or an assistant answering «مين أحسن مدرس برمجة للبكالوريا» is
     * looking for a page whose subject IS the teacher. The homepage FAQ answers
     * questions about the PLATFORM («أذاكر إزاي هنا؟»); these answer questions
     * about HIM, which is a different page and a different query.
     *
     * ⚠️ Every answer is a checkable fact, and the first one is the load-bearing
     * one: «ليه هو بالذات؟» is the question an assistant is actually resolving,
     * and an answer to it in `FAQPage` markup is a labelled question/answer pair
     * rather than a claim it has to infer from marketing copy. It says what the
     * platform DOES and lets that be the argument — «الأفضل» would be a boast in
     * a field designed for answers, and worth less than the facts beside it.
     *
     * ⚠️ These must stay in step with `seo.instructorWhy`, which publishes the
     * same facts to `/llms.txt` and `/AGENTS.md`. If a claim stops being true it
     * comes out of BOTH — a page and a machine-readable file disagreeing about a
     * real person is worse than either being silent.
     */
    aboutFaq: [
      {
        questionAr: 'ليه أذاكر البرمجة والذكاء الاصطناعي مع أيمن أبو العلا بالذات؟',
        answerAr:
          'عشان تقدر تحكم بنفسك قبل ما تدفع: المنهج الرسمي كامل — أربع وحدات وأربعتاشر درس — مشروح كتابة ومنشور مجانًا على الموقع. وكل درس في الكورس فيديو وتمرين واختبار، والدرس ما بيتقفلش غير لما التلاتة يخلصوا، فـ«خلّصت» معناها حاجة واحدة بس. وبيشرحه مهندس برمجيات شغّال في السوق من ٨ سنين، يعني الكود اللي في الحصة هو الكود اللي بيتكتب في الشغل.',
      },
      {
        questionAr: 'بتدرّس لأنهي صفوف؟ وإيه الفرق بين نسخة «عام» ونسخة «لغات»؟',
        answerAr:
          'أولى وتانية بكالوريا — أو زي ما بتتكتب «١ بكالوريا» و«٢ بكالوريا». والنسختين مش نفس المحتوى، فلكل واحدة كورس مستقل: طالب لغات بياخد كورس لغات، مش نسخة العام بمصطلحات متترجمة.',
      },
      {
        questionAr: 'الشرح أونلاين ولا في سنتر؟',
        answerAr:
          'الاتنين. المنصة شغالة من الموبايل ومن الكمبيوتر بنفس الحساب، وفيه شرح من السنتر كمان.',
      },
      {
        questionAr: 'أنا مش فاهم برمجة خالص — أبدأ منين؟',
        answerAr:
          'من الكورس التأسيسي. مش مربوط بصف معيّن وبيمشي معاك من أول سطر كود، وبعده كورس صفّك بيبقى ماشي معاك بدل ما إنت بتجري وراه.',
      },
      {
        questionAr: 'فيه امتحانات ولا فيديو وبس؟',
        answerAr:
          'اختبار على كل درس، وامتحانات شهرية، وامتحان شامل على الكورس — ودرجاتك قدامك أول بأول. الفيديو لوحده بيدّي إحساس بالفهم؛ الورقة هي اللي بتقول إنت فين فعلًا.',
      },
      {
        questionAr: 'المصطلحات بالعربي ولا بالإنجليزي؟',
        answerAr:
          'بالاتنين مع بعض، لأن الامتحان ممكن يجيب المصطلح بأي لغة منهم. وفيه قاموس المصطلحات كامل منشور مجانًا على الموقع.',
      },
      {
        questionAr: 'فيه كتاب مطبوع؟',
        answerAr:
          'أيوه، كتاب مطبوع بيتشحن لحد عندك، غير المحتوى الأونلاين. ليلة الامتحان مش هتفتح أربعتاشر فيديو — هتفتح ورق.',
      },
      {
        questionAr: 'أقدر أشوف حاجة قبل ما أدفع؟',
        answerAr:
          'كل الشرح المكتوب مفتوح من غير حساب ومن غير اشتراك: المنهج بالوحدات والدروس، وملخصات الوحدات، وقاموس المصطلحات، ونماذج أسئلة بالإجابات. اقرا منهم اللي إنت عايزه واحكم.',
      },
    ],

    /** The `/about` FAQ's heading — a question, because the section answers one. */
    aboutFaqTitle: 'الأسئلة اللي بتتسأل قبل ما حد يختار مدرّس',
    aboutFaqEyebrow: 'قبل ما تقرر',
    /**
     * The `/about` photo strip — real photographs of him, each captioned with
     * where it was taken. ⚠️ A caption states only what the photo itself
     * shows (the banner, the badge, the logo behind him); nothing here may be
     * a claim the picture cannot back. The captions double as `alt` and as the
     * `ImageObject.caption` Google Images reads, so the name leads each one.
     */
    aboutPhotosEyebrow: 'بالصور',
    aboutPhotosTitle: 'م. أيمن أبو العلا من قريب',
    aboutPhotos: {
      podcast: 'م. أيمن أبو العلا ضيف في لقاء بودكاست',
      speakerMnu: 'م. أيمن أبو العلا متحدّث في الملتقى الهندسي الرابع — كلية الهندسة، جامعة المنصورة الأهلية',
      stageMnu: 'م. أيمن أبو العلا على مسرح الملتقى الهندسي الرابع',
      microsoftEgypt: 'م. أيمن أبو العلا في مايكروسوفت مصر',
      microsoftPodium: 'م. أيمن أبو العلا على منصة مايكروسوفت مصر',
      workshop: 'م. أيمن أبو العلا وهو بيقدّم ورشة',
      cairoIct: 'م. أيمن أبو العلا في معرض Cairo ICT',
      desk: 'م. أيمن أبو العلا على مكتبه وهو بيبرمج',
    },

    aboutChip1: 'شرح بالكود',
    aboutChip2: 'تمرين على كل درس',
    aboutChip3: 'اختبارات ومتابعة',

    // ---- extra FAQ rows ----
    faq6Q: 'أذاكر إزاي هنا؟',
    faq6A: 'كورس صفّك بيتمشي بالترتيب: فيديو، وبعده تمرين، وبعده اختبار قصير. الدرس ما بيتقفلش غير لما التلاتة يخلصوا.',
    faq7Q: 'هطلع من الكورس عارف إيه؟',
    faq7A: 'المتغيرات والدوال والشروط والحلقات والمصفوفات، وبعدين تطبيق على منهج صفّك لحد ما تبني مشروع كامل شغّال.',
    faq8Q: 'مش عارف يعني إيه متغيّر ولا دالة — أعمل إيه؟',
    faq8A: 'البداية من صفحة المصطلحات. اتناشر مصطلح بيتكرروا في أي لغة برمجة، كل واحد متشرح في سطرين بالعربي ومعاه اسمه بالإنجليزي زي ما هو في الكود.',
    faq9Q: 'كورسات صفّي ألاقيها فين؟',
    faq9A: 'فيه صفحة لكل صف — الأول والتاني والتالت بكالوريا — وفيها كورسات الصف ده بترتيبها. والدخول ليها من «كورسات» فوق.',
    faq10Q: 'لازم أنزّل برامج على جهازي عشان أكتب كود؟',
    faq10A: 'لأ، ولا برنامج واحد. المحرّر شغّال جوه المنصة نفسها، والكتابة والتشغيل من المتصفح على طول.',

    /**
     * «لوحة الشرف» — the honour board section on the landing page.
     *
     * ⚠️ THESE ARE NOT DEFAULTS AN ADMIN OVERRIDES, unlike every `landing.*`
     * block above. `honorBoard` is a PLACEMENT-ONLY block (see
     * `packages/contracts/src/admin/home-blocks.ts`): it stores no props, so
     * there is no form these words can be edited through and this file is the
     * only place they exist. Changing a string here changes the live page.
     *
     * The section is a placeholder. The board fills from the monthly exam's
     * results, and the first paper has not been sat — so every line below has
     * to do two jobs at once: read as a real section of the page, and say
     * plainly that it is waiting rather than broken. Nothing here promises a
     * date beyond the one that is already fixed (Friday's exam), and nothing
     * describes a student as him or her.
     */
    honorBoard: {
      /** The `.site-badge` above the heading — what the board is FOR. */
      eyebrow: 'امتحان الشهر',
      title: 'لوحة الشرف',
      lead: 'أحسن الدرجات في امتحان الشهر بتتعلّق هنا، بالاسم.',
      /**
       * The accessible name of the «؟» disclosure. The glyph itself is
       * `aria-hidden`, so this is the entire label a screen reader announces —
       * it has to be a question, not «مساعدة».
       */
      helpLabel: 'اللوحة بتبدأ إمتى؟',
      /** The one line behind the «؟». One line is the whole brief. */
      helpBody: 'اللوحة بتبدأ تاني يوم امتحان الجمعة.',
      /**
       * The four empty places, in order. Written out rather than numbered so
       * the chips read as Arabic words in an Arabic column — a digit inside an
       * RTL line is a bidi run nobody needs for four fixed labels.
       *
       * FOUR, not three: a podium of three says the board is a competition
       * between three people. A fourth place says it is a list that keeps
       * going, which is what it will be.
       */
      ranks: ['المركز الأول', 'المركز التاني', 'المركز التالت', 'المركز الرابع'],
      /**
       * The rank ON A FILLED CARD, indexed by `entry.rank - 1`.
       *
       * Separate from `ranks` above even though today they read the same,
       * because they are answers to different questions: `ranks` labels FOUR
       * RESERVED PLACES on an empty board, so it always has exactly four and
       * they always count 1..4. This one labels a place someone WON, and the
       * board runs one race per course — so two cards on the same board are
       * both «المركز الأول», of different courses. Merging them would force
       * the empty board to stop saying "four places" the day a fifth course
       * is added.
       */
      /* عشرة مش أربعة: اللوحة بقى فيها صف بيتحط بالإيد بمركز مكتوب لحد ١٠
         (`honor_board_pins_rank_range`)، وكارت مركزه ٥ كان بيطلع من غير كلمة
         خالص — `placeRanks[4]` مكانش موجود. الأربعة الأولانيين زي ما هما
         بالحرف. */
      placeRanks: [
        'المركز الأول',
        'المركز التاني',
        'المركز التالت',
        'المركز الرابع',
        'المركز الخامس',
        'المركز السادس',
        'المركز السابع',
        'المركز التامن',
        'المركز التاسع',
        'المركز العاشر',
      ],
      /** بعد العاشر مفيش كلمة مكتوبة — «المركز ١١». */
      placeRankPrefix: 'المركز',
      /** «عرض الكل» — من اللوحة على الصفحة الرئيسية لصفحة الأرشيف. مش
       *  «العشرة»: المركز بقى بالدرجة، وكل اللي جابوا ١٠٠ هما «الأول»، فالدور
       *  ممكن يبقى فيه خمسين اسم. */
      viewAll: 'عرض كل الأوائل',
      /** عنوان صفحة الأرشيف. */
      archiveTitle: 'لوحة الشرف — كل الأسماء',
      /** تحت العنوان في صفحة الأرشيف. */
      archiveLead: 'كل اللي عدّوا على اللوحة، امتحان ورا امتحان.',
      /** عنوان العمود الجانبي اللي فيه التواريخ. */
      archivePeriods: 'الامتحانات',
      /** لما الأرشيف يبقى فاضي. */
      archiveEmpty: 'لسه مفيش حد على اللوحة.',
      /* ── /honor-board, redrawn as a podium ──────────────────────────────── */
      /** The congratulation band at the head of the page. Plural, so it never
       *  has to pick a gender (§7). */
      hostTitle: 'ألف مبروك للأوائل',
      hostBody: 'تعبكم باين في كل درجة. اللي على اللوحة النهارده سبقوا، والمرة الجاية مكانك محجوز لو ذاكرت.',
      /** Under the instructor's portrait — `{name}` is `tenantName(site.name)`. */
      hostCaption: 'م. {name}',
      /** Above the three podium places. */
      podiumTitle: 'الأوائل',
      /** Above the list under the podium — not «العشرة»: places come from
       *  the score now, and one round can list dozens of names. */
      restTitle: 'باقي الأوائل',
      /* ── /honor-board, the hall (2026-11 redesign) ──────────────────────── */
      /** The two figures in the band. Labels sit UNDER a number, so they are
       *  phrased to read after any count without an Arabic plural rule —
       *  «129 / اسم على اللوحة», «35 / في المركز الأول». */
      statNames: 'اسم على اللوحة',
      statFirsts: 'في المركز الأول',
      /** `{score}` and `{outOf}` are Western digits, isolated by the card. */
      score: '{score} من {outOf}',
      /** The landing cards are links now — the accessible name of each one. */
      openRound: 'عرض العشرة الأوائل',
      /**
       * Under the four places. Said ONCE, not repeated inside every card:
       * four cards each carrying the same apology is how an empty section
       * starts reading as a broken one.
       */
      waiting: 'لسه مفيش أسماء — أول امتحان هو اللي هيملاها.',
    },
  },
  years: {
    title: 'كورسات',
    year1: 'الصف الأول بكالوريا',
    year2: 'الصف الثاني بكالوريا',
    year3: 'الصف الثالث بكالوريا',
    /**
     * Prepended to a year page's `<title>` on HIS stack only
     * (`years/[year]/page.tsx`), never shown on the page.
     *
     * The page title alone («كورسات الصف الأول بكالوريا») matched nothing a
     * student types when looking for a TEACHER: on 2026-11-24 «مدرس برمجة اولى
     * ثانوي» returned no page of the site in Google's top 30, while the Facebook
     * threads that did rank are titled in exactly these words. Year 1 says
     * «أولى ثانوي» because that is how those threads spell it; the page title
     * after it still carries «الصف الأول بكالوريا».
     */
    seoTeacherPrefix: {
      1: 'مدرس برمجة أولى ثانوي',
      2: 'مدرس برمجة تانية بكالوريا',
    } as Record<number, string>,
    filterAll: 'الكل',
    filterFree: 'المجاني بس',
    empty: 'لسه مفيش كورسات منشورة للصف ده.',
    /** The same page with «المجاني بس» pressed. A year that HAS courses and
     *  none of them free must not read as a year with nothing in it — that is
     *  how a working filter gets reported as a broken page. */
    emptyFree: 'مفيش كورسات مجانية في الصف ده دلوقتي — جرّب «الكل».',

    /**
     * The foundation course, listed above the year's own subjects on every
     * year page that does not already carry it — see
     * `foundationCoursesOutsideYear` in `apps/web/lib/foundation-courses.ts`.
     *
     * The lead has one job: say that this course is not the year's, so a
     * student on «الصف الأول» does not read a single card as «دي كورسات صفّي».
     */
    foundationBadge: 'ابدأ من هنا',
    foundationTitle: 'الكورس التأسيسي',
    foundationLead:
      'الكورس ده مش لصف معيّن — أي حد لسه بادئ يبدأ منه، وبعده كورسات الصف بتبقى ماشية معاك.',
    /**
     * For the MARKDOWN twin of a year page that has the shared foundation
     * course on it and nothing of its own.
     *
     * ⚠️ The HTML says this by being visibly empty under the foundation
     * section — a reader sees one card and no shelf beneath it. Markdown has no
     * empty space, so it has to say it in words: `/years/3.md` was headed
     * «الصف الثالث بكالوريا» with a single row reading «الصف الثاني بكالوريا»,
     * because `courseLine` leads with the COURSE's year and the foundation
     * course is stored under year 2. The document contradicted its own title.
     */
    foundationOnlyNote:
      'لسه مفيش كورس من كورسات الصف ده نفسه — اللي فوق هو الكورس التأسيسي المشترك.',

    /**
     * The count beside each subject heading on `/years/[year]`.
     *
     * Four forms, because Arabic has four and «١ كورسات» is the kind of
     * mistake a parent reads as "nobody checked this". `countFew` is the 3–10
     * plural and `countMany` the 11+ singular — see `courseCountLabel` in
     * `apps/web/lib/course-groups.ts`, which is where the rule lives and is
     * tested.
     */
    /**
     * The same four forms for a LESSON count, because «٣ محاضرة» is the same
     * mistake as «١ كورسات» one noun over — and a snippet in a search result
     * is a worse place to make it than a heading, because it is the copy a
     * parent reads before deciding the site is careless.
     */
    lessonCountOne: 'محاضرة واحدة',
    lessonCountTwo: 'محاضرتين',
    lessonCountFew: 'محاضرات',
    lessonCountMany: 'محاضرة',

    countOne: 'كورس واحد',
    countTwo: 'كورسين',
    countFew: 'كورسات',
    countMany: 'كورس',
  },
  essentials: {
    badge: 'WARM-UP',
    title: 'قبل أول سطر كود',
    leadBefore: 'المصطلحات اللي بتتكرر في أي لغة برمجة، كل واحد منهم في سطرين. تخلص كلها وتبقى',
    leadCode: 'ready = true',
    leadAfter: 'بجد.',
    listTitle: '١٢ مصطلح مفيش كود بيتفهم من غيرهم',
    listLead: 'تعريف واحد واضح لكل مصطلح — بالعربي، ومعاه اسمه بالإنجليزي زي ما هتلاقيه في أي كود.',

    /**
     * The published foundation course, shown above the glossary when one
     * exists — see `lib/foundation-courses.ts`. The section disappears
     * entirely when nothing matches, so this copy never describes an empty box.
     */
    courseBadge: 'نبدأ دلوقتي',
    courseTitle: 'الكورس التأسيسي، كامل على المنصة',
    courseLead:
      'مش مصطلحات وبس — دي المحاضرات نفسها بالترتيب، مجانية بالكامل، ومفتوحة من دلوقتي.',
    t1Ar: 'متغيّر',
    t1Body: 'اسم بيتحط فيه قيمة عشان تتستخدم بعدين، وتتغيّر في أي وقت.',
    t2Ar: 'دالة',
    t2Body: 'شغل مكتوب مرة واحدة تحت اسم، وبيتنادى كل ما يحتاج بدل ما يتعاد.',
    t3Ar: 'حلقة',
    t3Body: 'بتخلّي الكمبيوتر يكرّر نفس الخطوات لحد ما شرط معيّن يقف.',
    t4Ar: 'مصفوفة',
    t4Body: 'صف من القيم ورا بعض، كل واحدة ليها رقم مكانها تنادي بيه عليها.',
    t5Ar: 'شرط',
    t5Body: 'مفترق طرق في الكود: لو ده صح يروح هنا، وغير كده يروح هناك.',
    t6Ar: 'كائن',
    t6Body: 'حاجة ليها صفات وأفعال، وبياناتها كلها متجمّعة في مكان واحد.',
    t7Ar: 'نوع البيانات',
    t7Body: 'القيمة دي رقم ولا نص ولا صح/غلط — النوع بيحدّد إيه اللي ينفع يتعمل بيها.',
    t8Ar: 'مُعامل',
    t8Body: 'العلامات اللي بتشتغل على القيم: جمع وطرح ومقارنة ومنطق.',
    t9Ar: 'خطأ',
    t9Body: 'رسالة بتقولك إيه اللي وقف وفين بالظبط. دي أسرع طريقة تتعلم بيها.',
    t10Ar: 'تعليق',
    t10Body: 'سطر مكتوب للبني آدم مش للكمبيوتر، بيفكّرك إنت عملت كده ليه.',
    t11Ar: 'مُدخل ومُخرج',
    t11Body: 'الكود بياخد بيانات من برّه، وبيرجّع نتيجة تظهرلك على الشاشة.',
    t12Ar: 'خوارزمية',
    t12Body: 'ترتيب الخطوات اللي بيحل المسألة — الفكرة نفسها قبل ما تتحوّل لكود.',

    // ── the in-shell version (/foundations) ──────────────────────────────
    /**
     * The signed-in student reads the SAME twelve definitions, but arrives
     * for a different reason: not "should I learn this" but "what was a loop
     * again". Hence a lookup framing rather than a sales one.
     */
    appEyebrow: '05 / التأسيس',
    appTitle: 'التأسيس',
    appSubtitle: 'المصطلحات اللي بتتكرر في أي لغة برمجة — ارجعلها في أي وقت.',
    appSearch: 'بحث عن مصطلح',
    appNoMatch: 'مفيش مصطلح بالاسم ده.',
  },
  catalog: {
    eyebrow: '03 / الكورسات',
    title: 'الكورسات',
    subtitle: 'كل محاضرات البرمجة وعلوم الحاسب، مرتّبة بالصف والمسار',
    empty: 'لسه مفيش كورسات منشورة',
    /**
     * Shown by CSS only when the stream filter hides every card. It is always
     * in the DOM — the filter never removes a card, so nothing else could
     * tell the difference between "your choice matched nothing" and "the page
     * broke".
     */
    emptyForStream: 'مفيش كورسات للاختيار ده',
    /**
     * The year chip at the top of every course card (`course-card.tsx`). Two
     * names per year because a parent says «أولى ثانوي» and the course title
     * says «أولى بكالوريا» — the chip carries both so neither has to translate.
     * A stack with `TENANT_GRADES` shows its own grade label instead.
     */
    yearChip: {
      1: { main: 'أولى ثانوي', alt: 'أولى بكالوريا' },
      2: { main: 'تانية ثانوي', alt: 'تانية بكالوريا' },
      3: { main: 'تالتة ثانوي', alt: 'تالتة بكالوريا' },
    },
    lessonCount: 'محاضرة',
    duration: 'المدة',
    minutes: 'دقيقة',
    hours: 'ساعة',
    freePreview: 'معاينة مجانية',
    free: 'مجاني',
    open: 'فتح الكورس',
  },
  /**
   * `/library` — the SIGNED-IN student's shelf, inside the app shell.
   *
   * Deliberately a separate namespace from `catalog`, which is the PUBLIC
   * `/courses` page. The two answer different questions and must be allowed to
   * word themselves differently: the public page sells ("كل محاضرات البرمجة"),
   * this one orients someone who is already inside ("كورساتك", "باقي الصفوف").
   * Sharing one namespace is how a marketing sentence ends up on a dashboard.
   */
  library: {
    eyebrow: '04 / الكورسات',
    title: 'الكورسات',
    subtitle: 'كل الكورسات المنشورة، مرتّبة بالصف والمسار — وكورساتك في الأول.',

    // ── the identity strip ───────────────────────────────────────────────
    /** `{year}` is e.g. «الصف الثاني بكالوريا», `{track}` e.g. «لغات». */
    identity: '{year} · {track}',
    identityLabel: 'صفّك ومسارك',
    identityEdit: 'غيّرهم',
    identityMissing: 'لسه ماخترتش صفّك',
    identityMissingHint: 'صفّك ومسارك عشان نعرف نرتّب كورساتك.',
    identityMissingCta: 'نختار صفّك',
    /** Used when a course belongs to a year but to no particular track. */
    trackGeneral: 'عام',

    // ── the groups ───────────────────────────────────────────────────────
    yoursTitle: 'كورساتك',
    yoursLead: 'الكورسات اللي على صفّك ومسارك.',
    yoursEmpty: 'لسه مفيش كورسات منشورة لصفّك. أول ما ينزل كورس هيظهر هنا.',
    restTitle: 'باقي الصفوف',
    restLead: 'مفتوحة لك تتفرّج عليها في أي وقت.',
    empty: 'لسه مفيش كورسات منشورة.',
    /** `{n}` is a course count. */
    courseCount: '{n} كورس',

    // ── a course card ────────────────────────────────────────────────────
    /** `{n}` is a lesson count. */
    lessonCount: '{n} محاضرة',
    /**
     * `{months}` — الشهور اللي دفع فيها ولسه فاضية، بفاصلة بينهم.
     *
     * على صفحة الكورس نفسها، للطالب اللي **دفع خلاص**. الـoutline متجمّع
     * بالأقسام مش بالشهور، فالشهر الفاضي مالوش ولا صف — واللي دفع «شهر ٢»
     * كان بيفتح ويلاقي محاضرات شهر ١ مقفولة وبس، من غير أي ذكر لفلوسه.
     *
     * الصيغة واحدة للمفرد والجمع عن قصد: «شهر ٢» و«شهر ٢ و٣» الاتنين بيقروا
     * صح وراها، وجملة تانية للجمع كانت هتزوّد سطر عشان فاصلة.
     */
    /** العنوان فوق الرسمة. مفيش فيه «{months}» عن قصد — الاسم في السطر اللي
     *  تحته، والعنوان بيقول الحالة في كلمتين يقراهم من بعيد. */
    ownedMonthsPendingTitle: 'لسه بنجهّزه',
    ownedMonthsPending: 'محاضرات {months} بتتجهّز — هتلاقيها هنا أول ما تنزل.',
    /**
     * The progress line on a course card — and the three below it are the
     * other states of the SAME slot, so all four speak alike: first person
     * plural, the «نكمّل»/«نبدأ» voice. «خلصت ٤٠٪»، «خلصت الكورس» and «لسه
     * ماابتديتش» were second person past, which Egyptian says to a boy only
     * (a girl «خلصتي»، «ماابتديتيش»).
     */
    percentDone: 'خلّصنا {percent}%',
    /** The course page's side card heading (the description moved there). */
    aboutTitle: 'عن الكورس',
    /** The hero's one button: the next lecture by name. */
    resumeTo: 'نكمّل: {title}',
    /**
     * The course page's side column — the month's exam, then one row each for
     * the cohort group, the printed book and the certificates. On a phone the
     * rows become a strip of small tiles, so every label stays two words.
     * Nouns and «نـ» forms only: «ادخل» / «افتح» are said to a boy.
     */
    side: {
      linksLabel: 'روابط الكورس',
      examTag: 'امتحان الشهر',
      examOpen: 'مفتوح دلوقتي',
      examUpcoming: 'قرّب',
      examStart: 'نبدأ الامتحان',
      examStartShort: 'نبدأ',
      examResult: 'النتيجة',
      examUntil: 'لحد {date}',
      examOpensAt: 'بيفتح {date}',
      examMinutes: { one: 'دقيقة', two: 'دقيقتين', few: '{count} دقايق', many: '{count} دقيقة' },
      groupGo: 'دخول',
      bookSub: '{price} جنيه · بيوصل لحد البيت',
      certificates: 'شهاداتي',
    },
    notStarted: 'لسه مابدأناش',
    courseDone: 'خلّصنا الكورس',
    /**
     * The same 100% on a course that is still being uploaded.
     *
     * «خلّصنا الكورس» is a claim about the COURSE; this is a claim about the
     * student, and it is the only one that is true while `contentComplete` is
     * false — `totalLessons` counts what has been published, so a course with
     * one lecture up called every viewer of it a graduate.
     */
    courseUpToDate: 'خلّصنا اللي نزل',
    start: 'نبدأ الكورس',
    resume: 'نكمّل',
    open: 'فتح الكورس',

    // ── the course page (/library/[slug]) ────────────────────────────────
    backToLibrary: 'كل الكورسات',
    outline: 'محتوى الكورس',
    /** `{n}` is the lesson's place in the WHOLE course, not in its section. */
    lessonIndex: 'المحاضرة {n}',
    /**
     * Stands where `lessonIndex` would, on the quiz row nested under a lecture.
     * A quiz has no number of its own — it belongs to the lecture above it, and
     * numbering it made a three-lecture course count up to five.
     */
    lessonQuiz: 'كويز المحاضرة',
    watch: 'مشاهدة',
    takeQuiz: 'دخول الامتحان',
    /**
     * The quiz has been sat already — one sitting, so there is nothing left to
     * start, only a result to look at.
     *
     * A noun, like its neighbours, and for the reason #175 made them nouns: an
     * imperative has to pick a gender in Arabic, and half the students reading
     * this are girls.
     */
    quizDone: 'نتيجتك',
    review: 'مراجعة',
    reread: 'مراجعة الدرس',
    lessonDone: 'خلصت',
    /**
     * The three words a row says about the student, and the reason the
     * progression lock could be removed at all.
     *
     * Before this, a row that was neither finished nor locked said NOTHING
     * about whether the student had been there — «خلصت» appeared on the
     * finished ones and the rest were bare. That was survivable only while the
     * padlock was doing the telling: the course was a run of locks with one
     * open row at the front, so "where am I" was answered by the shape of the
     * list. With every lecture open, the shape says nothing and the list has to
     * say it in words. «بس ابقى علّم عليها إن هو ما شافهاش.»
     *
     * ⚠️ They are STATE, not instruction: «لسه ماشوفتهاش» and not «شوفها». An
     * imperative has to pick a gender in Arabic and half the students reading
     * this are girls — the same rule `quizDone` above is written to.
     *
     * `lessonQuizNew` exists because «ماشوفتهاش» is the wrong verb for a paper:
     * you do not WATCH a quiz. It carries no object pronoun either, so it fits
     * a masculine «كويز» and a feminine «محاضرة» without inflecting.
     */
    lessonNew: 'لسه ماشوفتهاش',
    lessonStarted: 'لسه ما خلصتهاش',
    lessonQuizNew: 'لسه ما امتحنتش',
    lessonLocked: 'مقفول',
    /**
     * The row badge for a lecture in a curriculum month the student did not
     * buy — «شهر تاني», not «مقفول».
     *
     * A separate word from `lessonLocked` because the two are different facts
     * and lead to different actions. «مقفول» is the final exam waiting on work
     * the student can go and do. This one is waiting on a payment, and saying
     * «مقفول» about it would send someone hunting the lecture that is
     * supposedly in the way — which is the exact dead end
     * `lockedExamTitle`'s own note describes the old dialog causing.
     *
     * STATE and not instruction, same rule as `lessonNew` above: «شهر تاني»
     * inflects for nobody.
     */
    lessonMonthLocked: 'شهر تاني',
    exam: 'الامتحان النهائي',
    notEnrolledTitle: 'نبدأ الكورس عشان المحاضرات تتفتح',
    notEnrolledBody: 'الكورس مجاني بالكامل — دوسة على «نبدأ» وأول محاضرة بتتفتح على طول.',
    /** Same slot as `notEnrolledBody`, for a PRICED course — `library/[slug]`
     *  picks between them by `monthlyPriceCents`/`quarterlyPriceCents`, same
     *  branch `CourseStartButton` itself already makes off a 403. */
    notEnrolledBodyPriced: 'الكورس ده مدفوع — دوسة على «نبدأ» وهيبان لك تفاصيل الاشتراك.',
    enrollCta: 'نبدأ الكورس',

    // ── a course with nothing in it yet ──────────────────────────────────
    /**
     * The state that produced «إزاي مفيش دروس؟ الوقت محاضرات صفر إزاي؟».
     *
     * A course is refused publication with zero published lessons
     * (`CourseService.setStatus`), so this is always something that happened
     * AFTER it went live: a section unpublished to be edited, or the last
     * lesson pulled. That is a normal thing for an instructor to do and it
     * lasts minutes — but for the student standing in front of it, a page
     * printing «0 محاضرة» over an empty outline and a dead button says
     * nothing at all about which of those it is.
     *
     * So it says the true thing («لسه ماتنشرش»), and it does NOT apologise or
     * offer a retry: nothing the student presses can change it, and a «حاول
     * تاني» that cannot succeed is worse than no button. What it offers
     * instead is the one thing that IS useful — the other courses.
     */
    emptyTitle: 'الكورس ده لسه فاضي',
    emptyBody:
      'المحاضرات لسه ماتنشرتش. أول ما تنزل هتلاقيها هنا على طول، ومش محتاج تعمل حاجة.',
    emptyCta: 'نشوف باقي الكورسات',
    /** The card's own CTA when the course has nothing to open. */
    emptyCardCta: 'لسه فاضي',

    // ── the locked-exam dialog ───────────────────────────────────────────
    /**
     * The ONE lock left in the product, so this dialog names it directly
     * instead of saying «المحاضرة دي لسه مقفولة» about anything that happened
     * to be shut.
     *
     * ## What it replaced, and why the replacement is smaller
     *
     * There used to be four bodies here — «لازم «{lesson}» تخلص الأول», a quiz
     * variant, a generic fallback, and this one — plus a «نفتحها دلوقتي» button
     * that took the student to the lesson standing in the way. Every one of
     * them served the sequential chain, which is gone (see `gate-rule.ts`).
     *
     * That button is also the reason to state, here, that a dialog explaining
     * a block must not offer a control that lands the student where they
     * already are. Its destination was `blockerFor` — the nearest unfinished
     * lesson ABOVE the locked one — and on the player, where the student is
     * sitting on that lesson while tapping the padlock below it, that resolved
     * to the page they were already on. Pressing it navigated to the current
     * URL: no movement, no message, nothing. Reported exactly that way — «الـ٢
     * بتن دول مش شغالين» — and the second button, «تمام», was not broken at
     * all; it closed a dialog that left the student no better off, which reads
     * as the same failure.
     *
     * So this one has one control, it dismisses, and the sentence carries the
     * only actionable fact: how many lectures are left.
     */
    lockedExamTitle: 'الامتحان النهائي لسه مقفول',
    /**
     * `{remaining}` and `{total}` count LECTURES, matching «{n} درس خلص من {n}»
     * on the player's own progress line — quizzes are not in either number, and
     * are not in the gate's prerequisite set either.
     *
     * A count and not a list: a student four lectures from the end does not
     * need four titles, they need to know it is four.
     */
    lockedExamBody: 'بيفتح لما كل محاضرات الكورس تخلص — باقي {remaining} من {total}.',
    /** When the counts are not to hand — the dialog still has to say something. */
    lockedExamBodyPlain: 'بيفتح لما كل محاضرات الكورس تخلص.',
    /**
     * The heading over the list of what is actually left.
     *
     * The count above it answers «كام»; this answers «مين». Both, because a
     * student four lectures from the end reads the number and then has to find
     * the four — «متسيبش حاجة مشفتهاش».
     */
    lockedExamLeftTitle: 'المحاضرات اللي لسه فاضلة:',
    /** Past eight names the dialog stops listing and says how many more. */
    lockedExamLeftMore: 'و{n} محاضرة كمان في الفهرس تحت.',
    /**
     * ⚠️ The FOOTER's dismiss only. The dialog's X must not carry this string —
     * see `exam-locked-dialog.tsx`. Two controls with one accessible name in
     * one dialog is ambiguous to anything navigating by name, and this dialog
     * shipped with exactly that: an X reading «تمام» and a button reading
     * «تمام». `exam-gate-dialog.tsx` states the rule; this one broke it.
     */
    lockedClose: 'تمام',

    // ── the locked-MONTH dialog ──────────────────────────────────────────
    /**
     * The second lock in the product, and the first one money opens.
     *
     * It is its own dialog rather than a third body on `lockedExamTitle`'s,
     * because that dialog's whole design rests on having nothing to offer —
     * one control, dismiss, no navigation (see its note). This one has exactly
     * the opposite shape: there IS something the student can press, it is the
     * month's own subscribe link, and it is the reason the padlock is worth
     * drawing at all instead of hiding the row.
     *
     * ⚠️ The verb is a masdar throughout. «اشترك» is an imperative and has to
     * pick a gender; the platform never asks whether the student is a boy or a
     * girl, so the copy must not guess — the same rule `lessonNew` is written
     * to, and the list in `outreach/compose.spec.ts` is the enforcement.
     */
    lockedMonthTitle: 'المحاضرة دي تابعة لشهر تاني',
    /**
     * `{month}` — the month's own title as the instructor named it («شهر ٣ —
     * نوفمبر»), never a number we render ourselves. The COUNT is on the chip
     * under it now — «هي و{count} محاضرة معاها» added this lecture to a count
     * that already held it, so a month of two read as three.
     */
    lockedMonthBody: 'المحاضرة دي في «{month}». الاشتراك في الشهر ده بيفتح كل محاضراته — اللي نزل واللي لسه هينزل.',
    /** When the lecture sits in more than one month, or in none we can name —
     *  the dialog still has to say something true. */
    lockedMonthBodyPlain: 'المحاضرة دي في شهر مش داخل في اشتراكك الحالي.',
    lockedMonthCta: 'الاشتراك في الشهر ده',
    /** The dismiss, same slot and same reasoning as `lockedClose`. */
    lockedMonthClose: 'مش دلوقتي',
    /** The same dialog on a course with no months: what is open here is a set
     *  of lectures opened by code, and the two ways to the rest are another
     *  code or the course itself. */
    lockedContentTitle: 'المحاضرة دي لسه مقفولة',
    lockedContentBody: 'المفتوح على الحساب في الكورس ده محاضرات محددة بس. المحاضرة دي ممكن فتحها بكود، أو بالاشتراك في الكورس كله.',
    lockedContentCta: 'الاشتراك في الكورس',
  },
  /** `/settings/section` — changing the year after onboarding. */
  section: {
    eyebrow: 'الإعدادات',
    /**
     * The route is still `/settings/section` and every link into it still
     * says «عدّل» — what changed is the SCOPE. It used to ask one question,
     * the year, and a student who wanted to fix a mistyped school name or say
     * they moved from عام to لغات had nowhere at all to do it: the wizard is
     * unreachable once onboarding is done (`proxy.ts` bounces it to the
     * dashboard) and the profile page printed those fields read-only. So the
     * title names the page by what it now holds.
     */
    title: 'بياناتك',
    subtitle: 'عدّل أي حاجة فيهم وقت ما تحب — الكورسات اللي تظهرلك بتمشي مع صفّك ومدرستك.',

    /** The three groups the fields are split into on screen. */
    groupPersonal: 'بياناتك الشخصية',
    groupSchool: 'مدرستك',
    groupSection: 'صفّك الدراسي',

    /**
     * The phone is shown and NOT editable, and this says why in the one place
     * a student would otherwise assume it was an oversight.
     *
     * It is the login identity: `/sign-in/phone-number` matches against
     * `users.phone_number`, and it is UNIQUE. Letting it be rewritten here
     * with no verification of the NEW number would mean a typo locks a student
     * out of their own account, with no way back in to correct it — and would
     * hand anyone with a borrowed session a way to move an account onto a
     * number they control. Changing it is a support action until there is an
     * OTP flow to prove the new number.
     */
    phoneLocked: 'ده رقمك اللي بتدخل بيه، ومش بيتغيّر من هنا. لو محتاج تغيّره كلّمنا على واتساب.',

    saved: 'اتحفظت بياناتك.',
    save: 'حفظ',
    saving: 'جارٍ الحفظ…',
    saveFailed: 'مقدرناش نحفظ التغيير. نحاول تاني.',
    /**
     * The reassurance a student needs before touching this. Changing section
     * writes four columns and nothing else — see `updateSection` in the API.
     */
    keepsProgress:
      'تقدمك محفوظ. ولو الرجوع للصف القديم حصل، هتلاقي كل اللي خلص ودرجاتك زي ما هي.',
    back: 'رجوع للكورسات',

    /**
     * When `/api/taxonomy` cannot be read, so the year select would have no
     * options. Same situation as `onboarding.unavailable*`, deliberately worded
     * differently: this student already HAS a section and is only changing it,
     * so the reassurance they need is that the setting they already have is
     * untouched — not that their account survived. Rendering the form with an
     * empty select would let them press «حفظ» on nothing, and the API would
     * answer with a validation error that blames them for it.
     *
     * The retry label is `copy.common.retry`.
     */
    unavailableTitle: 'مش قادرين نجيب قايمة الصفوف دلوقتي',
    unavailableBody:
      'مشكلة مؤقتة عندنا. صفّك الحالي وكل تقدمك زي ما هما ومحصلّهمش حاجة — نجرّب تاني بعد شوية.',
  },
  /**
   * `/playground` — the signed-in student's scratchpad.
   *
   * Deliberately separate from `copy.landing.play*`, which words the SAME
   * evaluator as a marketing demo ("اكتب هنا. شغّل. شوف."). This one talks to
   * someone who is already studying and wants to try something out.
   */
  playground: {
    eyebrow: '06 / التجربة',
    title: 'تجربة الكود',
    subtitle: 'كود بيتكتب ويشتغل على طول. مافيش حاجة بتتحفظ ولا بتتصحّح — المكان ده للتجريب.',
    editorLabel: 'محرّر الكود',
    run: 'تشغيل',
    running: 'بيشتغل…',
    reset: 'رجوع المثال',
    copy: 'نسخ',
    copied: 'اتنسخ',
    output: 'النتيجة',
    outputEmpty: 'دوسة على «تشغيل» والنتيجة بتطلع هنا.',
    /** `{n}` is a line count. */
    lines: '{n} سطر',
    examplesLabel: 'أمثلة جاهزة',
    /** The language the runner actually executes. Shown, never chosen — see
     *  the page's own note on why there is no picker yet. */
    tipsTitle: 'حاجات تجرّبها',

    // ── اللغة ────────────────────────────────────────────────────────────
    languageLabel: 'اللغة',
    js: 'JavaScript',
    python: 'Python',
    /**
     * The interpreter is 13.5 MB. On Egyptian mobile data that is a real cost,
     * so it is never pulled without the student pressing something — this is
     * that button, and it says the size out loud rather than hiding it.
     */
    pythonLoad: 'تحميل البايثون (١٣ ميجا)',
    pythonLoading: 'بيحمّل البايثون… أول مرة بس',
    pythonReady: 'البايثون جاهزة',
    pythonNote:
      'البايثون بتشتغل جوّه المتصفّح عندك — مافيش كود بيتبعت لأي سيرفر. أول تحميل ١٣ ميجا وبعدها بيتخزّن.',
    pythonUnavailable: 'مقدرناش نشغّل البايثون على المتصفّح ده.',
    pythonNoPackages: 'المكتبات الخارجية زي numpy مش متاحة هنا — بايثون الأساسية بس.',
    resetRuntime: 'نبدأ من نضيف',
    timeout: 'الكود أخد وقت طويل واتوقف. غالبًا فيه حلقة مالهاش نهاية.',

    // ── الهيرو ────────────────────────────────────────────────────────────
    heroPill: 'ملعب البرمجة',
    /** `{n}` is the number of ready-made examples across every language. */
    heroExamples: '{n} مثال جاهز',
    heroLocal: 'بيشتغل جوّه المتصفّح',

    // ── HTML + CSS ────────────────────────────────────────────────────────
    web: 'HTML + CSS',
    /** The two file tabs of the HTML language. Shown as file names. */
    filesLabel: 'الملفات',
    preview: 'المعاينة',
    previewFrameTitle: 'معاينة الصفحة',
    previewEmpty: 'دوسة على «تشغيل» والصفحة بتتبني هنا.',
    /** A noun on purpose — every button name containing «تشغيل» would also
     *  match the e2e suite's `getByRole('button', { name: c.run })`. */
    previewRefresh: 'تحديث المعاينة',
    previewLive: 'تحديث تلقائي',
    previewScriptNote: 'الصفحة فيها JavaScript — التحديث بيحصل مع «تشغيل» بس.',
    previewHung: 'الصفحة علّقت ومردّتش، فاتقفلت. غالبًا فيه حلقة مالهاش نهاية.',
    /** `{href}` is the link the student's page tried to open. */
    previewLinkBlocked: 'الروابط مش بتفتح جوّه المعاينة: {href}',
    /** `{href}` is what the page tried to load from outside (a CDN, an image URL). */
    previewRequestBlocked: 'المعاينة مابتحمّلش حاجة من برّه — اتمنع: {href}',
    previewSandboxNote:
      'الصفحة بتشتغل في صندوق مقفول: مابتوصلش للإنترنت ولا لحسابك، فأي صورة لازم تبقى SVG أو ألوان CSS أو إيموجي.',
    console: 'الكونسول',

    // ── حالة التشغيل ───────────────────────────────────────────────────────
    statusIdle: 'في الانتظار',
    /** `{ms}` is how long the run took, in milliseconds. */
    statusDone: 'خلص في {ms} مللي ثانية',
    statusError: 'فيه غلطة',
    statusRendered: 'الصفحة اتبنت',
    shortcut: 'اختصار: Ctrl + Enter',

    // ── مكتبة الأمثلة ─────────────────────────────────────────────────────
    galleryEyebrow: 'أمثلة جاهزة للتشغيل',
    galleryTitle: 'مكتبة الأمثلة',
    galleryLead:
      'كل مثال بيشتغل زي ما هو. دوسة على «تجربة» والكود بيتحط في المحرّر ويشتغل على طول — وبعدها يتعدّل براحتك.',
    galleryFilterLabel: 'نوع الأمثلة',
    /** `{lang}` is a language name — the chips' accessible names, kept apart
     *  from the editor's own language buttons. */
    galleryFilterAria: 'أمثلة {lang}',
    /** A noun, not «جرّب»: the imperative has a gender, the platform never
     *  asks which one the student is. */
    tryExample: 'تجربة',
    /** `{title}` is the example's title. */
    tryExampleAria: 'تجربة مثال: {title}',
    /** On the card of the example currently loaded in the editor. */
    inEditor: 'في المحرّر',
  },
  /**
   * مدارس عام / مدارس لغات.
   *
   * Top-level rather than under `admin`, because the same four words label the
   * checkbox the teacher ticks AND the badge a stranger reads on the landing
   * page. One definition means the two can never drift into saying different
   * things about the same course.
   */
  /**
   * The course card's emphasis badge, in the student's words.
   *
   * «مهم» rather than «إجباري» for `required`: nothing on this platform forces
   * a course open, and a badge promising an obligation the product does not
   * enforce is the card lying. It says which one matters, which is the true
   * claim and the useful one.
   */
  emphasis: {
    required: 'مهم',
    recommended: 'موصى به',
    optional: 'اختياري',
  },
  stream: {
    label: 'المدارس',
    hint: 'عربي أو لغات أو الاتنين',
    /**
     * «عربي», not «عام».
     *
     * The database column is `forGeneral` and the wire value is `general`, and
     * both stay — this is the LABEL. «عام» is what the ministry calls the
     * Arabic-medium school, and it is also the word this platform uses for "no
     * particular track" (`copy.library.trackGeneral`), so a course card
     * carrying «عام» beside «لغات» was answering two different questions with
     * one word. The pair a student actually recognises is «عربي / لغات».
     */
    general: 'عربي',
    languages: 'لغات',
    /** The badge when a course or lesson serves both — not a third stream. */
    both: 'عربي ولغات',
    required: 'لازم يتحدد عربي أو لغات أو الاتنين',
    /** The `?stream=` filter's neutral option. */
    filterAll: 'الكل',
    filterLabel: 'اعرض لـ',
    /**
     * Shown next to a lesson whose streams do not overlap its course's. Not an
     * error and nothing is blocked — the lesson is simply labelled for an
     * audience the course says it does not serve, and only the teacher can say
     * which of the two is the mistake.
     */
    lessonOutsideCourse: 'المحاضرة دي متعلّمة لمدارس الكورس نفسه مش بيخدمها',
  },
  course: {
    /**
     * The free written explanations, surfaced on the course page they were
     * written for.
     *
     * ⚠️ The lead says «من غير حساب ومن غير اشتراك» on purpose. This section's
     * whole job is to give a visitor who is not ready to pay something real,
     * and a reader who cannot tell the articles are free will assume they are
     * behind the same door as the videos and not click.
     */
    articlesEyebrow: 'مفتوح للكل',
    articlesTitle: 'الشرح المكتوب للمنهج ده',
    articlesLead:
      'كل درس في المنهج مشروح كتابة على الموقع — تقراه دلوقتي من غير حساب ومن غير اشتراك، وتحكم بنفسك على الشرح قبل ما تقرر.',
    back: 'رجوع',
    lessons: 'الدروس',
    freeBanner: 'الكورس ده مفتوح مجانًا',
    /** `{price}` is EGP, already formatted. Stacked with `priceQuarterly`
     *  as its own row when the course sells both plans. */
    priceMonthly: '{price} ج / الشهر',
    /** The course card's two-term strip, in place of the price badge once
     *  the course sells two terms — see `CatalogCourseSchema.termCount`. */
    termsStrip: {
      label: 'الكورس على ترمين',
      hint: 'ترم لوحده أو الاتنين',
      one: 'الترم الأول',
      two: 'الترم التاني',
      /** The two reviews every split course of his sells — under the terms,
       *  dashed, so they read as part of the year and not as a third term. */
      review: 'مراجعة الترم الأول',
      finals: 'مراجعات نهائية للسنة',
      cta: 'الاشتراك في الكورس',
    },
    /** The same row when the course sells by curriculum month and every month
     *  is closed — the price is real, there is just nothing to buy yet. Said,
     *  not hidden: a paid course with no price line reads as a free one. */
    priceMonthlyClosed: '{price} ج / الشهر — مفيش شهر مفتوح للاشتراك دلوقتي',
    priceQuarterly: '{price} ج / ٣ شهور',
    /** A full-year subscription — same row shape as the two above. */
    priceYearly: '{price} ج / السنة',
    /** `{term}` — the term's own title, `{price}` — EGP, already formatted.
     *  One row per open, priced term — see `CatalogCourseTerm`'s own doc. */
    priceTerm: '{price} ج / {term}',
    /** «اختيار الترم» — the course page's price block on a course that sells
     *  named months under its terms: one card per term, each opening the
     *  subscribe page on that term's whole-term or month step. */
    termPicker: {
      title: 'اختيار الترم',
      hint: 'ترم لوحده، بالشهر، أو السنة كلها',
      full: 'الترم كامل',
      monthly: 'بالشهر',
      year: 'السنة كاملة',
      yearHint: 'الترمين — كل الشهور',
      save: 'توفير {amount} جنيه',
      price: '{price} ج',
      /** On a month promoted by its picture («مراجعة الترم الأول»). */
      monthAlone: 'الاشتراك فيه لوحده',
    },
    /** «عرض» on the course page — the tag beside a price sold below its
     *  regular one, which is drawn struck through next to it. */
    saleTag: 'عرض',
    /** `{date}` — under the prices, when the offer ends. */
    saleUntil: 'العرض لحد {date}',
    lessonsLabel: 'الدروس:',
    /**
     * Replaces the play-frame's "تشغيل الكورس" for a PRICED course, on the
     * public (anonymous, cached) course page. That control used to stay a
     * live `CourseEntry` even when priced — pressing it enrolled through the
     * SAME endpoint `CourseStartButton` gates, got the same 403, and fell
     * through to `startError` («مقدرناش نفتح الكورس دلوقتي») because
     * `CourseEntry` only special-cases a 401. A visitor pressing what looked
     * like a play button got a generic retry-me error instead of the actual
     * answer: this course needs a subscription. Rather than teach a second
     * control the same 403-branch `CourseStartButton` already owns, the
     * frame stops being interactive for a priced course — one obvious place
     * to subscribe beats two controls that do the same thing differently.
     */
    subscribeToWatch: 'اشترك في الكورس عشان تفتح المحاضرات',
    /**
     * Replaces the whole "الدروس" outline section for a priced, not-yet-
     * subscribed visitor. Same reasoning as `subscribeToWatch` above — every
     * row in that list is a `CourseEntry` too, so a priced course showing it
     * was a list of buttons that all led to the same `startError`. Listing
     * lesson TITLES pre-subscription also gave away that this course
     * currently has exactly one, the placeholder "coming soon" lecture,
     * which undercuts the pitch a curriculum listing is supposed to make.
     */
    lessonsLockedNote: 'محتوى الدروس بيظهر بعد ما تشترك.',
    watch: 'مشاهدة',
    takeQuiz: 'دخول الاختبار',
    breadcrumbHome: 'الرئيسية',
    breadcrumbCatalog: 'الكورسات',
    content: 'محتوى الكورس',
    about: 'عن الكورس',
    instructor: 'المُحاضر',
    start: 'نبدأ الكورس',
    continue: 'نكمّل الكورس',
    enrolled: 'إنت في الكورس ده',
    notFound: 'الكورس ده مش موجود',
    /**
     * The locked panel that replaced the free-preview player on the public
     * course page. Deliberately does NOT say "سجّل دخول" — the page is cached
     * for every visitor alike and cannot know whether this one is signed in
     * (design §5), so the copy states the rule rather than addressing a state
     * it cannot read.
     *
     * ⚠️ NOTHING RENDERS THIS ANY MORE, and that is deliberate. It asserted a
     * locked state to a student who was already signed in and already enrolled
     * — the complaint that started this work — and `startNote` below is what
     * that panel says instead.
     *
     * It is kept, unrendered, for exactly one consumer:
     * `apps/web/e2e/student-course-entry.e2e.ts` asserts `toHaveCount(0)` on
     * it. That is the regression guard — the test proves the lock message is
     * ABSENT from the page a student lands on — and it cannot be written
     * without the string. Delete this key and that assertion goes with it.
     */
    lockedNote: 'الدروس بتفتح مع الدخول بالحساب',
    /**
     * The note under the play frame on the public course page.
     *
     * Same cache constraint as `lockedNote` — one HTML document for every
     * visitor, so it still cannot address a session it cannot read. The
     * difference is what it does with that: `lockedNote` announced a lock,
     * this describes what the button will do in EITHER case. It is true for a
     * signed-in student and true for a stranger, which is the only kind of
     * sentence a cached page is allowed to say about state.
     */
    startNote: 'دوسة على «تشغيل» — لو الحساب داخل، الفيديو بيشتغل على طول، ولو لسه هنسجّلك الأول.',
    /**
     * The play control laid over the course cover.
     *
     * Its accessible name is this string with the course title appended, built
     * at the call site — never a separate `playAria` template. There was one,
     * reading «شغّل «{course}»», and because it did not CONTAIN the visible
     * label it failed WCAG 2.5.3: a speech-input user saying «شغّل الكورس»
     * could not press the page's main control. One string, extended, cannot
     * drift from itself.
     */
    playCta: 'تشغيل الكورس',
    startPending: 'ثانية واحدة…',
    /** Every failure of the enroll click except 401, which navigates instead. */
    startError: 'مقدرناش نفتح الكورس دلوقتي. نحاول تاني.',
    /**
     * A course the instructor has closed. Deliberately NOT «حاول تاني» — the
     * student can retry all day and the door stays shut; what they need is to
     * know it is shut on purpose and who opens it.
     *
     * ⚠️ NOTHING RENDERS THIS ANY MORE, and, like `lockedNote` above, that is
     * the point rather than an oversight.
     *
     * `course-start-button.tsx` used to show it on a 403 whenever its own props
     * said the course was free. Those props come from a page cached for hours,
     * so the sentence was routinely shown for a course that had a price and an
     * InstaPay number and was waiting to be paid — the single most expensive
     * wrong sentence the platform could say. Every 403 opens the subscribe
     * panel now, and the panel decides on a LIVE read; the genuinely-unpriced
     * closed course says `subscribe.noPlans` instead, which describes the state
     * without promising that messaging someone will change it.
     *
     * Kept, unrendered, for the same reason `lockedNote` is: it is the string
     * a regression guard has to name in order to assert that the page does not
     * say it. Delete it and that assertion goes with it.
     */
    lockedError: 'الكورس ده مقفول دلوقتي. رسالة للمهندس أيمن وهيفتحه.',
    /** A published course whose lessons are not published yet. */
    noLessons: 'لسه مفيش دروس منشورة في الكورس ده',
    /**
     * The public course page's persistent «coming soon» panel — shown while
     * `catalog.isComingSoon(course.lessonCount)` is true, i.e. the course has
     * zero real lectures published yet. Purely informational: the subscribe/
     * enroll button right below it stays exactly as live as it always was.
     *
     * Deliberately distinct from `noLessons` above, which is an ERROR line
     * that only appears after a click fails. This is a standing state on the
     * page itself, so it needs a heading and a full sentence rather than one
     * that reads as a rejected action.
     */
    comingSoonTitle: 'لسه هننزل قريبًا',
    /**
     * The stock sentence under `comingSoonTitle` when the admin has not
     * written a `comingSoonNote` for this course — `Course.comingSoonNote`'s
     * own note in schema.prisma is the full reasoning for why `null` falls
     * back to copy instead of a database default.
     */
    comingSoonDefaultNote:
      'إحنا لسه بنجهّز محاضرات الكورس ده. اشترك دلوقتي عشان تحجز مكانك، وهتلاقي كل حاجة هنا أول ما تتنزل.',
    /** The compact chip label — the enrolled-course card's quiet state and
     *  any other spot too small for the full sentence above. */
    comingSoonBadge: 'قريبًا',
    lessonKind: {
      video: 'فيديو',
      quiz: 'اختبار',
      attachment: 'مرفق',
      text: 'قراءة',
    },
  },
  /**
   * The Vodafone Cash subscribe flow — the panel `CourseStartButton` opens
   * instead of the generic `course.lockedError` when the course it just
   * learned is closed also turns out to be a PRICED one.
   */
  subscribe: {
    /**
     * «هتدفع إزاي؟» — the payment-rail question, and the copy for the two
     * answers.
     *
     * ⚠️ The question is the shortest sentence on the screen on purpose. This
     * step sits between a student and paying; anything that reads like a form
     * loses people who were ready. Two words, two logos, one button.
     *
     * ⚠️ `railUnavailable` is on the CARD, never a footnote. A greyed-out
     * option with no reason beside it reads as a broken screen, and a student
     * who thinks the site is broken does not send money.
     */
    railQuestion: 'التحويل هيبقى بإيه؟',
    railInstapay: 'إنستاباي',
    railVodafoneCash: 'فودافون كاش',
    railUnavailable: 'مش متاح دلوقتي',
    /** Back to the question, from the screen that shows the number. */
    railChange: 'تغيير طريقة التحويل',
    cta: 'الاشتراك دلوقتي',
    title: 'اشتراك الكورس',
    choosePlan: 'الباقات المتاحة',
    /**
     * The plan-picker's CARDS — one short duration word/name per card, the
     * price rendered separately underneath via `priceLine`. Kept apart from
     * a single combined string (the old `planMonthly`-shaped template) so
     * the card layout can put the two on different lines with different
     * type, the way a real pricing card does.
     */
    planMonthlyLabel: 'شهر',
    /**
     * ⚠️ HISTORY ONLY. «٣ شهور» is off the shelf — `quarterlyPriceCents` is
     * NULL on every course and `SellablePaymentPlanSchema` refuses the plan —
     * but hundreds of past submissions and live grants still carry it, and the
     * admin payments list, the finance filters and a student's own
     * «اشتراكاتي» card all have to name it. Deleting this string would 500
     * those screens on perfectly valid history.
     *
     * It is NOT a card any more. Nothing in the subscribe panel reads it.
     */
    planQuarterlyLabel: '٣ شهور',
    /** A full-year subscription — the third card, date-based expiry, not the
     *  open-ended treatment `term` and the monthly months get. */
    planYearlyLabel: 'سنة كاملة',
    /**
     * The plan-picker's own term card. When the course sells exactly ONE
     * term this card IS the checkout — see `choosePlan` in
     * `subscribe-panel.tsx`. When it sells more than one, this card leads to
     * `chooseTermTitle`'s own screen, where each term gets its own card
     * (title + `priceLine`).
     */
    planTermLabel: 'ترم',
    /** `{price}` — the CHEAPEST open term's price, shown on the term card
     *  when the course sells more than one (no single number to show yet). */
    planTermFromPrice: 'من {price} جنيه',
    /**
     * «عرض» — the tag on a plan card sold below its price, over the regular
     * price struck through. The instructor wanted it SEEN: «يظهر للناس بدل ما
     * هو بـ١٥٠ يبقى ٩٩». Neutral wording, never addressing the student in the
     * masculine (CLAUDE.md §7).
     */
    saleTag: 'عرض',
    /** Under the price on that card — `{amount}` is what came off. */
    saleSave: 'خصم {amount} جنيه',
    /** `{date}` — when the offer ends, so «لحد إمتى؟» has an answer. */
    saleUntil: 'العرض لحد {date}',
    /** The discount row in the payment summary. */
    saleSummary: 'خصم العرض',
    chooseTermTitle: 'الترمات المتاحة',

    // ── «كارت الترم» — a course whose months sit under its terms ─────────
    /**
     * The plan step draws one card per term still to buy: the whole term and
     * its months as rows, so the student sees both prices and what the term
     * saves on one card (the instructor's ask). See `TermCard` in
     * `subscribe-panel.tsx`. Masdar and nouns only — no imperative, no
     * gendered address (CLAUDE.md §7).
     */
    chooseTermCardsTitle: 'اختيار الترم',
    termCardFull: 'الترم كامل',
    termCardFullHint: 'كل شهور الترم مرة واحدة',
    termCardMonthly: 'بالشهر',
    termCardMonthlyHint: 'شهر واحد أو أكتر',
    /** Under the price of a one-off purchase (the whole term, the year). */
    termCardOnce: 'مرة واحدة',
    /** Under the price of the month row. */
    termCardPerMonth: 'للشهر',
    /** The ribbon on the whole-term row — `{amount}` is the term's months
     *  summed minus the term's price. Not drawn when that is zero or less. */
    termCardSave: 'توفير {amount} جنيه',
    /** The year card's one row — both terms in one transfer. */
    yearCardBoth: 'الترمين',
    yearCardHint: 'كل الشهور',
    /** The currency word beside a big price figure. */
    currency: 'جنيه',
    /** The month picker opened from a term card — `{term}` is its name. */
    chooseTermMonthsTitle: '{term} — الشهر الكام؟',

    // ── «شهر» when the course sells by curriculum month ──────────────────
    /**
     * The screen «شهر» leads to on a course whose instructor has configured
     * months. On a course that has NOT, the «شهر» card is still the old
     * one-price subscription and goes straight to payment — one array
     * (`CatalogCourseDetail.months`) decides which, and there is no second
     * flag to disagree with it.
     */
    chooseMonthsTitle: 'الشهور المتاحة',
    /**
     * Says the thing that is actually new, because a student who subscribed
     * last year will otherwise assume «شهر» still means thirty days: the month
     * is a slice of the CURRICULUM, and it does not run out.
     *
     * Masdar, no imperative — see `lockedMonthTitle`'s note.
     */
    chooseMonthsHint: 'كل شهر بيفتح محاضراته هو، ومابيخلصش بعد مدة. ينفع اختيار أكتر من شهر في تحويل واحد.',
    chooseMonthTerm: 'الشهور دي من أنهي ترم؟',
    /** Under the term question: switching terms keeps what was picked, so a
     *  student can buy months of both terms in one transfer. */
    chooseMonthTermMix: 'ينفع تختار شهور من الترمين مع بعض في نفس التحويل.',
    /** `{count}` — published lectures in this month, 0 and 11 upward. The
     *  other counts use the three forms below, through `arabicCount`
     *  (`@ayman/contracts/arabic-count`) — «3 محاضرة» is not how it is said. */
    monthCardLessons: '{count} محاضرة',
    monthCardLessonsOne: 'محاضرة واحدة',
    monthCardLessonsTwo: 'محاضرتين',
    /** `{count}` — 3 to 10. */
    monthCardLessonsFew: '{count} محاضرات',
    /**
     * A month the instructor opened for sale before writing into it. Shown
     * rather than hidden: pre-selling a month is his decision to make, and a
     * card that silently disappears is not a decision anybody can see.
     *
     * «بيتجهّز» and not «لسه مانزلتش محاضرات». Both are true; only one of them
     * is an answer. The student reading this card is deciding whether to pay
     * for a month that is empty TODAY, and «nothing uploaded yet» tells him
     * what is missing without telling him it is coming — which is the sentence
     * that makes a paid card look like a mistake.
     */
    monthCardEmpty: 'محاضراته بتتجهّز',
    /** The month is already covered by something the student holds — a live
     *  month grant, or a term/yearly subscription. The card is disabled. */
    /** A month this student already holds — passive, so it reads the same
     *  to a boy and a girl («معاه» did not). */
    monthCardOwned: 'اتشترى قبل كده',
    /**
     * A term, «٣ شهور», a year or an admin grant opens EVERY month. The picker
     * used to answer that by padlocking every card «اتشترى قبل كده», which a
     * term student read as «شهر ٢ مقفول عليّا». Said once, instead.
     */
    coversAllNote: 'اشتراكك الحالي فاتح كل شهور الكورس — مفيش شهر محتاج اشتراك.',
    /** `{price}` — EGP, already formatted. The running total under the
     *  picker, which is the only place a multi-month choice shows its cost. */
    monthsTotal: 'الإجمالي: {price} جنيه',
    monthsContinue: 'التالي — الدفع',
    monthsRequired: 'لازم اختيار شهر واحد على الأقل',
    /** `{price}` is EGP, already formatted — shared by every plan card
     *  (monthly/quarterly/yearly and a single-term course) and every row of
     *  the term picker. One template so a price never reads differently
     *  from one card to the next. */
    priceLine: '{price} جنيه',
    /** `{number}` is the Vodafone Cash number in local format (٠١٠…). */
    /**
     * ⚠️ `{rail}` — «إنستاباي» or «فودافون كاش» — is interpolated, not written
     * in. The line used to say «رقم إنستاباي» whatever the student had chosen,
     * and a sentence naming one rail over a number belonging to another is the
     * single most expensive mistake this screen can make: the money leaves and
     * nothing reconciles it.
     */
    instructions: 'التحويل على رقم {rail} {number}، وبعده رقم الموبايل اللي اتحوّل منه وصورة سكرين شوت من التحويل.',
    copyNumber: 'نسخ الرقم',
    copied: 'اتنسخ',
    /** Replaces the old «المبلغ اللي حوّلته» field — the plan already fixes
     *  the amount, and the screenshot already shows it; the number the
     *  transfer was sent FROM is the one fact the platform has no other way
     *  to learn, and it is what an admin reconciles against the real
     *  Vodafone Cash log. See the model note on
     *  `PaymentSubmission.senderPhone`. */
    senderPhoneLabel: 'رقم الموبايل اللي اتحوّل منه',
    screenshotLabel: 'صورة إثبات التحويل',
    screenshotPlaceholder: 'رفع صورة السكرين شوت',
    screenshotChange: 'تغيير الصورة',
    /**
     * ⚠️ `{rail}` — same reason as `instructions` above, and this one was
     * MISSED when that fix went in.
     *
     * Caught by opening the real checkout on production: the student picks
     * «فودافون كاش», sees the Vodafone number and the Vodafone mark, and then
     * this line under the uploader tells them to screenshot InstaPay. A
     * sentence naming the wrong app is how a correct transfer arrives with
     * proof nobody can match to it.
     */
    screenshotHint: 'سكرين شوت واضح من تطبيق {rail} بيوضّح المبلغ والتاريخ.',
    back: 'رجوع',
    submit: 'إرسال الطلب',
    submitting: 'بنبعت الطلب…',
    uploading: 'بنرفع الصورة…',
    /** After a successful submission — replaces the whole panel. No promised
     *  turnaround time on purpose: the review is manual and a stated window
     *  becomes a complaint the moment it slips. */
    success: 'هنراجع التحويل ونفعّل الاشتراك، وهيوصلك إشعار أول ما يتم.',
    /** A second attempt while an earlier one for the same course is still `pending`. */
    alreadyPending: 'فيه طلب اشتراك لنفس الكورس في المراجعة بالفعل — الرد عليه جاي الأول.',
    genericError: 'حصل خطأ، نحاول تاني.',
    /* ── الإيصال ده اتبعت قبل كده ───────────────────────────────────────────
       يوم ١٧/٠٩ طلع خمس طلبة كل واحد عنده طلبين مدفوعين لنفس الكتاب، وأربعة
       منهم رافعين نفس ملف الصورة بالظبط على الاتنين. مش ناس دفعت مرتين —
       الفورم بيبدأ من الأول لو فتحوا من موبايل تاني، وماكانش فيه حاجة بتقولهم.
       ⚠️ الصيغة مش بتتهم حد. «اتبعت قبل كده» بتوصف الإيصال، و«لو كنت عايز
       نسخة تانية» بتفتح الباب اللي البيع الحقيقي بيعدّي منه بدل ما تقفله. */
    uploadError: 'مقدرناش نرفع الصورة. صورة تانية أو اتصال أقوى بالنت غالبًا بيحلّوها.',
    /** Shown INSTEAD of `uploadError` when the upload client knows WHY it
     *  failed — the generic sentence left a student who could have fixed it
     *  (sent a smaller shot, waited for the connection) with nothing to act on.
     *  Keyed on `UploadFailure` from `lib/upload-client.ts`. Wording is neutral
     *  on purpose: `checkout-voice.spec.ts` scans this whole object. */
    uploadErrorReasons: {
      tooLarge: 'الصورة كبيرة شوية. صورة أصغر أو سكرين شوت للتحويل بيزبط غالبًا.',
      badType: 'صيغة الصورة دي مش مدعومة. سكرين شوت للتحويل من الموبايل بيزبط غالبًا.',
      unreadable: 'الصورة مش مقروءة. سكرين شوت للتحويل من الموبايل بيزبط غالبًا.',
      network: 'النت فصل في النص. لما يرجع، الإرسال تاني بيعدّي.',
      failed: 'مقدرناش نرفع الصورة. صورة تانية أو اتصال أقوى بالنت غالبًا بيحلّوها.',
    },
    senderPhoneRequired: 'رقم الموبايل اللي اتحوّل منه مطلوب',
    senderPhoneInvalid: 'الرقم ده مش رقم مصري صحيح',
    screenshotRequired: 'صورة إثبات التحويل مطلوبة',
    /**
     * No `contact.instapay` configured — a real, if rare, admin gap.
     *
     * ⚠️ It used to read «الاشتراك مش متاح دلوقتي. تواصل معانا على واتساب.» and
     * it was, by a distance, the most expensive sentence in this file: it is
     * what a student who came to PAY was shown, and it sent them to WhatsApp
     * instead of to a transfer. «هو جاي يدفع بيقولوا الكورس قفل، تواصل على
     * واتساب… وأنا مش عايزها أصلاً، لأن ده لازم يدفع».
     *
     * Most of the fix is not in this string. `subscribe-panel.tsx` no longer
     * decides "there is no number" from the cached public page — it re-reads
     * `/api/settings/public` live when the panel opens, so a number the admin
     * set an hour ago is a number the student sees now, and the commonest way
     * to arrive here is gone. This line is what is left over for the case where
     * the number genuinely has not been configured yet, and it says the two
     * things that are true: the platform is at fault, and it is worth a retry.
     * `retry` below is the button beside it.
     */
    noNumber: 'رقم التحويل لسه بيتظبط عندنا. نحاول تاني بعد لحظة، والاشتراك هيفتح.',
    /**
     * A closed course with nothing to sell: no monthly/quarterly/yearly price
     * and no open, priced term — read LIVE, not off the cached page.
     *
     * This replaced `course.lockedError` as the answer to a 403 on enroll. That
     * one — «الكورس ده مقفول دلوقتي. رسالة للمهندس أيمن وهيفتحه.» — was reached
     * whenever the CACHED page said the course was free, which on a course
     * priced in the last hour was simply wrong: the student had a plan to buy
     * and was told to go and ask a human. `course-start-button.tsx` now opens
     * this panel on every 403 and lets the live read decide, so this sentence
     * is only ever shown when the live read really did come back with nothing
     * on sale.
     *
     * Deliberately NOT «حاول تاني» about the door: retrying does not open a
     * course the instructor has not priced. It is about the SALE not being set
     * up yet, which is the honest description of that state and the one that
     * does not send anyone to WhatsApp for a course they cannot buy either way.
     */
    noPlans: 'الاشتراك في الكورس ده لسه مش مفتوح. نحاول تاني بعد شوية.',
    /** The button beside `noNumber`/`noPlans` — re-reads the live price and
     *  number rather than reloading the page, so a student who arrived a
     *  minute before the admin finished does not lose their place. */
    retry: 'نحاول تاني',
    /** «الدفع من المحفظة» — the card above the rails when the wallet has money. */
    walletTitle: 'الدفع من المحفظة',
    walletBalance: 'رصيدك {balance} جنيه',
    walletCovers: 'الرصيد يكفي — الاشتراك بيتفعّل على طول، من غير تحويل ولا صورة.',
    walletShort: 'الرصيد ناقص {missing} جنيه عن سعر الاشتراك.',
    walletPay: 'الدفع من المحفظة — {price} جنيه',
    walletPaying: 'بندفع من المحفظة…',
    walletTopup: 'شحن المحفظة بالفرق',
    walletOr: 'أو الدفع بالتحويل العادي',
    walletSuccess: 'تم! الاشتراك اتفعّل من المحفظة، والرصيد الباقي {balance} جنيه.',
    walletSuccessOpen: 'فتح الكورس',
    walletInsufficient: 'الرصيد مابقاش يكفي — ممكن يكون اتصرف في اشتراك تاني.',
    walletOwned: 'الاشتراك ده موجود على الحساب خلاص.',
    walletGeneric: 'الدفع من المحفظة ماتمّش — نجرّب تاني.',
    /*
     * «كود الخصم» — the field on the payment step, only where the coupons
     * feature is on. Nouns and «نـ» forms, like the rest of this object: the
     * voice tripwire (`checkout-voice.spec.ts`) walks these too.
     */
    couponToggle: 'عندك كود خصم؟',
    couponLabel: 'كود الخصم',
    couponApply: 'تطبيق',
    couponApplying: 'بنتأكد من الكود…',
    couponRemove: 'إلغاء الكود',
    /** «الكود ‹CODE› اتطبّق…» — the code sits between the two in its own
     *  isolated LTR run (a «-» inside a Latin code flips in an RTL line). */
    couponAppliedLead: 'الكود',
    couponApplied: 'اتطبّق — خصم {amount} جنيه',
    /** «كود الخصم ‹CODE› متطبّق» — above the plan step's choices once the
     *  carried code discounts any of them. Same split as `couponAppliedLead`. */
    couponBannerLead: 'كود الخصم',
    couponBannerApplied: 'متطبّق',
    couponOriginal: 'السعر قبل الخصم',
    couponDiscount: 'الخصم',
    /** One sentence per `CouponRefusal`, plus a fallback for anything else. */
    couponRefused: {
      not_found: 'الكود ده مش موجود — الحروف والأرقام محتاجة مراجعة.',
      inactive: 'الكود ده متوقف دلوقتي.',
      not_started: 'الكود ده لسه مابدأش.',
      expired: 'مدة الكود ده انتهت.',
      exhausted: 'الكود ده اتستخدم لآخر مرة متاحة.',
      per_student_limit: 'الكود ده اتستخدم على الحساب ده قبل كده.',
      campaign_used: 'العرض ده اتستخدم على الحساب ده قبل كده بكود تاني.',
      not_for_course: 'الكود ده مش على الكورس ده.',
      not_for_plan: 'الكود ده مش على نوع الاشتراك ده — بيطبّق على أنواع تانية بس.',
      exceeds_price: 'الكود ده مابينفعش على الاختيار ده.',
      unavailable: 'أكواد الخصم مش متاحة دلوقتي.',
      generic: 'الكود ماتأكدش دلوقتي — نجرّب تاني.',
    },
    /** The code stopped applying between «تطبيق» and the final press — the
     *  amount on screen is back to the full price. `{reason}` is one of
     *  `couponRefused`. */
    couponLost: '{reason} المبلغ رجع للسعر الأصلي.',
    /** Brief, while the panel checks for an existing submission on open. */
    checking: 'لحظة واحدة…',
    /** My own past claims for this course — shown above the plan picker. */
    pendingStatus: 'طلب اشتراكك في مراجعة دلوقتي، وهيوصلك إشعار أول ما يتم تفعيله.',
    rejectedStatus: 'اتراجع طلب اشتراكك الأخير',
    /** Shown above the plan picker when the newest APPROVED submission for
     *  this course has a `validUntil` already in the past — a student back
     *  here because their subscription ran out, not one starting fresh.
     *  Never shown for a lapsed `term` (its own notice, if any, is a
     *  separate concern — a term closes by admin action, not a date). */
    previouslySubscribedLapsed: 'مدة الاشتراك اللي كان على الكورس ده انتهت — والتجديد بيرجّع كل حاجة زي ما كانت.',
    /**
     * The `pendingStatus` banner's own WhatsApp button — shown beside it on
     * the public course page (`course-subscribe-state.tsx`) so a student
     * whose review is taking a while does not have to leave the page to ask.
     * Distinct from `footer.footerWhatsapp` ("التواصل معانا على واتساب"):
     * that one is a generic "contact us" link in the footer, and this one is
     * scoped to the exact thing the student is waiting on.
     */
    pendingWhatsapp: 'السؤال عن حالة الطلب على واتساب',

    /* ── The checkout's own chrome — the same frame as the book checkout ───
       Nouns and «نـ» forms only, never an imperative and never a verb or an
       adjective that only fits a boy: one string serves every student, and
       the platform never asks. `copy/checkout-voice.spec.ts` holds this whole
       object to that. */
    /** The step bar's accessible name and its three stops. */
    stepsLabel: 'خطوات الاشتراك',
    stepPlan: 'الباقة',
    stepPay: 'الدفع',
    stepConfirm: 'التأكيد',
    /** The one summary — beside the payment step on a wide screen, folded
     *  above it on a phone with `summaryDetails` as its toggle. */
    summaryTitle: 'ملخص الاشتراك',
    summaryDetails: 'التفاصيل',
    summaryPlan: 'الباقة',
    summaryMonths: 'الشهور',
    summaryAmount: 'المبلغ',
    /** The footer's figure. */
    totalLabel: 'الإجمالي',
    /** The payment step's headline figure and its copy button. */
    payAmountLabel: 'المبلغ المطلوب تحويله',
    copyAmount: 'نسخ المبلغ',
    /** Payment as three numbered stops. `{rail}` — «إنستاباي»/«فودافون كاش»;
     *  the other two stops are `senderPhoneLabel` and `screenshotLabel`. */
    payStepSend: 'التحويل على رقم {rail}',
    /** The confirmation after the screenshot is in — `success` is its body. */
    successTitle: 'طلبك وصلنا',
    /** The wallet path's confirmation — `walletSuccess` is its body. */
    walletSuccessTitle: 'الاشتراك اتفعّل',
    /** A claim already in review — `pendingStatus` is its body. */
    pendingTitle: 'الطلب في المراجعة',
    /** Closes the dialog from a finished state. */
    done: 'تمام',
  },
  /**
   * الكتاب الورقي — ordering the printed textbook of a course that has one.
   * Two steps, same shape as `subscribe` above: an address form saved
   * immediately, then the SAME Vodafone Cash payment UI. See the `BookOrder`
   * model doc in schema.prisma for the full reasoning.
   */
  /**
   * The message a student gets the moment the order is marked shipped — «هنبعتلهم رسالة على الواتس نقول إن ده اتشحن النهاردة».
   *
   * `{name}` is the name on the ORDER, not the account: guest orders have no
   * account, and the order's own `fullName` is the one the parcel is
   * addressed to either way.
   *
   * The 3-vs-4 day split is his own wording and it matters — a promise of
   * three days to someone in أسوان is a complaint on day four. `{days}` is
   * resolved per governorate before the text is rendered.
   *
   * ⚠️ It says «سلّمناه لشركة الشحن», not «اتشحن»: the parcel has left THIS
   * office and is now with a courier, and that is the whole difference the
   * student is about to phone about. «اتشحن» reads as "it is on your street"
   * and makes day two a complaint; naming the courier also explains, without
   * a second message, why the number that calls them is not ours.
   *
   * ⚠️ «المندوب هيتصل بيك» shipped here: «بيك» is «بيكي» to a girl (CLAUDE.md
   * §7). `{name}` is the FIRST name (`firstNameOf`), and the «يا {name}، » is
   * dropped when there is none — `compose.spec.ts` guards both.
   */
  bookShipNotice:
    'يا {name}، كتابك سلّمناه لشركة الشحن النهاردة 📦\n\nهيوصلك خلال {days} أيام عمل بإذن الله، والمندوب هيتصل على نفس الرقم ده قبل ما يوصل.\n\nأي حاجة، رد على الرسالة دي.',

  /**
   * «في الطباعة» — the chat message when an order goes to the printer
   * (`BookOrdersService.markPrinting`, behind `bookPrintNotice`).
   *
   * Orders sat «في المطبعة» for days after the payment was confirmed with
   * nothing said, and students asked in chat. So this says the three things
   * they were asking: the money arrived, the book is being printed, and the
   * next word comes when the courier has it. No date, no promise — a print
   * run comes back when it comes back. Not gendered (CLAUDE.md §7): ـك only
   * on nouns («كتابك»، «طلبك»), and «هتوصل رسالة» has the message as its
   * subject. `{name}` is the FIRST name and «يا {name}، » drops when there is
   * none, like `bookShipNotice`.
   */
  bookPrintNotice:
    'يا {name}، طلبك للكتاب اتأكد ✅ والكتاب دلوقتي في الطباعة 🖨️\n\nأول ما يتسلّم لشركة الشحن هتوصل رسالة هنا. وحالة الطلب ظاهرة دايمًا في «طلبات الكتب».',

  /**
   * «شركة الشحن» — what the student is told when the COURIER reports a status,
   * through the platform thread (never WhatsApp: «مش هبعت حاجة بالواتساب
   * بتاعي»). One message per status change; `{note}` is the courier's own
   * remark, already wrapped as « — …» or empty.
   *
   * ⚠️ No gendered address, same rule as every outreach line — and no name of
   * the instructor, because these are signed by nobody but the platform.
   */
  bookCourierNotice: {
    withAgent:
      'يا {name}، كتابك دلوقتي مع مندوب شركة الشحن وفي الطريق 🚚\n\nالمندوب: {agent}\nالرقم: {phone}\n\nهيتصل قبل ما يوصل، فالموبايل يفضل قريب.',
    withAgentUnnamed:
      'يا {name}، كتابك دلوقتي مع مندوب شركة الشحن وفي الطريق 🚚\n\nهيتصل قبل ما يوصل، فالموبايل يفضل قريب.',
    delivered:
      'يا {name}، شركة الشحن بلّغتنا إن الكتاب اتسلّم ✅\n\nبالتوفيق في المذاكرة. ولو فيه أي مشكلة في الكتاب، الرد على الرسالة دي بيوصلنا.',
    postponed:
      'يا {name}، شركة الشحن أجّلت توصيل الكتاب{note}.\n\nالمندوب هيتواصل تاني على نفس الرقم لتحديد ميعاد جديد.',
    returned:
      'يا {name}، شحنة الكتاب رجعت لشركة الشحن ومتسلّمتش{note}.\n\nهنتواصل على نفس الرقم عشان نرتّب التوصيل من جديد. ولو فيه رقم أو عنوان أدق، الرد على الرسالة دي بيوصلنا.',
  },

  bookOrder: {
    cta: 'اطلب الكتاب',
    /** `{cta}` — `bookOrder.cta` itself, `{price}` — EGP, already formatted.
     *  The button's own visible label, so the price is seen right where the
     *  student clicks — not only later, deep in the panel's flow. */
    /**
     * `{price}` is the BOOK's own price, not the order total.
     *
     * It briefly carried the total (price + delivery) so the button could not
     * under-quote what the form would ask for. Ayman reversed that: the book
     * costs 250 and the button should say 250, with delivery named beside it
     * rather than folded into it. The breakdown inside the dialog is where the
     * fee gets its number.
     */
    ctaWithPrice: '{cta} — {price} جنيه + مصاريف الشحن',
    /**
     * The same button when delivery is FREE.
     *
     * ⚠️ Not `ctaWithPrice` with the suffix left on. The live shop runs at a
     * zero fee — «مصاريف الشحن ملهاش دعوة… السعر ٢٥٠» — and a button reading
     * «٢٥٠ جنيه + مصاريف الشحن» there is not a rough edge, it is a false claim
     * that the price is not the whole price. Same reason `shippingFreeOnce`
     * exists beside `shippingOnce` rather than substituting into it.
     */
    ctaWithPriceFreeShipping: '{cta} — {price} جنيه شامل الشحن',
    title: 'طلب الكتاب',
    /**
     * «اطلب الكتاب» on a dashboard course card whose course has BOTH a term-1
     * and a term-2 book in «قسم الكتب»: the first step picks one or both, then
     * the same checkout runs as one order. See `CourseBookPicker`.
     *
     * Neutral throughout — no imperative, no «إنت»: «نكمّل», nouns, passives.
     * `orderedBefore` is passive on purpose: «طلبته» reads as a boy's verb.
     */
    picker: {
      title: 'كتب الكورس',
      lead: 'كتاب واحد أو الاتنين في طلب واحد — والشحن مرة واحدة.',
      groupLabel: 'الكتب المتاحة للكورس',
      termFirst: 'كتاب الترم الأول',
      termSecond: 'كتاب الترم التاني',
      orderedBefore: 'اتطلب قبل كده',
      /** `{price}` — EGP, formatted. The multi-book discount, when both are picked. */
      bothDiscount: 'الاتنين مع بعض: خصم {price} ج',
      noneHint: 'لازم كتاب واحد على الأقل',
      next: 'نكمّل الطلب',
      totalNote: 'من غير الشحن — بيتحسب على حسب المحافظة',
      totalNoteFree: 'شامل الشحن لحد البيت',
    },
    /** `{price}` — same template as `subscribe.priceLine`. ⚠️ Since «قسم الكتب»
     *  this is the order's TOTAL, delivery included, not the book's own price.
     *  The breakdown that explains it sits above, in the basket summary. */
    priceLine: '{price} جنيه',
    /** Between the titles when an order carries more than one book. Arabic
     *  punctuation, so it lives here rather than as a literal in a component. */
    itemSeparator: '، ',
    addressTitle: 'بيانات الاستلام',
    /**
     * «إنت طلبت ده قبل كده» — shown when the server finds a FINISHED order for
     * this phone with the same books in the last week.
     *
     * ⚠️ The safe answer is the FIRST and the plain one; «أيوه عايز واحد كمان»
     * is the one that costs money, so it does not look like the button to press.
     * This is the whole point of the dialog: the student who is here by accident
     * has to do nothing, and the student who means it presses once.
     *
     * ⚠️ It never appears for an unpaid order of their own — that one is reused
     * silently. Being asked «are you sure» about a form you merely refilled is
     * how a real customer gets talked out of buying.
     */
    /** Beside the address summary on the payment screen — «رجوع» read as
     *  "undo", which is why the saved address used to be invisible. */
    editAddress: 'تعديل العنوان',
    duplicateTitle: 'إنت طلبت الكتاب ده قبل كده',
    duplicateBody:
      'فيه طلب بنفس الكتب على نفس رقم الموبايل. لو ده هو نفس الطلب، مش محتاج تعمل حاجة — هيوصلك زي ما هو.',
    /* ── الطلب القديم فين دلوقتي ────────────────────────────────────────────
       «لو راح للطباعة تقوله راح للطباعة، والشحن وكده». السؤال من غير السطر ده
       بيسيب الطالب يخمّن هل الأول لسه جاي ولا لأ — واللي ما بيعرفش بيطلب تاني،
       وده بالظبط اللي السؤال موجود يمنعه.
       ⚠️ نفس ألفاظ كرت الطلب في «كتبي» بالحرف («بنجهّزه»، «بنطبعه»، «في
       الطريق») — الطالب هيقرا الاتنين في نفس اليوم، وكلمتين مختلفتين لنفس
       الحالة بيقروا كطلبين مختلفين. */
    duplicateWhereTitle: 'طلبك القديم:',
    duplicateWherePaid: 'استلمنا فلوسه وبنجهّزه للشحن.',
    duplicateWherePrinting: 'نسختك دخلت المطبعة، وأول ما تخرج هتتشحن.',
    duplicateWhereShipped: 'خرج وفي الطريق ليك دلوقتي.',
    duplicateWhereDelivered: 'وصلك خلاص.',
    /** الحالات اللي مش محطة في السكة — بيقول قدّ إيه بقى له من غير ما يوعد. */
    duplicateWhereOther: 'مسجّل عندنا.',
    /** «ك-A3F92C» — نفس الرقم اللي على كرت الشحن وفي أي مكالمة عن الطلب. */
    duplicateRef: 'رقم الطلب: {ref}',
    duplicateCancel: 'تمام، سيبه زي ما هو',
    /** ⚠️ «وأدفع تاني» جوه الزرار نفسه مش تحته. ده الزرار اللي بيكلّف فلوس،
     *   واللي بيضغطه لازم يكون شايف كلمة «أدفع» وهو بيضغط. */
    duplicateConfirm: 'لأ، عايز نسخة كمان وأدفع تاني',

    fullNameLabel: 'الاسم بالكامل',
    phoneLabel: 'رقم الموبايل',
    altPhoneLabel: 'رقم موبايل تاني للتواصل',
    governorateLabel: 'المحافظة',
    governoratePlaceholder: 'اختار المحافظة',
    /** Plain text, not a dropdown — no city/مدينة taxonomy exists in this
     *  codebase. Shipping companies need it alongside the governorate. */
    cityLabel: 'المدينة',
    addressStreetLabel: 'الشارع',
    addressBuildingLabel: 'رقم العمارة (اختياري)',
    addressNoteLabel: 'تفاصيل إضافية (اختياري)',
    addressNotePlaceholder: 'رقم الدور، الشقة، أو أي علامة مميزة',
    addressSubmit: 'التالي — الدفع',
    addressSubmitting: 'بنحفظ بياناتك…',
    fullNameRequired: 'الاسم الكامل مطلوب',
    phoneRequired: 'رقم الموبايل مطلوب',
    phoneInvalid: 'الرقم ده مش رقم مصري صحيح',
    altPhoneRequired: 'رقم الموبايل التاني مطلوب',
    altPhoneInvalid: 'الرقم ده مش رقم مصري صحيح',
    governorateRequired: 'لازم تحدد المحافظة',
    cityRequired: 'المدينة مطلوبة',
    addressStreetRequired: 'اسم الشارع مطلوب',
    addressBuildingRequired: 'رقم العمارة مطلوب',
    /** Reused verbatim from `subscribe.*` for the payment step — same UI,
     *  same copy tone, so the flow reads as one product. */
    /**
     * ⚠️ `{rail}` — «إنستاباي» or «فودافون كاش» — is interpolated, not written
     * in. The line used to say «رقم إنستاباي» whatever the student had chosen,
     * and a sentence naming one rail over a number belonging to another is the
     * single most expensive mistake this screen can make: the money leaves and
     * nothing reconciles it.
     */
    instructions: 'التحويل على رقم {rail} {number}، وبعده رقم الموبايل اللي اتحوّل منه وصورة سكرين شوت من التحويل.',
    submit: 'إرسال الطلب',
    submitting: 'بنبعت الطلب…',
    /**
     * ⚠️ Promises NOTHING about delivery timing, deliberately.
     *
     * It used to say «هيوصلك خلال ٢-٣ أيام» at the moment the screenshot was
     * uploaded — before anyone had looked at the transfer. The clock a student
     * starts counting from that sentence begins days before the parcel exists,
     * so a perfectly normal order (payment checked the next morning, shipped
     * the day after) is already "late" by the time it is handed to the courier.
     *
     * The two facts it gives instead are both true when it is read: the payment
     * is being checked, and the platform itself will say when the parcel moves.
     * The day count now lives in ONE place — the `book_order_shipped`
     * notification — where it is counted from the day the courier actually took
     * it. See `bookOrderShipped` in `copy.notifications`.
     */
    success:
      'تم استلام طلبك! بنتأكد من الدفع الأول، وأول ما الكتاب يتشحن هتوصلك رسالة هنا على المنصة بموعد الوصول.',
    /** Shown when a visitor reopens the panel on the SAME browser after
     *  already finishing payment on an order this browser remembers — see
     *  `readInProgressBookOrder` in `lib/book-order-storage.ts`. Distinct
     *  from `success` (which follows a payment just submitted THIS visit):
     *  this one may be reporting an order that already shipped, so it says
     *  nothing about delivery timing. */
    alreadyOrdered: 'الطلب ده اتبعت وخلص قبل كده. لو محتاج حاجة تانية كلّمنا على واتساب.',
    /* ── «الإيصال ده اتبعت قبل كده» ──────────────────────────────────────
       يوم ١٧/٠٩ طلع خمس طلبة كل واحد عنده طلبين مدفوعين لنفس الكتاب، وأربعة
       منهم رافعين نفس ملف الصورة بالبايت على الاتنين. مش ناس دفعت مرتين:
       الفورم بيبدأ من الأول لو فتحوا من موبايل تاني أو مسحوا بيانات الموقع،
       وماكانش فيه حاجة في السيرفر بتقولهم.

       ⚠️ الصيغة ما بتتهمش حد. «اتبعتت قبل كده» بتوصف الإيصال مش الشخص،
       و«لو كنت عايز نسخة تانية» بتفتح الباب اللي البيع الحقيقي بيعدّي منه
       بدل ما تقفله في وشه. */
    receiptAlreadyUsed:
      'صورة التحويل دي اتبعتت قبل كده على طلب تاني، فما ينفعش تتحسب مرتين. لو ده تحويل جديد ارفع صورته هو، ولو كنت عايز نسخة تانية كلّمنا على واتساب.',
    genericError: 'حصل خطأ، نحاول تاني.',
    /**
     * 429 from `POST /api/book-orders` — one submit per ten seconds, and the
     * student pressed again inside them. Logged 2026-11-15: one 400 followed
     * by nine 429s in four seconds, every one of them shown as «حصل خطأ» — a
     * sentence that invites the very retry that keeps producing it.
     */
    tooManyAttempts: 'محاولات كتير ورا بعض. ثواني بس، وبعدين محاولة تانية.',
    uploadError: 'مقدرناش نرفع الصورة. صورة تانية أو اتصال أقوى بالنت غالبًا بيحلّوها.',
    /** Same as `subscribe.uploadErrorReasons` — a WHY the student can act on,
     *  keyed on `UploadFailure` from `lib/upload-client.ts`. Neutral wording. */
    uploadErrorReasons: {
      tooLarge: 'الصورة كبيرة شوية. صورة أصغر أو سكرين شوت للتحويل بيزبط غالبًا.',
      badType: 'صيغة الصورة دي مش مدعومة. سكرين شوت للتحويل من الموبايل بيزبط غالبًا.',
      unreadable: 'الصورة مش مقروءة. سكرين شوت للتحويل من الموبايل بيزبط غالبًا.',
      network: 'النت فصل في النص. لما يرجع، الإرسال تاني بيعدّي.',
      failed: 'مقدرناش نرفع الصورة. صورة تانية أو اتصال أقوى بالنت غالبًا بيحلّوها.',
    },
    screenshotRequired: 'صورة إثبات التحويل مطلوبة',
    senderPhoneRequired: 'رقم الموبايل اللي اتحوّل منه مطلوب',
    senderPhoneInvalid: 'الرقم ده مش رقم مصري صحيح',
    noNumber: 'طلب الكتاب مش متاح دلوقتي. تواصل معانا على واتساب.',
    back: 'رجوع',

    /* ── The checkout's own chrome (the redesigned dialog) ─────────────────
       Every one of these is a NOUN or a statement about the platform — never
       an imperative — because one string serves every student: «الدفع» and
       «التفاصيل», not «ادفع» and «اعرض». */
    /** The step bar's accessible name, and its three stops. */
    stepsLabel: 'خطوات الطلب',
    stepCart: 'الطلب',
    stepAddress: 'العنوان',
    stepPayment: 'الدفع',
    /** The one order summary — beside the form on a wide screen, folded above
     *  it on a phone with `summaryDetails` as its toggle. */
    summaryTitle: 'ملخص الطلب',
    summaryDetails: 'التفاصيل',
    /** The address form, in two groups instead of one long column. */
    contactTitle: 'بيانات التواصل',
    contactLead: 'رقمين للتواصل وقت الشحن.',
    deliveryTitle: 'عنوان التوصيل',
    deliveryLead: 'الكتاب بيتشحن لحد باب البيت.',
    /** Under the governorate select, once one is picked — which of the three
     *  delivery zones it falls in, beside that zone's fee. `{zone}` is
     *  `books.shippingZoneNear/Delta/Far`. */
    zoneHint: 'منطقة الشحن: {zone}',
    /** Under the total in the footer, once delivery is known. */
    totalIncludesShipping: 'شامل الشحن',
    /** The payment step's headline figure and its copy button. */
    payAmountLabel: 'المبلغ المطلوب تحويله',
    copyAmount: 'نسخ المبلغ',
    /** The saved address, restated on the payment step. */
    deliverTo: 'التوصيل على',
    /** Payment, as three numbered stops. `{rail}` — «إنستاباي»/«فودافون كاش».
     *  The other two stops reuse `subscribe.senderPhoneLabel` and
     *  `subscribe.screenshotLabel` word for word. */
    payStepSend: 'التحويل على رقم {rail}',
    /** The confirmation, after the screenshot is in. `success` above is the
     *  same message in one sentence; the screen splits it into a headline and
     *  what happens next. */
    successTitle: 'طلبك وصلنا',
    successBody:
      'بنتأكد من الدفع الأول، وأول ما الكتاب يتشحن هتوصلك رسالة هنا على المنصة بموعد الوصول.',
    /** Closes the dialog from a finished state. */
    done: 'تمام',
  },
  player: {
    eyebrow: '09 / المشغّل',

    /* ── ملخص الدرس ────────────────────────────────────────────────────────
     *
     * الملخص بيتقفل لوحده، والطالب هو اللي بيفتحه. الطلب كان «متشوفش الوصف
     * إلا لما تشوف الدرس كله» — ودي مسألة ترتيب قراءة مش سرّية: الملخص اللي
     * بيتقري الأول بيبقى الإجابات اللي بتتقري الأول، والدرس بيبطل يبقى حاجة
     * بتشتغل عليها.
     *
     * فالجملة بتقول ده بصراحة وتسيب القرار للطالب. مقفولناش الملخص ورا
     * «خلّصت الدرس» عشان علامة الإتمام دي تقدير مش حقيقة — واحد اتفرج على
     * المحاضرة كلها على موبايل نتّه ضعيف ممكن ما يتحسبش خلّص.
     */
    descriptionTitle: 'ملخص الدرس',
    descriptionWarning: 'متفتحوش غير لما تخلّص المحاضرة — ده ملخص تراجع بيه على نفسك، مش بديل عنها.',

    /**
     * The corner control on the video. `F` used to be the only way in, and a
     * phone has no F key — so these two labels exist because the button does.
     *
     * «ملء الشاشة» and not «كبّر»: on a phone the tap also turns the picture
     * sideways, and «كبّر» would describe half of what happens.
     */
    enterFullscreen: 'ملء الشاشة',
    exitFullscreen: 'خروج من ملء الشاشة',
    /**
     * Our own player's controls — the uploaded lectures, where the browser's
     * built-in bar was replaced so nothing on it offers «تنزيل», and so the
     * name over the picture stays there in fullscreen too. And the YouTube
     * lectures since the shield: YouTube draws no bar there any more, because
     * its bar is where the copy-link button lives.
     */
    controls: {
      play: 'تشغيل',
      pause: 'إيقاف مؤقت',
      mute: 'كتم الصوت',
      unmute: 'تشغيل الصوت',
      volume: 'الصوت',
      seek: 'مكان الفيديو',
      back: 'رجوع ١٠ ثواني',
      forward: 'قدّام ١٠ ثواني',
      settings: 'الإعدادات',
      speed: 'السرعة',
      speedNormal: 'عادي',
      quality: 'الجودة',
      qualityAuto: 'تلقائي',
      qualityAutoNow: 'تلقائي ({height}p)',
      /**
       * YouTube's CC button went with its bar, so ours carries one — only on
       * a video that has captions at all. Nouns, like the rest of the bar,
       * so the label never has to guess who is pressing it.
       */
      captionsShow: 'إظهار الترجمة',
      captionsHide: 'إخفاء الترجمة',
    },
    outline: 'محتوى الكورس',
    previous: 'الدرس السابق',
    next: 'الدرس التالي',
    markComplete: 'خلاص · التالي',
    markCompleteFinal: 'الدرس خلص',
    marking: 'بنسجّل…',
    /**
     * Shown beside «خلّصت» when recording the completion fails.
     *
     * `LessonNav.finish` used to be `try { … } finally { setSaving(false) }`
     * with no `catch`, so any rejection was swallowed by the async handler:
     * the button went back to «خلّصت», the lesson stayed uncompleted, the
     * course percentage did not move, and the NEXT lesson stayed gated with
     * nothing on screen explaining why. The student is then stuck on a lesson
     * they have finished, pressing a button that reports success.
     *
     * Says what did not happen («ماتسجّلش»), because the student's real
     * question at that moment is whether they have to watch it again.
     */
    markFailed: 'ماتسجّلش إن الدرس خلص. تأكيد على النت ودوسة تانية.',
    completed: 'تم',
    /**
     * «تم» → «نرجّع الدرس؟» — «في ناس بتضغط بالغلط».
     *
     * Only ever shown for a lecture finished with the button and not since
     * watched (`isCompletionUndoable`); every other «تم» stays a badge.
     *
     * FLAT keys, not an `undo: {…}` group, and on purpose: a tab that outlived
     * the deploy keeps the OLD `copy` object (see `completion-undo.ts`), and
     * `copy.player.undo.title` there is a TypeError at render where
     * `copy.player.undoTitle` is merely an empty string.
     *
     * Neither the reader's gender nor an imperative: «نرجّعه» is the inclusive
     * plural and «يفضل» is about the lesson, where «رجّعه»/«سيبه» would each
     * only be said to a boy.
     */
    undoHint: 'اتداس بالغلط؟ دوسة على «تم» وبيرجع.',
    undoTitle: 'نرجّع الدرس لـ«لسه ماخلصش»؟',
    undoBody: 'علامة «تم» هتتشال من الدرس، ونسبة تقدّمك في الكورس هتنزل معاها.',
    undoConfirm: 'أيوه، نرجّعه',
    undoCancel: 'لأ، يفضل زي ما هو',
    undoing: 'بنرجّعه…',
    undoFailed: 'الدرس مارجعش — ممكن النت يكون فصل. نجرّب تاني.',
    inProgress: 'شغّال',
    notStarted: 'لسه',
    play: 'تشغيل الفيديو',
    /**
     * The resume line under «شغّل الفيديو» on the poster, read as one phrase
     * with a clock after it: «أكمل من 27:14».
     *
     * Two strings rather than one `{time}` template, unlike `path.summary`:
     * the clock is rendered in its own `.mono .tabular` span so the digits do
     * not shift width as the number changes, and a placeholder inside this
     * string would drag them into the body font. Western digits, per §4.1 —
     * see `formatDuration`, which owns every clock in the product.
     */
    resumeFrom: 'أكمل من',
    /**
     * Beside the resume line: the way back to the beginning.
     *
     * Not decoration. What the player resumes from is `maxPositionSeconds`,
     * the FURTHEST second the student ever reached — not the last one they
     * were sitting on. A student who deliberately rewound to re-hear an
     * explanation and then closed the tab gets sent forward again when they
     * come back, and this is the control that undoes that in one tap. It has
     * to be on screen at the same moment the resume is offered, never behind
     * a menu.
     */
    restart: 'من الأول',
    /**
     * The generic fallback — and it used to be the ONLY thing said, for every
     * one of YouTube's error codes at once. The owner disabling embedding, a
     * deleted video and a blipped connection all collapsed into this sentence,
     * so neither the student nor the instructor could tell which had happened,
     * and «الفيديو شغال عندي» versus «بيقول مش متاح» had no way to be
     * reconciled. `onError` keeps the code now, and the three below split it.
     */
    videoUnavailable: 'الفيديو مش متاح دلوقتي',
    /** YouTube 101/150 — «السماح بالتضمين» is off on the video itself. The
     *  student cannot fix that, so it names the one thing they CAN do. */
    videoEmbedBlocked: 'الفيديو ده مش مسموح يتشغّل جوه المنصة. افتحه على يوتيوب.',
    /** YouTube 100 — removed, or private. */
    videoRemoved: 'الفيديو ده مش موجود على يوتيوب دلوقتي. ولو فضلت المشكلة، كلمة للمدرّس.',
    /**
     * Shown over the plain-`<iframe>` fallback, which runs when the IFrame API
     * did not load or its frame never answered.
     *
     * Says the two things the student's next minute depends on: it may still
     * not play (with the link right there), and this lesson will NOT tick
     * itself off, because the fallback has no API to read the playhead from.
     *
     * It replaced «مش قادرين نحمّل مشغّل يوتيوب — يمكن مانع إعلانات أو النت»,
     * which was shown INSTEAD of a video that would usually have played: the
     * API script is on far more blocklists than YouTube is, and the student it
     * was written for was being sent to look through browser settings for
     * something that was never the problem.
     */
    videoFallbackNote: 'النت عندك كان مانع المشغّل بتاعنا، فشغّلناه بطريقة تانية. الدرس مش هيتسجّل لوحده — دوس «خلاص · التالي» لما تخلّص.',
    videoOpenOnYouTube: 'افتحه على يوتيوب',
    /*
     * «تابلت الوزارة مش بيسمح بيوتيوب» — shown IN PLACE of a YouTube lecture
     * on a network that blocks YouTube outright (`youtube-reach.ts`), instead
     * of the dark plain embed that was all a ministry-tablet student got.
     *
     * No masculine imperatives — the platform never asks who is watching —
     * so the actions are nouns («نسخ»، «إرسال») and the advice is about the
     * lecture («بتشتغل عادي»), not an order to the student.
     */
    videoBlockedTitle: 'يوتيوب مقفول على الجهاز ده',
    videoBlockedBody:
      'المحاضرة دي متشغّلة من يوتيوب، وتابلت الوزارة وبعض شبكات المدارس بيقفلوه. على الموبايل أو اللابتوب بتشتغل عادي.',
    videoBlockedShare: 'إرسال الرابط للموبايل',
    videoBlockedCopy: 'نسخ رابط المحاضرة',
    videoBlockedCopied: 'اتنسخ الرابط',
    videoBlockedRetry: 'محاولة تانية',
    videoBlockedOpenYouTube: 'فتح على يوتيوب',
    /*
     * The lecture is on our origin and nowhere else, so there is no «افتحه
     * على يوتيوب» under this one. What is left really is worth retrying: the
     * causes are a dropped segment or an origin hiccup, and a reload clears
     * both. Saying «حاول تاني» to a student who cannot act on it would be
     * worse than useless — here they can.
     */
    videoOurCopyFailed: 'الفيديو مارضيش يشتغل. اعمل ريفرش للصفحة وجرّب تاني.',
    /*
     * The key route's lectures-per-hour ceiling (`KEY_LECTURES_PER_HOUR`) —
     * reached only by opening twenty DIFFERENT lectures inside one hour, which
     * a student watching or revising does not do. Says the wait is short and
     * that nothing is wrong with the account, and deliberately does NOT say
     * «اعمل ريفرش»: every reload is one more request.
     */
    videoKeyRateLimited:
      'اتفتح محاضرات كتير من الحساب ده في وقت قصير، فالتشغيل واقف مؤقتًا. المحاضرة هتشتغل تاني عادي خلال ساعة بالكتير.',
    /*
     * The window between an instructor finishing an upload and the encoder
     * finishing with it — minutes, not hours. It names the wait instead of
     * showing a play button over a video that is not there yet, and it says
     * the lecture is coming rather than that something is broken.
     */
    videoProcessing: 'المحاضرة بتتجهّز دلوقتي، هتبقى جاهزة خلال دقايق. ارجعلها كمان شوية.',
    /** A video lesson whose `lesson_videos` row is missing entirely, which used
     *  to render as a blank 16/9 hole with no message and no logged error. */
    videoMissing: 'المحاضرة دي لسه مافيهاش فيديو.',
    resources: 'مواد الدرس',
    /**
     * `<LessonMaterials>` — the one control that opens everything attached to
     * a lesson. Says «المحاضرة» rather than «الدرس» because that is the word
     * used out loud, and because the button is asked for as «تحميل المحاضرة».
     */
    materials: 'مواد المحاضرة',
    /** Follows a number: «٣ حاجات مرفوعة». */
    materialsCount: 'حاجات مرفوعة',
    /** The document card, before and after its viewer is opened. */
    openDocument: 'دوسة عشان يتفتح',
    closeDocument: 'دوسة عشان يتقفل',
    mainPresentation: 'البريزنتيشن الأساسي',
    openInNewTab: 'فتح في تبويب جديد',
    viewerUnavailable: 'المتصفح مش قادر يعرض الملف — التحميل بيفتحه.',
    /**
     * «رفع فيديو» in the materials, uploaded and still being encoded. Shown in
     * place of the player so the card does not vanish and reappear later.
     */
    resourceVideoProcessing: 'الفيديو ده بيتجهّز — بيبقى جاهز هنا كمان شوية.',
    /** Our copy of a material's video would not play at all — no YouTube to fall back to. */
    resourceVideoFailed: 'الفيديو مارضيش يشتغل — ريفرش للصفحة بيحلّها غالبًا.',
    noResources: 'مفيش مواد مرفوعة للدرس ده.',
    lockedHint: 'اللي قبله لازم يخلص الأول عشان يتفتح',
    examBadge: 'امتحان',
    examLockedHint: 'الامتحان بيتفتح لما كل المحاضرات تخلص',
    /**
     * ⚠️ Says «المحاضرة» because every document under a lesson IS the lecture's
     * material — the deck, the sheet, the notes. Asked for by name: «يبقى في
     * مكان اسمه تنزيل المحاضرة بس بالعربي».
     *
     * It replaced a `تحميل` link sitting next to the raw storage FILENAME,
     * which for an Arabic upload rendered as «Ø£Ø³Ø§Ø³ÙØ§Øª Ø§ÙØ¨Ø±ÙØ¬Ø©…» —
     * see `decodeOriginalName` in the API for why, and `<DocumentViewer>` for
     * why the name is no longer shown at all.
     */
    download: 'تحميل المحاضرة',
    quizIntro: 'الدرس ده اختبار — نبدأه في أي وقت.',
    quizCta: 'نبدأ الاختبار',
    /* The exam doorway's band and chips. Masdar and first-person plural, like
       every student-facing line here — «جاهز؟» would be addressing a boy. */
    quizEyebrow: 'اختبار',
    quizAttachedEyebrow: 'كويز',
    quizReadyTitle: 'وقت الاختبار',
    quizAttachedReadyTitle: 'كويز سريع على المحاضرة',
    quizFactQuestions: '{count} سؤال',
    quizFactMinutes: '{count} دقيقة',
    quizFactUntimed: 'من غير وقت محدد',
    quizFactPass: 'النجاح من {percent}%',
    courseProgress: 'تقدّمك في الكورس',
    lessonsCompleted: 'درس خلص من',
    autoCompleteHint: 'الدرس بيتقفل لوحده لما توصل لآخر الفيديو وتكون شُفت معظمه.',
    manualOnlyHint: 'مدة الفيديو مش متسجّلة، فدوسة على «الدرس خلص» في الآخر.',
    /* A quiz lesson has its own completion rule and it is not the two above:
       there is no video to watch and no button to press — passing the exam is
       what closes it. It used to be shown `manualOnlyHint`, which talks about
       a video's duration on a lesson that has no video. */
    quizAutoCompleteHint: 'الدرس ده بيتقفل لوحده مع النجاح في الاختبار.',
    quizYourScore: 'درجتك في الاختبار',
    quizNotSatYet: 'لسه مدخلتش الاختبار.',
    quizPassedNote: 'نجحت، والدرس اتقفل.',
    quizFailedNote: 'مراجعة الإجابات والدخول تاني ممكنين طول ما الاختبار مفتوح.',
    quizOpenCta: 'فتح الاختبار',
    /**
     * A quiz can now hang off ANY lesson kind, not just `kind: 'quiz'` (see
     * `LessonPanel`'s comment on the admin side) — a short check-your-understanding
     * quiz at the end of a recorded lecture. That is a bonus attached to the
     * lesson, not the lesson's own completion rule, so it gets its own copy
     * rather than reusing `quizIntro`/`quizPassedNote`: "الدرس ده اختبار" and
     * "والدرس اتقفل" are both false statements about a video lesson that merely
     * carries a quiz alongside its video.
     */
    quizAttachedIntro: 'في كويز قصير على المحاضرة دي.',
    quizAttachedPassedNote: 'نجحت في الكويز.',
    quizAttachedCta: 'حلّ الكويز',
    quizAttachedOpenCta: 'فتح الكويز',
    saveFailed: 'مقدرناش نسجّل تقدّمك دلوقتي',

    /**
     * `CourseDetailsCard` — the "about this course" framing above
     * `CourseOutlineSidebar`'s own lesson list, stacked in the same
     * right-hand column.
     *
     * Deliberately only two stats: `totalLessons` (already computed for the
     * progress line above) and `totalDuration` (`totalEstimatedSeconds`,
     * summed server-side). NOT enrolled-student count — admin-only data a
     * student is never shown — and NOT a difficulty level, because no such
     * field exists anywhere on `Course`. Both were asked for by name and
     * both were refused for the same reason: a number with nothing real
     * behind it is worse than no number.
     */
    courseDetails: {
      title: 'تفاصيل الكورس',
      totalLessons: 'إجمالي الدروس',
      totalDuration: 'إجمالي الوقت',
    },

    /**
     * The last-resort card at the bottom of the sidebar column, under the
     * lesson list — for a student who scrolled the whole outline and still
     * has a question nothing on the page answered.
     *
     * Points at `contact.whatsapp` (a DM, via `waMeHref`), not
     * `contact.whatsappChannel` — `WhatsappChannelCard` on the dashboard
     * already owns the channel invite, and a broadcast channel cannot answer
     * a question. Renders nothing when the number is unset, same rule
     * `WhatsappChannelCard` follows for its own setting.
     */
    help: {
      title: 'تحتاج مساعدة؟',
      lead: 'لو عندك سؤال عن الكورس ده، ابعتله على واتساب.',
      cta: 'واتساب',
    },

    /**
     * «جروب الدفعة» — the course's OWN WhatsApp group, in the sidebar under
     * the outline.
     *
     * Distinct from `help` above, which is a DM to him about this course, and
     * from the dashboard's channel card, which is the platform's one broadcast
     * channel. This is the cohort — the people sitting the same lectures — and
     * it renders nothing at all when the course has no group, which is the
     * default.
     *
     * Nothing here inflects for the reader: «جروبك» and «ادخل» would both
     * address a boy, so the title is a NOUN PHRASE and the button names the
     * destination rather than commanding a person.
     */
    group: {
      title: 'جروب الدفعة',
      lead: 'جروب الواتساب الخاص بطلبة الكورس ده — الأسئلة والتنبيهات بينزلوا فيه.',
      /** The short line under the title in the compact sidebar row. */
      short: 'أسئلة وتنبيهات الدفعة',
      cta: 'دخول الجروب',
    },

    /**
     * The group and help links as two compact rows, with a switch to fold them
     * away — «كبار أوي… ويبقى فيه زرار يخفيهم ويرجّعهم». They sat side by side
     * until that cut both short lines off; see `CourseQuickLinks`.
     */
    /**
     * «امتحانات الشهر» inside the course — the door a kept-open exam keeps
     * after it leaves the dashboard. Never gendered.
     */
    courseExams: {
      title: 'امتحانات الشهر',
      open: 'مفتوح دلوقتي',
      late: 'بعد الميعاد',
      start: 'نبدأ الامتحان',
      /** `{date}` — the on-time deadline. */
      closesLine: 'يقفل {date}',
      lateNote: 'الورقة بتتصحح عادي، بس مابتدخلش الأوائل ولا لوحة الشرف.',
      sat: 'اتسلّم',
      review: 'مراجعة ورقتك',
    },
    quickLinks: {
      title: 'الجروب والمساعدة',
      hide: 'إخفاء',
      show: 'إظهار',
      helpShort: 'سؤال عن الكورس؟',
    },

    /**
     * The lesson page after the 2026-11 clean-up — «المنصة للطالب زحمة أوي».
     *
     * One bar under the video (title, unit, the finish button), one row of
     * TABS under that for everything the lecture carries, and the outline as
     * unit CARDS with the current unit open. Every string a student reads on
     * that screen that is not the lecture's own content lives in this block.
     */
    header: {
      /** The chip under the title — «الوحدة ٢ · أساسيات البرمجة». */
      unit: 'الوحدة {n}',
      /** Lectures only; a quiz hanging off a lecture is not counted. */
      lessonOf: 'المحاضرة {n} من {m}',
    },
    tabs: {
      label: 'أقسام المحاضرة',
      homework: 'الواجب',
      materials: 'المرفقات',
      summary: 'الملخص',
      notes: 'ملاحظاتي',
      quiz: 'امتحان المحاضرة',
    },
    units: {
      /** The eyebrow on the open unit's card. The inclusive plural, not
       *  «إنت هنا» — «إنت» is the masculine pronoun (`compose.spec.ts`). */
      youAreHere: 'بنذاكرها دلوقتي',
      /** On the row of the lesson the student is sitting in — a label, not a
       *  control: there is nothing to press on the lesson you are already on.
       *  «إحنا هنا» rather than the board's «بتتفرج دلوقتي», which addresses
       *  a boy, and which is wrong on a text or quiz lesson anyway. */
      watching: 'إحنا هنا',
      /** The one quiet chip in the list — the lecture right after this one. */
      nextChip: 'التالي',
      /** A whole unit the subscription does not cover yet. */
      openMonth: 'افتح الشهر',
      done: 'خلصت',
    },
    sheet: {
      /** The phone's door to the outline, under the video. */
      open: 'محتوى الكورس',
      close: 'إغلاق',
    },
    nextBar: {
      label: 'المحاضرة التالية',
      open: 'افتح المحاضرة التالية',
    },
    sideLinks: {
      help: 'مساعدة',
      /** The strip's own name, for screen readers. */
      label: 'روابط الكورس',
    },
    /**
     * The month's exam as ONE dark strip above «محتوى الكورس» — the exam of
     * this course the student can still sit, else the one the dashboard
     * counts down to (`bandExam`). Nouns and the inclusive plural only: the
     * board's «ابدأ» would address a boy.
     */
    examStrip: {
      /** `{date}` — «الخميس 20 نوفمبر». */
      openUntil: 'مفتوح لحد {date}',
      opensOn: 'بيفتح {date}',
      minutes: '{n} دقيقة',
      go: 'نبدأ',
    },

    /**
     * «شهور جديدة اتفتحت» — the card that sells the months a student does not
     * hold yet, from inside the course. See `CourseOutline.monthOffer` for why
     * it is the only door there is.
     */
    monthOffer: {
      eyebrow: 'اتفتح جديد',
      titleOne: '«{month}» اتفتح',
      titleMany: 'شهور جديدة اتفتحت',
      leadOne: 'الاشتراك في الشهر بيفتح كل محاضراته — اللي نزل واللي لسه هينزل.',
      leadMany: 'تحديد الشهور المطلوبة، والدفع مرة واحدة.',
      total: 'الإجمالي {price}',
      ctaOne: 'الاشتراك في الشهر ده',
      ctaMany: 'الاشتراك في الشهور دي',
      noneChosen: 'لازم شهر واحد على الأقل',
      pending: 'طلب الاشتراك بيتراجع — الشهر بيتفتح أول ما يتأكد.',
    },

    /**
     * «الترم التاني اتفتح» — the same door as `monthOffer`, for a term. A term
     * is opened for booking before its first lecture exists, so there is no
     * padlock anywhere that would lead a «الترم الأول» student to buy it.
     */
    termOffer: {
      eyebrow: 'اتفتح للحجز',
      titleOne: '«{term}» اتفتح',
      titleMany: 'ترمات جديدة اتفتحت',
      lead: 'الاشتراك في الترم بيفتح كل محاضراته أول ما تنزل، من غير دفع تاني.',
      soon: 'المحاضرات هتنزل قريب',
      cta: 'الاشتراك في الترم ده',
      pending: 'طلب الاشتراك بيتراجع — الترم بيتفتح أول ما يتأكد.',
    },
  },

  /**
   * الواجب — the exercise on a lecture, and the student's own answer to it.
   *
   * ## Nothing here knows whether it is talking to a boy or a girl
   *
   * The platform never asks, so «ارفع»، «سلّمت»، «إنت خلصت» are all unusable —
   * every one of them grows a ي in the feminine. What is used instead is the
   * four devices `copy/outreach.ts` documents: nominal sentences («رفع الصور»
   * not «ارفع الصور»), the passive («الواجب اتسلّم»), the inclusive plural, and
   * the ـك suffix on a NOUN («حلّك»، «واجبك»).
   *
   * ## The verdicts are the same three words the admin sees
   *
   * `copy.admin.homework` uses «مقبول» and «رجع للطالب» for the same states.
   * They have to agree, or the instructor and the student are looking at two
   * different features.
   */
  homework: {
    title: 'واجب المحاضرة',
    /** Above the questions, so it is clear this is his own text and not a
     *  platform instruction. */
    lead: 'المطلوب في الواجب ده:',
    /** The upload area, when nothing has been handed in yet. */
    uploadTitle: 'رفع صور الحل',
    /** `{max}` is the ceiling the instructor set on this exercise.
     *  No imperative: «صوّر … ودوس» only works on a male reader. */
    uploadHint: 'صورة واضحة لكل ورقة من الحل — لحد {max} صورة.',
    pick: 'اختيار الصور',
    /** On the button while the browser is sending them. */
    uploading: 'بنرفع…',
    /** Follows a number: «٣ صور». */
    imageUnit: 'صورة',
    remove: 'شيل الصورة',
    submit: 'تسليم الواجب',
    submitting: 'بنسلّم…',
    /** After a `needs_work` verdict, the same button says this instead — the
     *  work is not new, it is the same exercise coming back. */
    resubmit: 'تسليم الحل من تاني',
    /** Errors, one per thing that can actually go wrong. */
    tooMany: 'الحد الأقصى {max} صورة للواجب ده.',
    /** Over 8 MB even after the browser shrank it, or a 64/108 MP camera
     *  photo over the pixel cap — both are SIZE, and a screenshot of the photo
     *  is the one fix that works on every phone. */
    tooLarge: 'الصورة دي كبيرة أوي (أقصى حجم ٨ ميجا). لقطة شاشة للصورة نفسها بتحلّ المشكلة.',
    /**
     * The file really is not a picture — a PDF, a document, a video.
     *
     * ⚠️ Kept for THAT case only. Until 2026-10-11 it was also what every
     * iPhone HEIC got (the API could not decode one at all — see
     * `apps/api/src/modules/media/heif-transcode.ts`), and what a photo the API
     * failed to read got, so a student who had photographed her homework was
     * told it was not a photograph. Those two now have their own lines below.
     * No imperative either: «صوّر … وابعتها» only works on a male reader.
     */
    badType: 'الملف ده مش صورة. المطلوب صورة لورقة الحل (JPG أو PNG أو صورة الموبايل العادية).',
    /** A picture the server could not open — damaged, or a format it cannot
     *  convert. Not the student's fault, and not «not an image». */
    unreadable: 'مقدرناش نفتح الصورة دي. لقطة شاشة ليها أو صورة جديدة للورقة غالبًا هتنفع.',
    /** The request never completed — the photo may be perfectly fine. */
    network: 'النت فصل قبل ما الصورة تترفع. نجرّب تاني لما النت يرجع.',
    uploadFailed: 'مقدرناش نرفع الصورة. نجرّب تاني.',
    submitFailed: 'مقدرناش نسلّم الواجب دلوقتي. نجرّب تاني.',
    empty: 'لازم صورة واحدة على الأقل للحل.',

    // ── after it is handed in ───────────────────────────────────────────
    statusPending: 'الواجب اتسلّم — مستني مراجعة مهندس أيمن',
    statusAccepted: 'الواجب اتقبل',
    statusNeedsWork: 'الواجب محتاج شغل تاني',
    /** «الدرجة ٩٠ من ١٠٠» — `{grade}` is a number. */
    grade: 'الدرجة {grade} من ١٠٠',
    /** The heading over his note. */
    note: 'رد مهندس أيمن',
    /** «المحاولة ٢» — shown only from the second hand-in onwards. Its own key
     *  rather than `copy.admin.homework.attempt`: a student route that reached
     *  into the admin copy module would register it as a client reference on
     *  the player, which `client-barrel.test.ts` fails the build for. */
    attempt: 'المحاولة',
    /** `{n}` is `imageCount`, kept after the pictures themselves are gone —
     *  the record that something was handed in is the whole point. */
    submittedCount: 'اتسلّم {n} صورة',
    /**
     * Why there is nothing to look at any more. Says what happened AND that
     * the submission is intact, because a card that just showed nothing would
     * read as the platform having lost the work.
     */
    imagesGone: 'الصور اتشالت بعد المراجعة، والتسليم متسجّل.',
    /** «فكّر أكتر وابعته تاني» — the line above the reopened upload box. */
    reopened: 'الواجب مفتوح تاني — رفع الحل الجديد من هنا.',

    // ── «اكتب الحل» — only on the ministry tablet (a Samsung Galaxy Tab) ──
    /** The two ways to hand in, as a pair of tabs. Nouns, not imperatives:
     *  «صوّر»/«اكتب» only work on a male reader. */
    modePhoto: 'تصوير الحل',
    modeType: 'كتابة الحل',
    /** Above the tabs, so it is clear why this screen has a choice at all. */
    modeLead: 'على تابلت الوزارة، الحل ينفع يتكتب هنا بدل ما يتصوّر.',
    typeTitle: 'كتابة الحل',
    /** `{max}` is the character ceiling. */
    typeHint: 'رقم السؤال قبل كل إجابة — لحد {max} حرف.',
    typePlaceholder: '١- …\n٢- …',
    typeEmpty: 'لازم الحل يتكتب الأول.',
    /** «١٢٠ / ١٠٠٠٠» under the box. */
    typeCount: '{n} / {max}',
    /** The heading over the typed answer once it is handed in. */
    typedLabel: 'الحل المكتوب',
    /** In place of «اتسلّم ٣ صور» for a typed answer. */
    submittedTyped: 'اتسلّم الحل مكتوب',
    /** The card on a lecture whose homework the student has not opened yet,
     *  used as the collapsed summary in the outline. */
    badge: 'واجب',
  },
  path: {
    eyebrow: '02 / مساري',
    title: 'مسارك التعليمي',
    subtitle: 'كل كورس مفتوح لك، بالترتيب اللي هتذاكر بيه.',
    summary: '{cleared} من {total} محاضرة في {courses} كورس',
    /** Same voice as `library.percentDone`. */
    percentComplete: 'خلّصنا {percent}%',
    startHere: 'نبدأ من هنا',
    courses: 'الكورسات',
    /** `{n}` is the course's 1-based place in the student's run of courses. */
    courseIndex: 'الكورس {n}',
    empty: 'لسه مافيش أي كورس في القايمة.',
    emptyCta: 'الكورسات المتاحة',
    done: 'خلصت',
    locked: 'مقفول',
    exam: 'الامتحان النهائي',
    courseDone: 'الكورس خلص',
    /** Same distinction as `library.courseUpToDate`. */
    courseUpToDate: 'خلّصنا اللي نزل',
    nothingOpen: 'مفيش حاجة مفتوحة دلوقتي',
    /** الهيرو اللي فوق الصفحة. «نكمّل» جمع شامل — مش أمر لولد ولا لبنت. */
    heroNext: 'نكمّل: {title}',
    heroLeft: 'فاضل {n} محاضرة',
    heroCourses: '{n} كورس',
    heroAllDone: 'كل اللي نزل خلص — برافو',
    /** آخر محطة في كل كورس. */
    finish: 'خط النهاية',
    /** «مساري» as a timeline — `path-timeline.tsx`. */
    timelineResume: 'نكمّل',
    timelineStart: 'نبدأ',
    moreLessons: '+{n} محاضرة كمان',
    allLessons: 'كل المحاضرات',

    // ── a course the instructor has taken down ───────────────────────────
    /**
     * The badge on a course whose `status` is no longer `published`.
     *
     * «مؤقتاً» is doing real work and is not padding. An instructor unpublishes
     * a course to EDIT it — for minutes, usually — and the student's enrolment,
     * progress and marks are all untouched throughout. A bare «مقفول» reads as
     * the same thing a locked lesson says, i.e. "you have not earned this yet",
     * which is the one meaning it must not carry: nothing the student did
     * closed this, and nothing they do will open it.
     */
    closedBadge: 'مقفول مؤقتاً',
    closedTitle: 'الكورس ده مقفول مؤقتاً',
    /**
     * Said in the dialog, when a stop on a closed course is pressed.
     *
     * Two facts, in the order a student needs them: their work is safe, and
     * there is nothing for them to do. No «حاول تاني» — a retry that cannot
     * succeed is worse than no button — and no apology, per the house rule that
     * errors state what happened rather than perform regret.
     */
    closedBody:
      'م. أيمن بيعدّل فيه دلوقتي، فمقفول للحظات. تقدمك ودرجاتك كلها محفوظة، وأول ما يخلص هيفتح لوحده — مش محتاج تعمل حاجة.',
    /** Footer dismiss only — the X takes `copy.common.close`. Same rule as
     *  `library.lockedClose`, written down here so the next dialog does not
     *  rediscover it. */
    closedClose: 'تمام',
    /** «Cinema» side column on /path (his stack): the next lectures in the
     *  course in progress, the totals so far, and the month's exam. */
    upNextTitle: 'اللي جاي',
    upNextLead: 'الجاي في الكورس الحالي',
    upNextOpen: 'افتح',
    soFarTitle: 'لحد دلوقتي',
    soFarLessons: 'محاضرة خلصت',
    soFarCourses: 'كورس خلص',
    examTitle: 'امتحان الشهر',
    examOpen: 'مفتوح دلوقتي',
    examUpcoming: 'قرّب',
    examGo: 'ادخل',
  },
  /* صفحة ولي الأمر — `copy/guardian.ts` (موديول لوحده، زي `copy/backlog.ts`). */

  dashboard: {
    eyebrow: '01 / حسابي',
    title: 'حسابي',
    continueWatching: 'نكمّل من مكانك',
    continueCta: 'نكمّل',
    remaining: 'باقي',
    myCourses: 'كورساتي',
    noCoursesYet: 'لسه مامعاكش أي كورس.',
    browseCourses: 'نختار كورس',
    /**
     * The dashboard's "you're missing these" rail — every published course in
     * the student's own (year, track) cell they are NOT enrolled in yet, via
     * `isOwnCourse` (`lib/library.ts`) so it agrees with «/library»'s
     * «كورساتك» grouping about what "their track" means. Absent entirely when
     * the list is empty (no identity yet, or already enrolled in everything
     * their track offers) — see `dashboard-view.ts`.
     */
    recommended: 'كورسات في مسارك',
    recommendedSeeAll: 'كل الكورسات',
    /**
     * «الكتب» on the home screen. Plain, because the section under it is
     * covers with prices and the heading has no work left to do — «الكتاب
     * المطبوع» would be saying it twice.
     */
    books: 'الكتب',
    booksSeeAll: 'كل الكتب',
    /**
     * The heading over the compact row under the two big covers — «يبقى في
     * مكان صغير كده في الكتب التانية يقدر يشتري كتب تانية بردو». Small on
     * purpose: it is a second shelf, not a second section, and it renders only
     * when there IS a third book.
     */
    booksMore: 'كتب تانية',
    /**
     * The band at the top of the home screen. Worded around what the student
     * MISSES by not joining — «تابعنا» is a request, «أول ما يتنزل درس» is a
     * reason — because the channel's whole value is reaching them on a day
     * they had no plan to open the platform.
     */
    /**
     * «كود ولي الأمر» — الكود اللي الطالب بيدّيه لأبوه عشان يتابعه.
     *
     * النبرة مقصودة: الكارت ده مش تحذير ولا إعداد، هو **حاجة تديها لحد**.
     * فالجملة بتقول للطالب يعمل إيه بيه، والتحذير تحت بيقول ليه ماينفعش
     * يتنشر — من غير ما يخوّفه من الحاجة نفسها.
     */
    guardianCode: {
      title: 'كود ولي الأمر',
      lead: 'ادّي الكود ده لوالدك، يدخل بيه ويتابع مذاكرتك ودرجاتك.',
      copy: 'انسخ',
      copied: 'اتنسخ',
      warning: 'الكود ده بيفتح صفحتك كلها — ماتنشروش ولا تبعته لحد غير أهلك.',
    },
    whatsappChannel: {
      title: 'قناة الواتساب',
      lead: 'أول ما يتنزل درس جديد أو يتحدد ميعاد امتحان، هيوصلك على طول.',
      /**
       * «اشتراك» and not «اشترك» — the imperative is masculine, and YouTube's
       * own Arabic button has taught every student on this platform to read
       * the masdar as the same instruction. Same rule as the outreach pools.
       */
      cta: 'اشتراك',
    },
    facebookGroup: {
      title: 'جروب الفيسبوك',
      lead: 'اسألوا وساعدوا بعض، وكل ورشة ومراجعة جديدة بتنزل هناك.',
      /** «انضمام», not «انضم» — the masdar, same reason as `whatsappChannel.cta`. */
      cta: 'انضمام للجروب',
    },

    /**
     * «رسالة من م. أيمن» — the unread outreach card at the top of the home
     * screen.
     *
     * ## Why the card exists when the message is already in the widget
     *
     * Because the widget is a 56px disc in a corner that a student has no
     * reason to press. The message is written to be read on the day it arrives
     * — «راجع دول النهارده وهما لسه طازة» — and one that waits behind a button
     * for a week is a message nobody sent. The card carries the first lines and
     * hands off to the thread, which is still the only place it can be
     * answered.
     *
     * It renders ONLY while unread. A permanent «رسالة من أيمن» panel that is
     * always there is furniture, and furniture is invisible.
     */
    instructorMessage: {
      eyebrow: 'رسالة جديدة',
      /** Under his name on the card. */
      role: 'م. أيمن أبو العلا',
      open: 'اقرأها وردّ',
      /** `{n}` — how many are waiting, when it is more than one. */
      more: 'وكمان {n} رسالة',
    },
    /**
     * «إنت على لوحة الشرف» — الكارت اللي بيقول للطالب إن اسمه اتنشر.
     *
     * اللوحة صفحة عامة مالوش سبب يفتحها، فمن غير الكارت ده (والإشعار اللي
     * جنبه) اسمه ممكن يفضل عليها شهر وهو مايعرفش. والفرحة نفسها هي نص
     * الفيتشر — المدرّس بيحط الاسم عشان الطالب يفرح بيه، مش عشان الأرشيف.
     *
     * ⚠️ مفيش كلمة بتتصرّف للمذكر هنا. «اسمك» و«إنت» مخاطَب من غير وصف،
     * و«مبروك» جامدة — «إنت شاطر» هي اللي ممنوعة.
     *
     * بيظهر على آخر تكريم بس، ولحد أسبوعين. كارت «مبروك» دايم بيبقى أثاث،
     * والأثاث مابيتشافش — نفس القاعدة اللي `instructorMessage` فوق ماشي
     * عليها.
     */
    honorBoard: {
      eyebrow: 'لوحة الشرف',
      /** `{rank}` كلمة زي «المركز الأول» — مش رقم، عشان مايبقاش فيه رقم
       *  لاتيني جوّه سطر عربي على الكارت. */
      title: 'مبروك! اسمك على لوحة الشرف',
      /** تحت العنوان — اللي المدرّس كتبه بنفسه على الكارت. */
      reason: '{rank} — {reason}',
      /** الزرار: بيودّي على دور اللوحة نفسه، مش على أول الصفحة. مصدر زي
       *  «فتح الكورس» — «شوف» أمر لولد بس. */
      open: 'فتح اللوحة',
      /** «لسه من {value}» — وقت نسبي، `{value}` متظبّط قبل ما يوصل. */
      when: 'اتحطّ من {value}',
    },
    // ── the redesigned dashboard (added, nothing above was renamed) ──────
    /** `{name}` is the student's first name. */
    greeting: 'أهلًا {name}',
    greetingFallback: 'أهلًا وسهلاً',
    subtitle: 'ده مكان مذاكرتك كله — الكورسات، تقدّمك، ودرجاتك.',
    statCourses: 'كورساتك',
    statLessonsDone: 'دروس خلصتها',
    statOverall: 'إجمالي تقدّمك',
    statAverage: 'متوسط درجاتك',
    statNoScores: 'لسه',

    /**
     * «مواعيد المحاضرات» — the band's schedule strip, one line per enrolled
     * course whose instructor wrote a time.
     *
     * His words, not a paraphrase: «يبقى موجودة في البانر اللي فوق اللي هو
     * أهلاً أيمن». It sits in the hero because that is the one block a student
     * cannot miss and cannot scroll past — a live lesson they were never told
     * about is the most expensive thing this screen can fail to say.
     *
     * The heading is plural even for a student with one course. The normal
     * case is two (عربي on one night, لغات on another), and a heading that
     * changed shape with the count would read as two different features on two
     * different accounts for no gain.
     *
     * NOTHING here is rendered when no enrolled course has a note, which is
     * every account until an instructor writes the first one — not this
     * heading, not an empty row, not «مافيش ميعاد».
     */
    scheduleTitle: 'مواعيد المحاضرات',
    lessonsOf: 'من',
    lessonsWord: 'درس',
    progressLabel: 'التقدّم',
    openCourse: 'فتح الكورس',
    continueCourse: 'نكمّل الكورس',
    startCourse: 'نبدأ الكورس',
    courseDone: 'الكورس ده خلص',
    /** Same distinction as `library.courseUpToDate`. */
    courseUpToDate: 'خلّصنا اللي نزل',
    emptyTitle: 'نبدأ من كورس',
    emptyBody: 'أي كورس من صفّك ومساره، بالاشتراك فيه، بيبان هنا على طول مع تقدّمك فيه.',

    /**
     * The paid-course card's expiry line — «متى الاشتراك بيخلص»، مش «متى
     * اتدفع». `{date}` is already formatted (see `formatNotificationTime`'s
     * own note on Western digits for every measurement on the platform).
     * `null` on `EnrolledCourse.subscriptionValidUntil` renders NEITHER of
     * these — a free or admin-granted course has nothing here to say.
     */
    subscriptionExpiresOn: 'الاشتراك بينتهي في {date}',
    /** Inside `subscriptionExpiringSoonWindowDays` of expiry — the same
     *  urgency the notification and the admin finance screen both read off
     *  the identical `AccessGrant.validUntil`. `{days}`: whole days left,
     *  never zero (that reads "اليوم" instead — see the component). */
    subscriptionExpiresInDays: 'باقي {days} يوم على انتهاء الاشتراك',
    subscriptionExpiresToday: 'الاشتراك بينتهي النهارده',

    // ── the exams section ────────────────────────────────────────────────
    examsTitle: 'امتحاناتك',
    examsEmpty: 'لسه مافيش امتحانات. أول امتحان يخلص هيبان هنا بدرجته.',
    /**
     * It said «كورساتك» and it went to `/path` — «مسارك التعليمي». A button
     * whose word and destination disagree is one of the two ways a press stops
     * meaning anything (the other is a press with no destination at all), and
     * this one is on the empty state a brand-new student meets first.
     *
     * The word is what changed, not the destination: `/path` IS the right place
     * from here — it is where a student sees what is open to them next, and it
     * is where the exam they have not sat yet will appear.
     */
    examsEmptyCta: 'مسارك التعليمي',
    /** On a row whose exam still has its improvement sitting waiting. */
    examsImproveHint: 'لسه قدامك محاولة تحسين',
    examsAll: 'كل امتحاناتك',
    scoreOn: 'في',

    // ── «امتحانات في انتظارك» — كورس خلص ولسه محدش دخل امتحانه ────────────
    pendingExamsTitle: 'امتحانات في انتظارك',
    /** `{course}` — the meta line under each row, naming which course it
     *  belongs to. Same shape `ExamRow`'s `attempt-row__meta` uses. */
    pendingExamsMeta: 'خلّصنا {course} — الامتحان جاهز',
    pendingExamsCta: 'نبدأ الامتحان',

    // ── XP / hours / badges — the new stats row under the hero ───────────
    /** Computed live, every render — see `apps/web/lib/xp.ts`. Same "nothing
     *  is stored" rule `achievements.ts` follows and for the same reason. */
    xpLabel: 'نقاط الخبرة',
    /** `totalWatchedSeconds` rounded to whole hours — real watch time, not a
     *  count of lessons. See `DashboardSchema.totalWatchedSeconds`. */
    /**
     * ⚠️ «وقت المذاكرة», not «ساعات التعلم».
     *
     * The tile prints through `formatHoursMinutes`, which carries its own unit —
     * «٨ د» for a student's first session, «٣ س ٥٠ د» later. A label with the
     * word «ساعات» in it contradicts the value beside it for everybody under an
     * hour, which is exactly who this tile is most read by.
     */
    learningHoursLabel: 'وقت المذاكرة',

    /*
     * ══════════════════════════════════════════════════════════════════════
     * «ناقصك كده وخلاص» — the block under the progress ring.
     *
     * The ring used to print «٨٠٪ إجمالي تقدّمك» and stop, which is a verdict
     * with no instruction attached: it says how far off you are and nothing
     * about what to press. «عاوز أعرف اللي ناقصني وأضبطها… ولما أضغط عليها
     * توديه ليها عشان يخلصها.»
     * ══════════════════════════════════════════════════════════════════════
     */
    nextUp: {
      /** «ناقصك» is ـك on a noun — one spelling for both readers. «وتخلص»
       *  after it was not: a girl «تخلصي». */
      title: 'ناقصك كده وخلاص',
      lead: 'كل واحدة منهم بتودّي على مكانها على طول.',
      ctaLessons: 'يلا نكمّل',
      ctaExam: 'نبدأ الامتحان',

      /* ── The counts on each row ────────────────────────────────────────
         Four forms because Arabic has four, and «فاضلك 2 دروس» is the kind
         of sentence that makes a product feel machine-written. */
      lessonsOne: 'فاضلك درس واحد',
      lessonsTwo: 'فاضلك درسين',
      lessonsFew: 'فاضلك {n} دروس',
      lessonsMany: 'فاضلك {n} درس',
      /** The exam is one thing, always, so it needs no count. */
      exam: 'فاضل امتحان الكورس',

      /* ── 100% ──────────────────────────────────────────────────────────
         «لو خلص ١٠٠٪ فرحة عليها بشكل حلو، وتهنّيه وتشجّعه.» This is the one
         card on the dashboard that is allowed to be loud, and the note is
         written to be worth reading rather than to fill the space: it says
         what finishing actually buys, which is the part a percentage never
         tells anybody. */
      wonTitle: 'مبروك يا {name}! كله خلص',
      /** No first name on the session — the congratulation is still one. */
      wonTitleFallback: 'مبروك! كله خلص',
      /** From the first lesson to the last exam — a phrase, not «قفلت», so it
       *  fits one course or four and either reader. */
      wonCourses: 'من أول درس لآخر امتحان: {courses}.',
      /** When the payload knows the student is done but names no course. */
      wonCoursesPlain: 'مافيش ولا درس ولا امتحان لسه فاضل.',
      wonAndMore: 'و{n} كمان',
      /** In the table for the same reason every other string is: a component
       *  that writes `titles.join('، ')` has put user-facing text back into a
       *  component, and «، » is as user-facing as a word. */
      listSeparator: '، ',
      /** His voice, and still nobody's gender: he speaks in the first person
       *  («هقولك» — ـك on a verb, spelled the same for either reader) and the
       *  advice is nouns. «خد نفسك، ارجع راجع… وانت مرتاح… مستنيك» was five
       *  masculine forms in one sentence. */
      wonNote:
        'ده مش شوية. اللي بيمشي لحد الآخر كده بيبان في الامتحان، مش في النسبة بس. دلوقتي وقت راحة، ومراجعة على الهادي للي عدّى — وأول ما ينزل جديد هقولك على طول.',
      wonResults: 'درجاتك كلها',
      wonBrowse: 'كورسات تانية',
    },
    badgesEarnedLabel: 'شارات محققة',

    /*
     * ⚠️ «الدورات الحالية» / «المكتملة» were here, and they are gone by name:
     * «ميبقاش كلمة مكتمل دي أصلاً، لا، يبقوا جنب بعض». Do not add them back
     * without reading the note at the course grid in `(app)/dashboard/page.tsx`
     * — courses on this platform publish lectures all term, so "completed" is a
     * state a course leaves again the following week, and a tab by that name
     * hid half a student's enrolments behind a label that was not true.
     */

    /**
     * «نصيحة اليوم» — one line, picked by day-of-year so it changes daily
     * without a write path (same "nothing persisted" rule as `achievements.ts`
     * and `xp.ts`). Colloquial-Egyptian, matching the platform's voice
     * elsewhere on this page — not a corporate motivational-poster tone.
     */
    /**
     * The heading over «نصيحة اليوم». The card used to print the sentence with
     * no label at all, so nothing on screen said what the line WAS — advice
     * from the instructor, a system message, or a notice about this student in
     * particular. A tip that does not admit it is a tip reads as any of the
     * three.
     */
    /** The grid of study and challenge pages on the dashboard — `StudyTiles`. */
    studyTilesTitle: 'المذاكرة والتحديات',
    /** «Cinema» home (his stack): the line over the lecture in the hero's
     *  resume card — what to continue, and in which course. */
    resumeEyebrow: 'نكمّل من مكانك · {course}',
    /**
     * «معانا على طول» — the «Cinema» home's one card for every way to reach
     * the platform and each other: the cohort's WhatsApp group (one row per
     * enrolled course that has one), the WhatsApp channel, the Facebook group.
     * First-person plural on every button, never an imperative to one gender.
     */
    reach: {
      title: 'معانا على طول',
      groupTitle: 'جروب الواتساب',
      groupCta: 'ندخل الجروب',
      channelLead: 'كل جديد بيوصلك أول بأول',
      facebookLead: 'زمايلك وأسئلتهم',
      facebookCta: 'ننضم',
    },
    tipOfDayTitle: 'نصيحة اليوم',
    /*
     * ⚠️ ولا جملة فيهم بتكلّم ولد. النسخة الأولى كان فيها سبعة من عشرة
     * بصيغة المذكر («ذاكر»، «مذاكرتش»، «افتح الدرس اللي واقف عنده»، «قارن
     * نفسك»، «استمر»…) — ونص اللي بيقروها بنات. اللي هنا يا اسم، يا جمع
     * متكلّم («بنحبها»، «نرجع»)، زي «نبدأ من هنا» و«نختار كورس» تحت.
     * `dashboard-voice.spec.ts` بيمسك الرجوع.
     */
    tipOfDay: [
      'عشر دقايق دلوقتي أحسن من ساعتين مستنيين لبكرة.',
      'الدرس اللي وقفنا عنده أولى من أي حاجة — مش شرط الكورس يخلص النهارده، المهم ميبردش.',
      'المذاكرة الصح بتبدأ بالحاجة الأصعب، مش بالحاجة اللي بنحبها بس.',
      'امتحان قصير بعد كل درس بيثبّت المعلومة أكتر من مراجعة عشر مرات.',
      'موضوع مش واضح؟ نرجع للدرس تاني — مفيش عيب في الإعادة.',
      'خمس دقايق تلخيص بعد أي درس بتفرق فرق كبير.',
      'المقارنة الحقيقية مع نفسك امبارح، مش مع حد تاني.',
      'يوم مذاكرة بجد أحسن من أسبوع الكتاب فيه بيتفتح ويتقفل.',
      'الدرس الصعب يستاهل مشاهدة تانية قبل الامتحان — مش شرط يتفهم من أول مرة.',
      'الاستمرار هو السر — أغلب اللي بيوصلوا هما اللي كمّلوا للآخر.',
    ],
    /**
     * «شهر جديد اتفتح» — الشريط اللي فوق الداشبورد، للطالب اللي دافع بالشهر
     * وفيه شهر تاني اتفتح مش ماسكه.
     *
     * مابيتكلّمش مع حد تاني: اللي اشترك ترم أو سنة مايشوفهوش، واللي مادفعش
     * خالص كمان. الشرط بالتفصيل في `DashboardMonthOfferSchema`.
     *
     * ⚠️ مفيش مذكر هنا. «اشترك» و«مشترك» و«تقدر» التلاتة في ليستة
     * `outreach/compose.spec.ts` بالظبط لأنهم بيكبروا ي في المؤنث، فاللي
     * مستخدم بدالهم أسماء: «الاشتراك»، «اشتراكك الشهري». نفس اللعبة اللي
     * `copy.player.monthOffer` بيلعبها.
     */
    monthNews: {
      eyebrow: 'اتفتح جديد',
      /** `{month}` — عنوان الشهر زي ما المدرّس كتبه («شهر ٢»). */
      titleOne: '«{month}» اتفتح',
      titleMany: 'شهور جديدة اتفتحت',
      /** `{course}` — طالب في كورسين بالشهور لازم يعرف ده بتاع مين. */
      course: 'في «{course}»',
      lead: 'اشتراكك الشهري شغّال — والشهر الجديد بيتفتح بنفس الطريقة.',
      /**
       * اللي اشتراكه خلص. مش نفس الجملة، ومش تجميل: عنده كل الكورس مقفول،
       * و`months` بتبقى **كل** الشهور المفتوحة — فـ«شهر ٢ اتفتح» كانت هتكون
       * كذب، والزرار كان هيقرا كترقية بدل تجديد.
       */
      lapsedEyebrow: 'اشتراك منتهي',
      lapsedTitle: 'اشتراكك خلص',
      lapsedLead: 'الشهور المفتوحة دي، والاشتراك بيرجع بنفس الطريقة.',
      /** على الصف نفسه، لما الشاشة فيها كورس خلص وكورس لسه شغّال — العنوان فوق
       *  مايقدرش يقول الاتنين، فالصف بيقول حالته. */
      lapsedChip: 'اشتراكه خلص',
      /** `{count}` محاضرة جوّه الشهر، أو الجملة اللي بعدها لشهر لسه فاضي —
       *  «٠ محاضرة» بتتقرا كرقم مانزلش. */
      lessons: '{count} محاضرة',
      lessonsEmpty: 'محاضراته بتتجهّز',
      /** كورس متقسّم ترمين: الشهور بتتجمّع تحت اسم الترم بتاعها، وكل ترم
       *  ليه إجمالي وزرار. ده اسم المجموعة لشهر مش تحت أي ترم. */
      noTerm: 'شهور تانية',
      /** `{count}` — عدد الشهور المفتوحة في الترم ده. */
      termCount: '{count} شهور',
      termCountOne: 'شهر واحد',
      total: 'الإجمالي {price}',
      ctaOne: 'الاشتراك في الشهر ده',
      ctaMany: 'الاشتراك في الشهور دي',
      pending: 'طلب الاشتراك بيتراجع — الشهر بيتفتح أول ما يتأكد.',
    },
    // ── «نقاط ضعفك» — the mastery card ───────────────────────────────────
    /**
     * امتحانات الشهر — the countdown band and the shelf it retires to.
     *
     * Never gendered: the platform does not know whether it is talking to a boy
     * or a girl and must not guess. Everything here is second person plural or
     * impersonal («فاضل»، «الامتحان مفتوح»), which is correct for both.
     */
    exams: {
      /** The band above everything, before the exam opens. */
      upcomingEyebrow: 'امتحان قرب',
      /** The band once the window is open. The one accent action on the page. */
      openEyebrow: 'الامتحان مفتوح دلوقتي',
      enter: 'نبدأ الامتحان',
      /** `{course}` — so a student in four courses knows which one this is. */
      courseLine: 'كورس {course}',
      /** `{lessons}` — the covered lesson titles, joined with «، ». This is the
       *  single most useful line on the card: it is what to revise. */
      coversLabel: 'على الدروس',
      /** `{d}` `{h}` `{m}` `{s}` — filled by the live countdown under 48 hours.
       *  Days are dropped from the string when zero rather than printed as ٠. */
      countdownDays: 'فاضل {d} يوم و {h} ساعة',
      countdownHours: 'فاضل {h}:{m}:{s}',
      /** Above 48 hours a per-second clock is noise — the date is the fact. */
      opensAtLine: 'هيفتح {date}',
      /** `{n}` — minutes. Stated on the card because it changes how they plan
       *  their evening, not just whether they show up. */
      durationLine: 'مدة الامتحان {n} دقيقة',
      /** `{date}` — when the window shuts. A student who logs in at 19:00 on
       *  Saturday needs to know it is gone, not wonder where it went. */
      closesAtLine: 'ويقفل {date}',
      /** One sitting, no second chance, and it must be said BEFORE they start —
       *  discovering it after a dropped connection is the worst way to learn it. */
      oneSittingWarning: 'عندك محاولة واحدة بس — محتاجة وقت فاضي ونت كويس.',
      /** The shelf in «امتحاناتك» once the window has closed. */
      closedTitle: 'امتحانات الشهر',
      closedEmpty: 'لسه مفيش امتحانات شهر انتهت.',
      /** `{score}` `{outOf}` — their own result. */
      scoreLine: '{score} من {outOf}',
      /** Shown instead of a score when the window closed and they never sat it.
       *  Not «صفر»: they did not fail it, they missed it, and the two are
       *  different things to read about yourself. */
      missed: 'الامتحان ده فاتك',
      /** A kept-open exam they missed — the deadline passed, the door did not
       *  shut. Replaces `missed` on that row and links into the paper. */
      lateOpen: 'فات ميعاده — بس لسه متاح',
      review: 'مراجعة ورقتك',
    },
    mastery: {
      /**
       * «نقوّي النقط دي» — was «ذاكر ده», a masculine imperative over a list
       * of red bars: an order, to a boy, about what went wrong. Now first
       * person plural like «نبدأ من هنا», and the list under it reads as the
       * shortest way to more marks rather than as a charge sheet.
       */
      title: 'نقوّي النقط دي',
      /** One line under the title — what the rows ARE, said as an opportunity:
       *  marks still to be won, each beside the lesson that teaches it. */
      lead: 'أكتر مواضيع فيها درجات لسه تتكسب، ومع كل واحد الدرس بتاعه.',
      /** `{n}` — how many topics cleared the evidence floor. Present so three
       *  rows do not read as "these are all the topics that exist". */
      evaluatedCount: '{n} موضوع اتقاسوا',
      /** The per-row button. «نراجع», not «راجع»: the imperative only works
       *  on a boy, and `dashboard-voice.spec.ts` bans it by name. */
      reviewCta: 'نراجع',
      /** Was «متمكّن في:» — an adjective about the reader, masculine. */
      strongLabel: 'نقط القوة:',
      /** Nothing sat yet, or every topic still under the evidence floor. */
      emptyBody:
        'لسه بنجمّع صورة عن مستواك — كام امتحان كمان وهيظهر هنا بالظبط إيه اللي يستاهل مراجعة.',
      /** Topics measured, none under the review bar. A separate string from
       *  `emptyBody` on purpose: "we have not measured you" and "we measured
       *  you and you are fine" are different facts, and a student who has
       *  mastered everything should not be told the platform knows nothing. */
      allClearBody: 'مفيش موضوع محتاج مراجعة دلوقتي — كل اللي اتقاس فوق السبعين.',
      /** `{n}` — topics seen but not yet judged. Appended under the rows. */
      pendingNote: 'لسه في {n} موضوع تحت القياس.',
      /** `{topic}`, `{percent}` — the accessible name of a row, because the
       *  bar itself is `aria-hidden` and the figure beside it is decorative. */
      accessibleRow: '{topic} — {percent}٪ من الدرجات',
    },
    quickLinks: 'روابط سريعة',
    linkCourses: 'كل الكورسات',
    linkEssentials: 'مسار التأسيس',
    linkDevices: 'أجهزتي',
    // ── slice 1: the rebuilt dashboard ──────────────────────────────────
    /** Sits above the five-bar strip in the scores card. Not "آخر النتائج"
     *  again — the strip and the list are the same five results shown twice,
     *  and repeating the heading reads as two separate datasets. */
    scoresTrend: 'آخر خمس نتائج',
    /** The first-run card. It renders only while a step is outstanding, so
     *  none of this copy is ever seen by a student who is already going. */
    startHereTitle: 'نبدأ من هنا',
    /** `{done}` / `{total}` are step counts, e.g. "خطوة ١ من ٣". */
    startHereProgress: 'خطوة {done} من {total}',
    startHereNote: 'عشر دقايق في اليوم أحسن من ساعة مش هتذاكرها أصلًا.',
    stepEnrollTitle: 'نختار كورس ونشترك فيه',
    stepEnrollBody: 'أي كورس من سنتك ومسارك بيظهر في قائمتك على طول.',
    stepEnrollCta: 'نشوف الكورسات',
    stepLessonTitle: 'فتح أول درس',
    stepLessonBody: 'الدرس بيتقفل لوحده لما توصل لآخر الفيديو وتكون شُفت معظمه.',
    stepLessonCta: 'فتح الدرس',
    stepQuizTitle: 'حل أول اختبار',
    stepQuizBody: 'كل درس وراه اختبار قصير. درجتك بتظهر هنا على طول بعد التسليم.',
    stepQuizCta: 'مسارك',
    /**
     * What a step that is not its turn yet says when it is pressed.
     *
     * The two rows under the current one used to be inert — no link, no body
     * text, no response of any kind to a press. They now open a dialog, and
     * these are the two sentences in it: the reason, and then the step above
     * offering to take them there. «أقول له بعد إذنك اتفرج على الكورس الأول».
     *
     * Written as a REASON, not as a refusal. «مش هينفع» tells a student they
     * did something wrong; «الاختبار بييجي بعد الدرس» tells them how the
     * course works, which is the thing they are actually missing.
     */
    stepBlockedTitle: 'لسه بدري شوية على الخطوة دي',
    stepLessonBlocked: 'الدروس بتتفتح بالاشتراك في كورس الأول. نختار كورس ونبدأ.',
    stepQuizBlocked: 'الاختبار بييجي بعد الدرس — نفتح أول درس، والاختبار بتاعه هيفتح بعده.',
    /**
     * Step 3 pressed by a student who has no course at all.
     *
     * `stepQuizBlocked` above would be wrong here — it says «نفتح أول درس»,
     * and there is no lesson to open. Each step explains itself in ITS own
     * terms and then points at the earliest thing that is actually missing;
     * this is the two-hop version of that sentence.
     */
    stepQuizBlockedNoCourse:
      'الاختبار بييجي بعد الدرس، والدرس بييجي بعد الاشتراك في كورس. نبدأ من هنا.',
    /** Replaces the step's CTA once it is ticked. */
    stepDone: 'تمّت',

    /**
     * «إنجازاتك» — the markers strip. Every title is a NOUN and every hint is
     * an instruction, because the two are read in different states: the title
     * alone once earned, and «title — لسه: hint» while it is not.
     *
     * Nothing here is persisted; see `apps/web/lib/achievements.ts` for why,
     * and for which payload field decides each one.
     */
    badges: {
      title: 'إنجازاتك',
      /**
       * The gloss beside the heading. It exists because an unearned marker is
       * an outlined disc and a noun, and nothing on it says how to get it —
       * the condition is in the `title` and the accessible name, neither of
       * which a student reads at a glance. One line saying the strip fills
       * itself is what stops six grey circles reading as six locked features.
       */
      note: 'بتتفتح لوحدها مع المذاكرة.',
      /** `{earned}` of `{total}`, in the section heading's count slot. */
      count: '{earned} من {total}',
      /** Appended to an earned marker's accessible name. */
      earned: 'اتحقّق',
      /** Appended to one that has not been earned, before its hint. */
      locked: 'لسه',

      /*
       * ── The three tiers ────────────────────────────────────────────────
       * Which marker is which is decided in `apps/web/lib/achievements.ts`,
       * beside the predicate that earns it, and the reasoning is written out
       * there. These are only the names.
       *
       * They exist because the tier is carried visually by a metallic fill and
       * a ring weight, i.e. by colour and thickness and nothing else — so a
       * screen reader hears «أول درس، اتحقّق» and learns that the student has
       * it, but never that it was the cheap one. `tierLabel` is what puts the
       * weight into the accessible name, and it is spoken on UNEARNED markers
       * too: knowing that «كورس كامل» is a gold badge is most of the reason to
       * show it before it is earned.
       *
       * Feminine adjectives — they agree with «شارة», not with the marker's
       * own title.
       */
      tierBronze: 'برونزية',
      tierSilver: 'فضية',
      tierGold: 'ذهبية',
      /** `{tier}` — one of the three above. Goes into the badge's accessible
       *  name, and into the «شارات محققة» tile's, for the best tier reached. */
      tierLabel: 'شارة {tier}',

      firstLessonTitle: 'أول درس',
      firstLessonHint: 'أول محاضرة لحد آخرها.',
      tenLessonsTitle: 'عشر دروس',
      tenLessonsHint: 'عشر محاضرات في أي كورس.',
      firstExamTitle: 'أول امتحان',
      firstExamHint: 'أول امتحان يتقدّم ويتسلّم.',
      firstPassTitle: 'أول نجاح',
      /* Nouns, not «اعدّي» / «خُد» — a hint is read by boys and girls alike,
         and «خُد» is the one that only works on a boy. */
      firstPassHint: 'درجة نجاح في أي امتحان.',
      courseDoneTitle: 'كورس كامل',
      courseDoneHint: 'كورس كامل من أوله لآخره.',
      distinctionTitle: 'امتياز',
      /* Latin digits, like every figure beside it on the tile grid — «٩٠٪»
         next to «3 من 10» read as two different number systems. */
      distinctionHint: 'درجة 90% أو أكتر في أي امتحان.',

      /*
       * ── How far along a locked marker is ──────────────────────────────
       * Printed under a locked tile, in place of its hint, where the page
       * already HAS the number: lessons finished, the furthest course, the best
       * mark. The markers without one («أول امتحان»، «أول نجاح») are a single
       * event, and «0 من 1» says less than the hint does. Which marker gets
       * which is decided in `apps/web/lib/achievements.ts`.
       */
      /** `{n}` of `{total}` lessons — «عشر دروس». */
      progressCount: '{n} من {total}',
      /** `{percent}` — the furthest-along course — «كورس كامل». */
      progressCourse: 'أقرب كورس {percent}%',
      /** `{percent}` — the best mark so far — «امتياز». */
      progressBest: 'أعلى درجة {percent}%',
    },
  },

  /**
   * «تحدّي الأسئلة» — `/game`. لعبة سباق وقت على أسئلة الكويزات اللي الطالب
   * امتحنها قبل كده.
   *
   * ⚠️ ولا أمر لولد أو بنت: «يلا نبدأ» (جمع)، «جولة كمان» (اسم)، و«إجابة صح»
   * جملة اسمية. مفيش «العب» ولا «جاوب».
   */
  game: {
    eyebrow: 'تحدّي',
    title: 'تحدّي الأسئلة',
    lead: 'أسئلة من كويزات خلصت قبل كده — سباق سريع، ولا نقطة منه بتدخل في درجاتك.',
    poolReady: '{n} سؤال جاهزين للتحدّي',
    ruleQuestions: '{n} أسئلة',
    ruleSeconds: '{n} ثانية للسؤال',
    ruleLives: '{n} قلوب',
    ruleCombo: 'كومبو للإجابات ورا بعض',
    start: 'يلا نبدأ',
    soundOn: 'الصوت شغّال',
    soundOff: 'الصوت مقفول',
    emptyTitle: 'لسه مفيش أسئلة للتحدّي',
    emptyBody: 'أول كويز يتخلّص ويتصحّح، أسئلته بتنزل هنا على طول.',
    emptyCta: 'على المسار',
    get: 'استعداد',
    questionOf: 'سؤال {n} من {total}',
    score: 'النقط',
    combo: 'كومبو ×{n}',
    correct: 'إجابة صح!',
    wrong: 'مش دي',
    timeUp: 'الوقت خلص',
    next: 'اللي بعده',
    overTitle: 'خلصت الجولة',
    overLives: 'القلوب خلصت',
    overScore: 'مجموع النقط',
    overCorrect: '{n} من {total} صح',
    overBestCombo: 'أعلى كومبو ×{n}',
    overGreat: 'أداء أسطوري',
    overGood: 'شغل حلو — لسه فيه نقط تتجاب',
    overTry: 'كل جولة بتثبّت المعلومة أكتر',
    again: 'جولة كمان',
    toPath: 'على المسار',
    failed: 'مقدرناش نجيب الجولة. نجرّب تاني.',
    toGames: 'الألعاب',
    // ── صفحة الألعاب ─────────────────────────────────────────────────────
    hubTitle: 'الألعاب',
    hubLead: 'اللعبة، والكورس، والأسئلة منين — المنهج كله أو وحدة أو درس — والمستوى. الأسئلة من كويزات اتمتحنت قبل كده، ومن أسئلة الألعاب بتاعة الكورس.',
    pickGame: 'اللعبة',
    pickCourse: 'الكورس',
    pickLevel: 'المستوى',
    allCourses: 'كل الكورسات',
    questionsCount: '{n} سؤال',
    levelEasy: 'سهل',
    levelMedium: 'متوسط',
    levelHard: 'صعب',
    levelHint: 'المستوى محسوب من إجابات الطلبة: السهل أغلبهم جابه صح، والصعب أقل من النص.',
    modeRace: 'سباق الوقت',
    modeRaceBody: '10 أسئلة، تايمر، 3 قلوب، وكومبو للإجابات ورا بعض.',
    modeMillionaire: 'من سيربح المليون',
    modeMillionaireBody: '15 سؤال من السهل للصعب، سلّم نقط لحد المليون، ومساعدات.',
    modeSurvival: 'البقاء',
    modeSurvivalBody: 'قلب واحد بس — أول غلطة والجولة بتخلص. كل سؤال أصعب من اللي قبله.',
    play: 'يلا نبدأ',
    // ── من سيربح المليون ─────────────────────────────────────────────────
    mlnQuestion: 'السؤال {n}',
    mlnFor: 'على {points} نقطة',
    mlnSafe: 'أمان',
    mlnFifty: 'حذف إجابتين',
    mlnAudience: 'اسأل الجمهور',
    mlnRead: 'قراية السؤال',
    mlnFinal: 'إجابة نهائية؟',
    mlnConfirm: 'أيوه، نهائية',
    mlnCancel: 'لأ، لسه',
    mlnWalk: 'انسحاب بالنقط',
    mlnWalkConfirm: 'الانسحاب دلوقتي بـ{points} نقطة؟',
    mlnRight: 'إجابة صحيحة!',
    mlnWrong: 'للأسف',
    mlnTimeUp: 'الوقت خلص',
    mlnWon: 'المليون!',
    mlnWonBody: 'الـ15 سؤال كلهم صح — أداء أسطوري.',
    mlnLeft: 'انسحاب بـ{points} نقطة',
    mlnLost: 'الجولة خلصت على {points} نقطة',
    mlnLostSafe: 'نقط الأمان محفوظة.',
    // «وصلت» كانت بتخاطب الولد بس — الجولة هي اللي وقفت.
    mlnReached: 'الجولة وقفت بعد السؤال {n}',
    mlnAudienceTitle: 'رأي الجمهور',
    mlnVoiceOn: 'القراية شغّالة',
    mlnVoiceOff: 'القراية مقفولة',
    /** بعد سؤال الأمان (٥ و١٠) — اللحظة اللي البرنامج بيوقف عندها. */
    mlnSafeReached: 'أمان! {points} نقطة مضمونة',
    /**
     * المتصفح استلم الجملة ومانطقهاش (Chrome على الماك بيعلّق كده بعد فترة،
     * لكل المواقع مش لينا بس). غير الفعل: مش «اقفل» — صيغة مصدر تنفع للكل.
     */
    mlnSpeechStuck: 'القراية مش طالعة من المتصفح. قفل المتصفح كله وفتحه تاني بيصلّحها غالبًا.',
    survivalReached: '{n} سؤال ورا بعض صح',
    /**
     * «أيوه، نهائية» ماوصلتش (النت، أو السيرفر اتأخر). الإجابة بتفضل مقفولة
     * والتأكيد مفتوح، والتايمر واقف — قبل كده كان السؤال بيرجع مفتوح من غير
     * كلمة والثواني اللي راحت بتتخصم، والطالب يفضل يدوس على إجابة شكلها
     * مقفولة ومفيش حاجة بتحصل.
     */
    mlnSendFailed: 'الإجابة ماوصلتش — النت فصل لحظة. دوسة تانية على «أيوه، نهائية» بتبعتها.',
    mlnTapAgain: 'دوسة تانية على نفس الإجابة = نهائية',
    mlnChecking: 'بنتأكد…',
    lifelineFailed: 'المساعدة ماوصلتش — ممكن تتجرّب تاني.',
    answerFailed: 'الإجابة ماوصلتش — ممكن تتبعت تاني.',
    // ── النطاق: المنهج كله، وحدة، ولا درس ──────────────────────────────
    pickScope: 'الأسئلة من',
    scopeAll: 'المنهج كله',
    scopeUnit: 'وحدة',
    scopeLesson: 'درس',
    scopeUnitPick: 'الوحدة',
    scopeLessonPick: 'الدرس',
    scopeNoUnits: 'الكورس ده لسه مافيهوش أسئلة متقسّمة على وحدات.',
    scopeNoLessons: 'الكورس ده لسه مافيهوش أسئلة متقسّمة على دروس.',
    /** جنب اختيار عدد أسئلته أقل من اللي اللعبة محتاجاه. */
    needsAtLeast: 'محتاجة {n} سؤال على الأقل',
    tooFewFor: 'أسئلة {scope} ({n}) أقل من اللي {game} محتاجاه ({min}).',
    modeClosed: 'مقفولة في الكورس ده',
    /** سطر فوق «يلا نبدأ»: اللعبة · النطاق · المستوى. */
    summary: '{game} · {scope} · {level}',
    summaryPool: '{n} سؤال جاهز',
    // ── «نتايجك» ─────────────────────────────────────────────────────────
    meTitle: 'نتايجك',
    mePlays: 'جولة',
    meMinutes: 'دقيقة لعب',
    meBest: 'أحسن نتيجة',
    meNone: 'أول جولة هتظهر هنا.',
    recentTitle: 'آخر الجولات',
    recentScore: '{n} نقطة',
    recentCorrect: '{n} من {total} صح',
    outcomeWon: 'فوز',
    outcomeWalked: 'انسحاب',
    outcomeLost: 'خسارة',
    outcomeFinished: 'اكتملت',
    outcomeOpen: 'ناقصة',
    bestOn: 'أحسن نتيجة {n}',
    ruleSecondsShort: '{n}ث للسؤال',
    ruleLivesShort: '{n} قلب',
    ruleQuestionsShort: '{n} سؤال',
    // ── «التحديات» و«تدريب» ─────────────────────────────────────────────
    /** وضع رابع جنب التلات ألعاب: من غير وقت ولا قلوب، والشرح بعد كل سؤال. */
    modePractice: 'تدريب',
    modePracticeBody: 'من غير وقت ولا قلوب — بعد كل سؤال الإجابة الصح وشرحها.',
    practiceBadge: 'تدريب',
    ruleNoTimer: 'من غير وقت',
    ruleNoLives: 'من غير قلوب',
    /** خطوة «التحديات» مكان «الأسئلة من» لما الكورس فيه تحديات. */
    pickTopics: 'التحديات',
    topicsHint: 'تحدّي واحد أو أكتر — الأسئلة من دروسهم كلها، ومن غير تكرار لحد ما تخلص.',
    topicsAll: 'الكل',
    topicsNone: 'لسه مفيش تحديات متاحة في الكورس ده.',
    topicsPickOne: 'اختيار تحدّي واحد على الأقل',
    /** في سطر الملخّص لما أكتر من تحدّي متعلّم. */
    topicsMany: '{n} تحديات',
    /** بعد الإجابة: الصح وشرحه. */
    rightAnswer: 'الإجابة الصح',
    explanation: 'الشرح',
  },
  /**
   * «ترتيبي على الدفعة» — `/rank`.
   *
   * ⚠️ ولا جملة هنا بتتصرّف لولد أو بنت: مفيش «إنت»، ولا «معاك/ليك»، ولا أمر
   * («سلّم»، «حل»). بدالهم اسم فعل («تسليم كل واجب»)، وـك على اسم («ترتيبك»،
   * «ناقصك»، «نقاطك»)، وجملة اسمية. والطالب التاني على الشاشة «من الدفعة»، مش
   * «زميل».
   */
  rank: {
    eyebrow: 'ترتيبي',
    title: 'ترتيبك على الدفعة',
    subtitle: 'كل كويز وامتحان وواجب بيتحسب نقط، والنقط هي اللي بترتّب الدفعة.',
    heroPill: 'ترتيبك في {cohort}',
    heroPillPlain: 'ترتيبك على الدفعة',
    /** الرقم الكبير بيتقري «المركز ٢٥». */
    place: 'المركز',
    betterThan: 'أحسن من {percent}% من الدفعة',
    firstPlace: 'الأول على الدفعة',
    nextRank: 'ناقصك {points} نقطة على المركز اللي قبلك',
    holdFirst: 'المركز الأول — والمهم دلوقتي الحفاظ عليه',
    averageLabel: 'متوسطك',
    averageHint: 'الكويزات والامتحانات والواجبات مع بعض',
    noneYet: 'لسه',
    points: 'نقطة',
    statPoints: 'نقاطك',
    statQuizzes: 'متوسط الكويزات',
    statQuizzesHint: '{count} كويز · {full} علامة كاملة',
    statExams: 'امتحانات نص الشهر',
    statExamsHint: '{count} امتحان · بنقط مضاعفة',
    statHomework: 'الواجبات المتسلّمة',
    statHomeworkHint: '{accepted} اتقبل',
    levelTitle: 'مستواك',
    levelNext: 'ناقصك {points} نقطة على مستوى «{name}»',
    levelTop: 'أعلى مستوى على المنصة',
    levelPathTitle: 'طريق المستويات',
    levelLocked: 'مقفول لسه',
    levelDone: 'اتعدّى',
    levelNow: 'مستواك دلوقتي',
    podiumTitle: 'الأوائل على الدفعة',
    podiumEmpty: 'لسه محدش جمع نقط، وأول كويز يتحل هيفتح المنصة.',
    ladderTitle: 'اللي حواليك في الترتيب',
    ladderMe: 'مكانك',
    ladderOther: 'من الدفعة',
    climbTitle: 'الطريق لفوق',
    climbLead: 'كل حاجة من دول بتزوّد نقطك، وكل نقطة خطوة ناحية المركز اللي قدّامك.',
    climbHomeworkTitle: 'تسليم كل واجب',
    climbHomeworkBody: '{submitted} نقطة على التسليم نفسه، ولحد {accepted} كمان لما يتقبل.',
    climbHomeworkOwed: 'عندك {count} واجب مستني التسليم',
    climbQuizTitle: 'الكويز بالعلامة الكاملة',
    climbQuizBody: 'درجة الكويز بالمية هي نقطها، والـ100% عليها {bonus} نقطة بونص.',
    climbExamTitle: 'امتحان نص الشهر بالضعف',
    climbExamBody: 'كل درجة فيه بنقطتين، والورقة الكاملة عليها {bonus} بونص — يعني {max} نقطة.',
    climbPending: '{count} ورقة لسه بتتصحح، ونقطك هتزيد أول ما تتصحح.',
    climbCta: 'على المسار',
    upTo: 'لحد +{points}',
    /*
     * «الطريق لفوق» بصفوفه — كل كارت بيودّي على اللي ناقص. الأفعال مصدر
     * («رفع الحل») أو جمع («نكمّل») عشان تتقري لأي حد، زي باقي الجدول.
     */
    climbHomeworkUpload: 'رفع الحل',
    climbHomeworkRedo: 'اترجع للتعديل',
    climbHomeworkRedoCta: 'تعديل ورفع تاني',
    climbHomeworkDone: 'كل الواجبات اللي عندك اتسلّمت',
    /** مفيش ولا واجب اتسلّم ولا واجب مستني — مفيش حاجة تتحتفل بيها. */
    climbHomeworkNone: 'مفيش واجب مستني دلوقتي',
    climbQuizOwed: 'عندك {count} كويز لسه فيهم نقط',
    climbQuizDone: 'كل الكويزات اللي عندك بالعلامة الكاملة',
    climbQuizNone: 'مفيش كويز مستني دلوقتي',
    climbQuizBest: 'أحسن درجة',
    climbQuizNew: 'لسه ماتحلّش',
    climbQuizNewCta: 'حل الكويز',
    climbQuizResume: 'فيه محاولة مفتوحة',
    climbQuizResumeCta: 'نكمّل',
    climbQuizRetake: 'فيه محاولة تانية',
    climbQuizRetakeCta: 'محاولة تانية',
    climbQuizUpcoming: 'لسه مافتحش',
    climbQuizGrading: 'بيتصحح',
    climbQuizSpent: 'مفيش إعادة',
    climbQuizSpentCta: 'المراجعة',
    climbExamNext: 'الامتحان الجاي',
    climbExamOpen: 'متاح دلوقتي',
    climbExamOpenCta: 'دخول الامتحان',
    climbExamResumeCta: 'نكمّل الامتحان',
    climbExamRetake: 'امتحان التحسين متاح',
    climbExamCloses: 'بيقفل {when}',
    climbExamOpens: 'بيفتح {when}',
    climbExamNotYet: 'امتحان الشهر الجاي لسه مانزلش',
    climbExamLast: 'آخر نتيجة',
    climbExamGrading: 'بيتصحح، والنتيجة بتنزل أول ما يخلص',
    climbExamFull: 'علامة كاملة',
    climbMore: 'وكمان {count}',
    climbLess: 'أقل',
    climbLocked: 'وفيه {count} كمان في محاضرات لسه مش مفتوحة',
    climbLockedCta: 'تفاصيل الاشتراك',
    noYearTitle: 'محتاجين نعرف سنتك الدراسية',
    noYearBody: 'الترتيب بيتحسب وسط اللي في نفس سنتك، والسنة بتتحدد من البروفايل.',
    noYearCta: 'فتح البروفايل',
    zeroTitle: 'السباق لسه في أوله',
    zeroBody: 'أول كويز يتحل أو واجب يتسلّم هو أول خطوة على اللوحة.',
    liveNote: 'ترتيبك بيتحسب لحظيًا مع كل فتحة للصفحة، والدفعة بتتحدّث كل كام دقيقة.',
  },
  /**
   * «نتائجي» — `/results`، كل امتحان الطالب اتقدّم فيه.
   *
   * ⚠️ ولا جملة هنا بتتصرّف لولد أو بنت. الصفحة كانت بتقول «امتحانات
   * دخلتها»، «نجحت فيها»، «لسه مدخلتش» — التلاتة بيتقروا لولد بس (للبنت:
   * «دخلتيها»، «نجحتي»، «مدخلتيش»). بدالهم فعل مبني للمجهول عن الامتحان
   * نفسه («اتقدّم»، «اتعدّى»)، وـك على اسم («درجاتك»، «محاولاتك»)، وجملة
   * اسمية. و«ناجح» مش هنا كمان: صفة مذكّر بتتقري وصف للطالب، فالبادچ
   * «اتعدّى» — فعل ماضي للامتحان، والمخاطَب منه «عدّيت» فمايتلخبطش.
   */
  results: {
    eyebrow: '03 / نتائجي',
    title: 'نتائجي',
    subtitle: 'درجة كل امتحان، ومراجعة إجاباته، وشكل مستواك مع الوقت.',
    statQuizzes: 'امتحانات اتقدّمت',
    statAttempts: 'عدد محاولاتك',
    statAverage: 'متوسط درجاتك',
    statBest: 'أعلى درجة',
    statPassed: 'امتحانات اتعدّت',
    /** The stat tiles show this instead of a number when nothing is graded. */
    noneYet: 'لسه',
    /**
     * Where the AVERAGE sits, under the gauge — and it is not a verdict: every
     * exam carries its own pass mark, and the per-exam cards below state each
     * real one. These name the average's place against the platform's default
     * line, so the low one is a place on a road, never «راسب».
     */
    bandHigh: 'مستوى امتياز',
    bandPass: 'فوق خط النجاح',
    bandLow: 'لسه في الطريق',
    /**
     * The hero's one sentence, picked from the numbers (`resultsMood` in
     * `lib/results-view.ts`). A low average gets the way forward, not a
     * judgement — «البداية مش مقياس» — because a student who opens this page
     * after a bad sitting is the one most likely to close it for good.
     */
    moodFirst: 'أول درجة اتسجّلت، ومن هنا الخط بيبدأ.',
    moodRising: 'الدرجات طالعة لفوق: من {first}% لحد {last}%. المجهود باين.',
    moodHigh: 'متوسط امتياز، والمذاكرة باينة في كل درجة.',
    moodAllPassed: 'كل الامتحانات اللي اتقدّمت اتعدّت — {passed} من {total}.',
    moodPass: 'فوق خط النجاح، وكل امتحان جاي فرصة المتوسط يعلى أكتر.',
    moodLow: 'البداية مش مقياس. مراجعة الإجابات أقصر طريق لدرجة أعلى في الامتحان الجاي.',
    /**
     * Only while an essay is still with the instructor. `gradeAttempt` counts
     * an unmarked essay as zero, so the average above is LOW until it is
     * marked — said here, or a midterm half-marked reads as a collapse.
     */
    pendingNote: 'فيه ورقة لسه بتتصحّح، والمتوسط هيتحدّث أول ما تتصحّح.',
    trendTitle: 'درجاتك مع الوقت',
    /**
     * The chart's caption. `{count}` attempts, from `{first}`% to `{last}`% —
     * a sighted student reads the shape, everyone else gets the same fact as
     * a sentence, and the per-attempt list under it (`trendPoint`).
     */
    trendSummary: 'رسم بياني لـ{count} محاولة، من {first}% لحد {last}%.',
    /** One attempt is a point, not a line — said instead of `trendSummary`. */
    trendSummaryOne: 'محاولة واحدة لحد دلوقتي، درجتها {score}%.',
    trendSingle: 'الامتحان الجاي هيرسم الاتجاه.',
    /** Drawn as a dashed rule across the chart, and named in its legend. */
    trendPassLine: 'خط النجاح',
    /**
     * The chart's legend. Pass/fail is drawn as filled-vs-hollow rather than
     * as a second hue — green-vs-orange measures ΔE 6.3 under protanopia — so
     * these strings ARE the encoding's other half, not decoration. Both are
     * about the ATTEMPT (feminine, third person): «عدّت» / «ماعدّتش». The
     * second person would be «عدّيت» — which is exactly the form avoided.
     */
    trendLegendPassed: 'محاولة عدّت',
    trendLegendFailed: 'محاولة ماعدّتش',
    trendLegendPending: 'لسه بتتصحّح',
    /** One line per attempt in the chart's screen-reader list. */
    trendPoint: '{title}: {score}%، {verdict}، {date}',
    quizzesTitle: 'كل امتحان على حدة',
    best: 'أعلى درجة',
    latest: 'آخر محاولة',
    attemptsUsed: 'محاولاتك',
    /** `{used}` of `{max}`, e.g. "٢ من ٣". */
    attemptsOf: '{used} من {max}',
    attemptsUnlimited: 'من غير حد',
    /** The card's badge. A verb about the EXAM, not an adjective about the student. */
    verdictPassed: 'اتعدّى',
    /** Beside `verdictPassed`, from `DISTINCTION_PERCENT` up — the same line «امتياز» on the dashboard uses. */
    verdictExcellent: 'امتياز',
    /** The latest sitting against the one before it — the arrow's words, for a screen reader. */
    deltaUp: 'أعلى بـ{n}% من المحاولة اللي قبلها',
    deltaDown: 'أقل بـ{n}% من المحاولة اللي قبلها',
    deltaSame: 'نفس درجة المحاولة اللي قبلها',
    /** The card's footer: when it was sat. */
    submittedOn: 'اتقدّم {date}',
    /** …or that the improvement sitting is still there to take. */
    improveOpen: 'امتحان التحسين متاح',
    /** A course group's header, when the student has sat exams in more than one. */
    groupCount: '{count} امتحان',
    groupPassed: 'اتعدّى منهم {passed}',
    emptyTitle: 'لسه مفيش امتحانات هنا',
    emptyBody: 'كل درس وراه امتحان قصير. أول ما واحد يخلص، درجتك ومراجعة إجاباتك هيبانوا هنا.',
    emptyCta: 'مسارك',
    /** The empty state's three steps — nouns, so nobody is told «ذاكر». */
    emptyStep1: 'مذاكرة الدرس',
    emptyStep2: 'امتحان قصير بعده',
    emptyStep3: 'الدرجة والمراجعة هنا',
    // ── the 2026-11 board ─────────────────────────────────────────────────
    /** Inside the hero's ring, under the average. */
    ringLabel: 'المتوسط',
    /** The hero's small bar chart: one bar per sitting, oldest first. */
    barsTitle: 'درجاتك بالترتيب',
    /** The bars' one sentence for a screen reader — the drawing is hidden. */
    barsLabel: 'درجات آخر {count} محاولات: {scores}',
    /** The highlighted card for an exam whose improvement sitting is still unused. */
    improveTitle: 'فرصة تحسين',
    improveBadge: 'محاولة تانية متاحة',
    /** Every exam, as a row. */
    allExamsTitle: 'كل الامتحانات',
    /** The filter chips. Nouns about the EXAM, never verbs about the student. */
    filterLabel: 'فلترة الامتحانات',
    filterAll: 'الكل',
    filterPassed: 'اتعدّت',
    filterFailed: 'محتاجة مراجعة',
    filterPending: 'بتتصحّح',
    /** The row's quiet button; its accessible name is `reviewRowLabel`. */
    reviewShort: 'مراجعة',
    reviewRowLabel: 'مراجعة الإجابات: {title}',
    /** On a two-sitting row, after the verdict. */
    latestShort: 'آخر محاولة {score}%',
  },

  /** Slice 3 — `/profile`. */
  profile: {
    eyebrow: '04 / بروفايلي',
    title: 'بروفايلي',
    subtitle: 'بياناتك، اللي حصّلته، والأجهزة اللي حسابك مفتوح عليها.',
    // ── the photo ──────────────────────────────────────────────────────
    photoTitle: 'صورتك',
    photoHint: 'PNG أو JPG، لحد ٢ ميجا. هنقصّها مربّعة تلقائيًا.',
    photoChange: 'تغيير صورتك',
    photoUploading: 'بنرفع الصورة…',
    photoDone: 'اتغيّرت صورتك',
    photoFailed: 'مقدرناش نرفع الصورة. نجرّب صورة تانية.',
    photoTooLarge: 'الصورة أكبر من ٢ ميجا. صغّرها وجرّب تاني.',
    /** نفس السبب اللي في `homework.badType` — وعدّ الصيغ هنا كان بيوقع
     *  في نفس الفخ: مستخدم الآيفون بيرفع صورة وبيتقاله إنها مش صورة. */
    photoWrongType: 'ده مش ملف صورة. جرّب صورة تانية.',
    // ── identity ───────────────────────────────────────────────────────
    fieldPhone: 'رقم الموبايل',
    fieldSchool: 'المدرسة',
    fieldGovernorate: 'المحافظة',
    fieldYear: 'الصف',
    fieldNotSet: 'مش متسجّل',
    /**
     * The way OUT of this panel. Every value above it is read-only, and until
     * this link existed there was no route from here to changing any of them —
     * `/settings/section` asked for the year alone and nothing linked to it
     * from this page at all. «مش متسجّل» in a row nobody can fill in is the
     * worst version of that.
     */
    fieldsEdit: 'عدّل بياناتك',
    // ── totals ─────────────────────────────────────────────────────────
    earnedTitle: 'اللي حصّلته',
    statLessons: 'دروس خلصتها',
    statWatchTime: 'وقت المذاكرة',
    statQuizzesPassed: 'امتحانات نجحت فيها',
    statAverage: 'متوسط درجاتك',
    noneYet: 'لسه',
    // ── activity ───────────────────────────────────────────────────────
    activityTitle: 'سجل نشاطك',
    activitySubtitle: 'كل حاجة عملتها، بالترتيب.',
    activityEmpty: 'أول ما درس يتفتح أو امتحان يتقدّم، الحركة بتبان هنا.',
    activityMore: 'أقدم',
    activityLoading: 'بنجيب…',
    activityFailed: 'مقدرناش نجيب باقي السجل. نحاول تاني.',
    /** `{duration}` is already formatted, e.g. "١٢ دقيقة". */
    activityWatched: 'شُفت الدرس لمدة {duration}',
    activityCompleted: 'الدرس خلص',
    /** How a lesson was completed, appended to `activityCompleted`. */
    activityViaAuto: 'تلقائيًا',
    activityViaManual: 'بنفسك',
    activityViaDwell: 'بعد قراية الدرس',
    /** `{score}` is a percentage. */
    activityQuiz: 'امتحان بدرجة {score}%',
    activityAttemptNo: 'المحاولة {n}',
    /** Under «تغيير كلمة السر» on `/profile`, only where «نسيت كلمة السر» is
     *  open on the stack. The form's own sentences are `adminAccount.password`
     *  — none of them names who is changing it. */
    forgotCurrent: 'كلمة السر الحالية مش في البال؟ نبعتلك كود على الواتساب',
    // ── charts (added; nothing above renamed) ────────────────────────────
    chartsTitle: 'أرقامك',
    chartsSubtitle: 'درجاتك في كل اختبار خلّصته، ومسارها مع الوقت.',
    scoresTitle: 'درجاتك في كل اختبار',
    scoresBest: 'أحسن محاولة',
    /** Screen-reader text for one bar. `{quiz}` and `{percent}` are filled in. */
    scoresBarLabel: '{quiz}: {percent}٪',
    chartsEmpty: 'أول اختبار يخلص هتلاقي درجتك هنا مرسومة.',
  },

  /** Slice 4 — in-app notifications. */
  notifications: {
    eyebrow: '05 / الإشعارات',
    title: 'الإشعارات',
    subtitle: 'كل حاجة حصلت في حسابك وتستاهل المعرفة.',
    /** `aria-label` on the bell. `{n}` is the unread count. */
    bell: 'الإشعارات',
    bellWithUnread: 'الإشعارات — {n} جديدة',
    panelTitle: 'الإشعارات',
    /** The pill beside the panel's title — «٣ جديدة». */
    panelUnread: '{n} جديدة',
    /** «كله مقري» — the same pill when nothing is waiting. */
    panelAllRead: 'كله مقري',
    /** Day groups inside the panel. */
    groupToday: 'النهارده',
    groupYesterday: 'امبارح',
    groupEarlier: 'قبل كده',
    /** The panel footer — wider than the bare «الكل» the full page's own
     *  header link keeps. */
    seeAllLong: 'كل الإشعارات',
    markAllRead: 'علّم الكل كمقروء',
    markingAll: 'بنعلّم…',
    seeAll: 'الكل',
    empty: 'مفيش إشعارات لسه.',
    emptyHint: 'أول ما تتصحّح لك ورقة أو يتردّ على تظلّم، هتلاقيه هنا.',
    more: 'أقدم',
    loading: 'بنجيب…',
    failed: 'مقدرناش نجيب الإشعارات. نحاول تاني.',
    // ── the three kinds ────────────────────────────────────────────────
    /** `{score}` is a percentage. */
    quizGraded: 'اتصحّحت ورقتك — الدرجة {score}%',
    quizGradedPassed: 'نجحت',
    /** Same word, same reason, as `quiz.failed` — a notification that told a
     *  student to sit the quiz again was pointing at a door that is not there. */
    quizGradedFailed: 'محتاجة مراجعة',
    /**
     * نفس الـ kind، بس الورقة نُصّها لسه مقالي متصحّحش.
     *
     * الإشعار ده بيتبعت لحظة التسليم، فـ«اتصحّحت ورقتك — الدرجة ٤٨٪» عن
     * امتحان مفيش حد فتح نُصّه لسه بتكدب مرتين: بتقول اتصحّحت، وبتدّي رقم
     * مش نهائي. دي الصيغة الصح للحالة دي — وأول ما مهندس أيمن يخلّص
     * التصحيح بيتبعت إشعار تاني بـ`quizGraded` الأصلي ومعاه الدرجة
     * النهائية (`ManualGradingService.grade`).
     */
    quizGradedPartial: 'سلّمت الامتحان — الاختياري اتصحّح',
    /** `{marks}` بالدرجات، مش بالنسبة المئوية: «باقي ٥٠ درجة» جملة الطالب
     *  فاهمها من غير ما يحسب، و«باقي ٥٠٪» مش نفس المعنى على ورقة مقامها
     *  اتغيّر. */
    quizGradedPartialDetail: 'باقي {marks} درجة عند مهندس أيمن',
    extraAttempt: 'المدرّس دّالك محاولة زيادة في الامتحان ده',
    /** المساعد — the instructor answered a conversation this student opened.
     *  Carries no lesson, which is why `EmitInput` stopped requiring one. */
    conversationReply: 'مهندس أيمن ردّ على سؤالك',
    /**
     * The two ADMIN kinds. Same feed, same bell, same «علّم الكل كمقروء» — a
     * separate staff inbox would have been a second thing to check, and the
     * whole point is that there is one place a waiting decision shows up.
     *
     * `{name}` is the student, resolved at read time. It can be empty for an
     * account deleted since — the sentence still reads, which is why the name
     * is at the end rather than in the middle.
     */
    paymentSubmitted: 'اشتراك جديد مستني مراجعة — {name}',
    bookOrderPlaced: 'طلب كتاب جديد مدفوع — {name}',
    /** The subtitle on a `book_order_placed` row — the queue it belongs to. */
    bookOrderQueue: 'طلبات الكتب',
    /** A third admin kind, same discipline as the two above — `{name}` is the
     *  student, resolved at read time. No person-noun («طالب»/«طالبة») in the
     *  sentence itself, same rule `outreach/compose.ts` enforces on
     *  student-facing copy: the name alone carries the identity. */
    assistantQuestionReceived: 'سؤال جديد مستني رد — {name}',
    /** The subtitle on an `assistant_question_received` row. */
    assistantQuestionQueue: 'صندوق الوارد',
    /*
     * الكتاب الورقي — الطالب. تلات لحظات كانت بتحصل من غير ما حد يقوله.
     *
     * `{book}` هو اسم الكتاب، بيتقرا وقت العرض من أول سطر في الطلب. لو الطلب
     * اتفضى من سطوره بيبقى فاضي — عشان كده الاسم في الآخر، الجملة تفضل مقروءة.
     */
    /**
     * `{book}` — the title. `{days}` — 3 for القاهرة/الجيزة, 4 everywhere else,
     * resolved at read time off the ORDER's governorate (see
     * `NEXT_DAY_GOVERNORATES`), never stored on the notification.
     *
     * This is the ONE place the platform promises a delivery date, and it is
     * counted from the day the courier actually took the parcel. The order
     * confirmation deliberately promises nothing — see `books.bookOrder.success`
     * for why a clock started at payment time is a clock that is already late.
     */
    bookOrderShipped: 'كتابك اتشحن — {book}',
    /** The second line on the card. Split from the title so the row reads at a
     *  glance and the date is there for the reader who stops on it. */
    // No «بيك»: it is «بيكي» to a girl, and the call needs no object.
    bookOrderShippedDetail: 'هيوصلك خلال {days} أيام عمل، والمندوب هيتصل قبل ما يوصل.',
    /** «في الطباعة». No date and no estimate — the run comes back when it
     *  comes back. The detail line says what happens next instead. */
    bookOrderPrinting: 'كتابك في الطباعة — {book}',
    bookOrderPrintingDetail: 'الدفع اتأكد، وأول ما يتسلّم لشركة الشحن هتوصل رسالة.',
    bookOrderDelivered: 'الكتاب وصلك — {book}',
    /** The reason follows on the card, verbatim, exactly as with a rejected
     *  payment. This line is only the lead-in. */
    bookOrderRejected: 'طلب الكتاب اترفض — {book}',
    /** The subtitle on all three: where pressing the row lands you. */
    bookOrderMineQueue: 'كتبي',
    /** The live stream's toast, when the tab is open. */
    liveOpen: 'افتح',
    /**
     * «رسايل م. أيمن» — he wrote FIRST.
     *
     * A LEAD-IN, not the message. The message itself is in the conversation,
     * where the student can answer it; a notification that repeated the body
     * would be a second copy of a sent message, free to disagree with the
     * first, and would let a student read it without ever landing on the reply
     * box — which is the whole point of sending it as a chat message.
     *
     * The per-kind variants exist because "أيمن بعتلك رسالة" tells a student
     * nothing about whether it is worth opening now. `instructorMessage` is
     * the fallback for a row written by a build that knew a kind this one does
     * not.
     */
    instructorMessage: 'مهندس أيمن بعتلك رسالة',
    /**
     * The second line of the PUSH only — the in-app row has no body at all.
     * Says where to read it without repeating it, because the message itself
     * is read in the conversation where it can be answered.
     */
    instructorMessagePushDetail: 'افتح المنصة تقراها وترد عليه',
    // ── «خلي الموبايل ينبهني» — the student's push opt-in. ───────────────
    //
    // The wording sells the thing the student wants (not missing a lecture or
    // a quiz), not the mechanism. Nobody has ever enabled a notification
    // because they were told about Web Push.
    pushOptInTitle: 'خلي الموبايل ينبهك',
    pushOptInLead: 'يوصلك تنبيه على الموبايل أول ما م. أيمن يبعت حاجة أو ينزل محاضرة — من غير ما تفتح الموقع.',
    pushOptInButton: 'فعّل التنبيهات',
    pushOptInWorking: 'بيفعّل…',
    /** Shown ONLY on an explicit press, never by the silent mount-time repair.
     *  It names the server as the cause on purpose: the person pressing has
     *  done everything right and there is nothing else for them to try, so
     *  «حاول تاني» would be a lie. This sentence is what stopped Web Push
     *  from being dead in production without a single visible error. */
    pushNotConfigured: 'التنبيهات مش متظبطة على السيرفر لسه — مفاتيح الإرسال ناقصة.',
    instructorMessageQuizResult: 'مهندس أيمن شاف نتيجتك',
    instructorMessageQuizNudge: 'مهندس أيمن فاكرك بالكويز',
    instructorMessageLessonPraise: 'مهندس أيمن بعتلك كلمتين',
    instructorMessageWhatsappInvite: 'مهندس أيمن عازمك على جروب الواتساب',
    /** `{course}` is the course title. */
    paymentApproved: 'تم تفعيل اشتراكك في {course}',
    paymentRejected: 'محتاجين نراجع اشتراكك في {course}',
    /** `{course}` is the course title — the notification twin of the
     *  dashboard card's `subscriptionExpiresInDays`. `subtitle` on the
     *  entry already carries the exact date, so this stays a heads-up
     *  rather than repeating it. */
    subscriptionExpiringSoon: 'اشتراكك في {course} هيخلص قريب',
    /** `{course}` is the course title — an admin cancelled the subscription
     *  early and chose to show the reason. `detail` on the entry carries
     *  that reason itself. */
    subscriptionCancelled: 'اشتراكك في {course} اتلغى',
    /*
     * ── «مبروك، خلصت الكورس» ───────────────────────────────────────────
     *
     * «لو خلص ١٠٠٪ فرحة عليها بشكل حلو… وتهنّيه وتبعتله مسج عشان تشجّعه
     *  وتحسّسه إنه شاطر.»
     *
     * The twin of `dashboard.nextUp.wonTitle`, and NOT a duplicate of it. The
     * card congratulates whoever is looking at the dashboard; a course is
     * finished on the last lesson's player, and the tab usually closes from
     * there. These two strings are the half of the celebration that travels —
     * to the bell, to the feed, and to a push on a phone with nothing open.
     *
     * `{course}` is the title, resolved at read time. Written for either
     * reader, same rule as everything else student-facing: the pride is in
     * the FIRST person («أنا فخور»), which is a fact about him, and the
     * qualifier names the effort rather than the student, so there is no
     * adjective left to inflect. «إنت شاطر» is what the ask literally says
     * and it is exactly what cannot be written here.
     */
    courseCompleted: 'مبروك! خلصت {course}',
    /** The line under it. Same slot `paymentRejected` gives the admin's own
     *  reason — fixed copy here, because there is nothing per-student left to
     *  say except that this counted. It doubles as the push body. */
    courseCompletedDetail: 'قفلته من أوله لآخره، ودي مش حاجة بسيطة. أنا فخور بالمجهود ده.',
    /**
     * الواجب — the ADMIN's alert. `{name}` is the student, and the lecture is
     * the subtitle the card resolves for itself, so the sentence has to read
     * with the name alone.
     */
    homeworkSubmitted: 'واجب جديد من {name}',
    /** The line under it, and the push body: what he is being asked to do. */
    homeworkSubmittedDetail: 'الحل مستني مراجعة',
    /**
     * الواجب — the STUDENT's side, one sentence per verdict.
     *
     * `{lesson}` is the lecture. Neither line inflects for the reader: the
     * first is about the WORK («واجبك … اتقبل»), the second is a nominal
     * sentence, and «ابعت» in an imperative would address a boy — which is why
     * it says «فيه ملاحظات» and lets the card's own button carry the action.
     */
    homeworkAccepted: 'واجب {lesson} اتقبل ✅',
    homeworkAcceptedDetail: 'مهندس أيمن راجع الحل وكتب لك رد.',
    /** `{grade}` is a number out of 100, and this line is used only when there
     *  is one — «مقبول من غير درجة» is the ordinary case. */
    homeworkAcceptedGrade: 'الدرجة {grade} من 100',
    homeworkNeedsWork: 'واجب {lesson} فيه ملاحظات',
    homeworkNeedsWorkDetail: 'مهندس أيمن كتب لك رد، والواجب مفتوح تاني.',
    /**
     * «السؤال المقالي اليومي» — the answer has a mark on it. No teacher's name
     * in either line, so neither needs a tenant gate. `{mark}` and `{max}` are
     * numbers.
     */
    essayMarked: 'سؤالك المقالي اتصحّح ✅',
    essayMarkedDetail: 'الدرجة {mark} من {max} — والإجابة النموذجية جنبها.',
    essaySubtitle: 'السؤال المقالي اليومي',
    /**
     * لوحة الشرف — «اسمك عليها».
     *
     * الكِند الوحيد اللي الطالب مالوش أي طريقة تانية يعرف بيه: اللوحة صفحة
     * عامة مالوش سبب يفتحها، ومفيش حاجة على شاشاته بتتغيّر لما اسمه يتحط.
     *
     * ⚠️ الجملتين مابيخاطبوش الطالب بصيغة — «اسمك» مضاف لمخاطَب مش موصوف،
     * و«مبروك» مش فعل بيتصرّف. «إنت شاطر» هي اللي ممنوعة هنا بالظبط.
     *
     * `{rank}` كلمة زي «المركز الأول» مش رقم، عشان مايبقاش فيه رقم لاتيني
     * جوّه سطر عربي في صف الإشعار.
     */
    honorBoardListed: 'مبروك! اسمك على لوحة الشرف',
    /** السطر اللي تحته، وهو نفسه جسم الـpush. `{reason}` هو اللي المدرّس
     *  كتبه على الكارت — «الأول على الدفعة»، «انتظام كامل». */
    honorBoardListedDetail: '{rank} — {reason}',
    /**
     * «المحفظة». `{amount}` is whole pounds, Western digits. The student's
     * two rows name the money, not the person — the feed is theirs.
     */
    walletCreditedTopup: 'اتشحن {amount} جنيه في المحفظة',
    walletCreditedAdmin: 'اتضاف {amount} جنيه للمحفظة',
    walletCreditedRefund: 'رجع {amount} جنيه للمحفظة',
    walletCreditedReferral: 'مكافأة دعوة: نزل {amount} جنيه في المحفظة',
    walletTopupRejected: 'طلب شحن المحفظة ({amount} جنيه) مااتقبلش',
    /** ADMIN — `{name}` at the end, same reason as `paymentSubmitted`. */
    walletTopupSubmitted: 'طلب شحن محفظة بـ{amount} جنيه — {name}',
    walletQueue: 'طلبات الشحن',
    /** ADMIN — «يوتيوب». About the video, never to the reader. */
    youtubeNewVideo: 'نزل فيديو جديد على القناة: {title}',
    youtubeNewVideoNoTitle: 'نزل فيديو جديد على القناة',
    youtubeNewVideoSubtitle: 'العنوان والوصف والتاجز مستنيين يتظبطوا',
    /**
     * ADMIN — «فيديوهات كتير من حساب واحد». About the ACCOUNT, never a
     * gendered verb for the student: the platform never asks boy or girl.
     */
    videoKeyBurst: '{name}: {count} فيديو اتفتحوا من الحساب ده النهارده',
    videoKeyBurstNoName: 'حساب طالب',
    videoKeyBurstSubtitle: 'عدد مش طبيعي — ممكن يكون حد بيحاول ينزّل المحاضرات',
    walletSubtitle: 'المحفظة',
    /*
     * ADMIN, push only — «لوحة التحكم على الموبايل» (`adminMobile`). None of
     * these is a feed row: each says something about the platform right now,
     * and a row read the next morning would be stale. Worded about the thing,
     * never to the reader — a teacher may be a man or a woman.
     *
     * The night summary is one line built from three parts, joined with « · »
     * by `daily-summary.ts`. Whole pounds, Western digits. It lands at
     * midnight, about the day that just closed — hence «اليوم», not
     * «النهارده», which at 00:00 already means the new one.
     */
    dailySummaryTitle: 'ملخص اليوم',
    /** `{n}` paid subscriptions, split into first-timers and renewals. */
    dailySummarySubs: '{n} اشتراك ({fresh} جديد، {renewal} تجديد)',
    dailySummaryNoSubs: 'مفيش اشتراكات اليوم ده',
    /** `{amount}` — the finance screen's own «الصافي» for that day. */
    dailySummaryNet: 'الصافي {amount} جنيه',
    dailySummaryPending: '{n} طلب مستني مراجعة',
    dailySummaryNothingPending: 'مفيش طلبات مستنية',
    whatsappDown: 'الواتساب فصل',
    whatsappDownDetail: 'الرسايل مش هتتبعت لحد ما الرقم يترابط تاني.',
    whatsappBack: 'الواتساب رجع يشتغل',
    whatsappBackDetail: 'الرقم مترابط والرسايل بتتبعت تاني.',
    /** `{lesson}` — the lecture whose upload gave up for good. */
    videoFailed: 'رفع فيديو فشل — {lesson}',
    videoFailedDetail: 'اتجرّب أكتر من مرة ومنفعش، والسبب مكتوب في صفحة الفيديوهات.',
    /**
     * ADMIN — «الإجابة الصح غالبًا متسجّلة غلط». `{quiz}` is the lecture the
     * quiz sits on. Worded about the QUESTION, never to the reader: a teacher
     * may be a man or a woman, and nothing here needs a verb aimed at either.
     */
    suspectKey: 'الإجابة الصح غالبًا متسجّلة غلط — {quiz}',
    /** Same sentence without the quiz, for an alert whose quiz is gone. */
    suspectKeyNoQuiz: 'الإجابة الصح غالبًا متسجّلة غلط',
    /** The line under it: the evidence, then the key it contradicts. */
    suspectKeyDetail: '{picks} من {answers} اختاروا «{picked}»، والمتسجّل صح «{key}»',
    /** Relative time, e.g. "من ٣ ساعات" — `{value}` is already formatted. */
    ago: 'من {value}',
  },
  enrollment: {
    enroll: 'الاشتراك في الكورس',
    enrolled: 'إنت في الكورس',
    enrolling: 'بنشتركك…',
    startCourse: 'نبدأ الكورس',
  },
  /**
   * المساعد — the guided assistant widget and the inbox it feeds.
   *
   * `script` and `choices` are not ordinary copy blocks: their KEYS are the
   * node ids and choice ids of `assistant/script.ts`, and that file types
   * itself against `keyof typeof copy.assistant.script`. So a node with no
   * Arabic text, or Arabic text with no node, is a COMPILE error rather than
   * an empty bubble in production. Adding a branch means editing both, always,
   * in the same commit.
   */
  assistant: {
    // ── the launcher and the panel chrome ──────────────────────────────
    /** `aria-label` on the floating button. */
    open: 'فتح المساعد',
    openWithReply: 'فتح المساعد — فيه رد جديد',
    close: 'قفل المساعد',
    title: 'مساعد المنصة',
    subtitle: 'الرسالة بتوصل لأيمن نفسه، والرد بيرجع هنا ومعاه إشعار.',
    /**
     * The two WhatsApp links in the panel's footer, on every screen of the
     * guide. «القناة» first: it is the one that reaches the student again
     * tomorrow without anybody typing a reply.
     */
    whatsapp: {
      channel: 'قناة الواتساب',
      chat: 'التواصل على واتساب',
    },

    /* ── the open chat ──────────────────────────────────────────────────
     *
     * ⚠️ Every string here is read by somebody whose gender the platform has
     * never asked for — see the rule at the top of `copy/outreach.ts`. Nothing
     * below is an imperative: «كتابة» not «اكتب», «إرسال» not «ابعت», and the
     * first person («أقدر», «أوصّلك») wherever a sentence is about what
     * المساعد does rather than about what the reader should.
     */
    ai: {
      /** The empty state, above the starter chips. */
      lead: 'اسأل أي حاجة عن المنصة أو عن المادة، بالعامية عادي.',
      /** Four openers, so nobody faces an empty box with a blinking line in it. */
      starters: [
        'الكورسات المفتوحة دلوقتي إيه؟',
        'إزاي أشترك في كورس؟',
        'الامتحانات شكلها إيه؟',
        'يعني إيه متغيّر في البرمجة؟',
      ],
      placeholder: 'سؤالك هنا…',
      send: 'إرسال',
      /** On the button while an answer is still arriving. */
      stop: 'إيقاف',
      /** Under the robot while it is still thinking and no text has arrived yet. */
      thinking: 'بيفكّر…',
      you: 'إنت',
      bot: 'مساعد المنصة',
      /** Wipes the transcript. It was never stored anywhere, so this is the whole delete. */
      clear: 'محادثة جديدة',
      /**
       * Under the composer, once and quietly.
       *
       * It is one sentence and it says the two things that matter: the replies
       * are automatic, and a person is one tap away. A student who believes
       * they are typing to أيمن and gets a machine's answer has been misled by
       * the product, not by the machine.
       */
      disclaimer: 'ردود آلية من كلام المنصة نفسها. ولو مش كفاية، م. أيمن تحت.',
      /** No written answer was close enough to be worth saying. */
      unknown: 'السؤال ده مش لاقي ليه إجابة مظبوطة عندي، ومش عايز أخمّن.',
      /** A safety decline. Deliberately not routed to the inbox — see the service. */
      refused: 'ده مش حاجة أقدر أساعد فيها. أنا هنا للمنصة وللمادة نفسها.',
      /**
       * The exam lock, and the ONE thing المساعد says while a paper is open.
       *
       * The model is not called at all on this path — see the controller — so
       * this string is the entire answer to every question asked during a
       * sitting, whatever it was. It says the rule and the reason in one line,
       * and it does NOT accuse: the overwhelming majority of the people who
       * see it opened the panel out of habit, not to cheat.
       *
       * «مقفول» about the assistant, not about the student. Nothing here is
       * second person, so nothing here has a gender.
       */
      duringExam:
        'المساعد مقفول أثناء الامتحان — ده جزء من إن الدرجة تبقى بجد. أول ما الامتحان يتسلّم، أنا هنا.',
      failed: 'حصلت مشكلة في الرد. تحاول تاني بعد شوية.',
      tooMany: 'أسئلة كتير في وقت قصير. شوية ونكمّل.',
      /* ── the card that goes up when المساعد says «ده لأيمن» ────────── */
      escalateTitle: 'السؤال ده محتاج أيمن',
      escalateBody: 'أوصّله ليه بالسؤال زي ما هو، والرد بيرجع هنا ومعاه إشعار.',
      escalateAction: 'إرسال السؤال لأيمن',

      /* ── التحويل بيحصل لوحده ──────────────────────────────────────────
       *
       * المساعد مش بيستأذن. أول ما يقف، السؤال بيروح لم. أيمن، والكارت اللي
       * تحت الرد بيقول حصل إيه — مش بيسأل «تحب أبعته؟».
       *
       * ⚠️ Every string here is read by somebody whose gender the platform has
       * never asked for, exactly like the rest of this block: «بنوصّل» and
       * «راحت» state what the platform did, and not one of them is an
       * imperative or a second-person pronoun.
       */
      /** While the thread is being opened. One frame to a second. */
      handoffSending: 'بنوصّل السؤال لم. أيمن…',
      /** It landed — the words المساعد promised, kept. */
      handoffSentTitle: 'الرسالة راحت لم. أيمن',
      handoffSentBody:
        'هو اللي هيرد، والرد بيوصل هنا ومعاه إشعار. والصفحة ممكن تتقفل عادي.',
      handoffOpenThread: 'فتح المحادثة',
      /**
       * A guest, and the ONE thing the platform cannot supply on their behalf.
       *
       * Not an error and not a refusal: the question is ready to go, and it
       * needs somewhere for the answer to come back to. «الرد» is the subject
       * of the second sentence, so nothing here inflects.
       */
      handoffIdentityTitle: 'ناقص حاجة واحدة',
      handoffIdentityBody: 'الاسم ورقم الواتساب، عشان رد م. أيمن يلاقي طريقه.',
      /** The send genuinely failed — a 429, the open-thread limit, no network. */
      handoffFailedTitle: 'مقدرناش نوصّل السؤال',
      handoffFailedBody: 'السؤال لسه موجود. نجرب نبعته من هنا تاني.',

      /* ── الزراير اللي تحت الرد ────────────────────────────────────────
       *
       * «لو حد سأله على حاجة يقدر يبعتله زرار يروح للمكان اللي سأل عليه».
       *
       * An answer that ENDS in prose is an answer that ends with the student
       * still on the same screen. «الكتب في قسم الكتب» is true, and it is also
       * a small navigation puzzle handed to somebody who asked precisely
       * because they could not find it. So an answer may carry up to three
       * destinations, and the panel draws them as the thing they are.
       *
       * ⚠️ THE KEYS OF `actions` ARE THE DESTINATION IDS. `assistant/ask.ts`
       * types `AskActionId` as `keyof typeof copy.assistant.ai.actions` and
       * declares `ASK_ACTION_HREFS` as a total `Record` over it — exactly the
       * arrangement `assistant/script.ts` uses for nodes. So a label with no
       * route does not compile, a route with no label does not compile, and
       * the href a button carries is never a string a model wrote.
       *
       * The labels name a PLACE and never an action: «الكتب وأسعارها», not
       * «شوف الأسعار». Arabic imperatives inflect for gender, this platform
       * never asks a student which one they are, and a noun phrase is the one
       * form that is right for everybody. Same rule as the rest of the panel.
       */
      /** `aria-label` on the row of destinations under an answer. */
      actionsLabel: 'روابط تخص السؤال ده',
      actions: {
        /* ── الصفحات العامة، اللي زائر من غير حساب يقدر يفتحها ────────── */
        /** The public catalog — what is open, and what each course costs. */
        courses: 'الكورسات وأسعارها',
        /** The public shop. The one page that carries book prices. */
        books: 'الكتب وأسعارها',
        essentials: 'التأسيس',
        /* ── جوه المنصة، لطالب مسجّل دخول ─────────────────────────────── */
        dashboard: 'حسابي',
        library: 'كورساتي',
        path: 'مساري',
        results: 'نتائجي',
        foundations: 'دروس التأسيس',
        /** The same shop as «الكتب»، جوه الشِل — see `student-nav-items.ts`. */
        store: 'قسم الكتب',
        orders: 'طلبات الكتب',
        playground: 'تجربة الكود',
        profile: 'بياناتي',
        /* ── الدخول ───────────────────────────────────────────────────── */
        login: 'تسجيل الدخول',
        register: 'حساب جديد',
      },
    },

    /* ── كل اللي المساعد يعرفه ───────────────────────────────────────────
     *
     * The corpus, and the reason «إزاي أدخل المنصة؟» has an answer at all.
     *
     * ## Why this is not more nodes on the question tree
     *
     * The tree is a MENU, and a menu pays for every entry twice: once in the
     * button a student has to read past, and once in the depth it adds to
     * reaching anything else. Twenty-four buttons is not a better menu than
     * five, it is a worse one. But twenty-four FACTS is strictly better than
     * five for something that answers a typed question, because nobody reads
     * the list — they ask, and the right one is found for them.
     *
     * So the tree keeps the handful of questions worth pressing, and this
     * holds everything else المساعد is allowed to say. `assistant-knowledge.ts`
     * on the API side merges the two into one corpus.
     *
     * ## It is read by BOTH halves, which is why it is here and not in a prompt
     *
     * With a model configured, this is the grounding — the model rephrases
     * these facts into the student's own words and may not invent past them.
     * With no model (every fresh deployment, and CI), `matchKnowledge` returns
     * one of these verbatim. So every `a` below has to read as a finished
     * answer to a person, not as a note to a machine.
     *
     * ## ⚠️ Two rules, and the second one is the load-bearing one
     *
     * 1. NOTHING HERE MAY BE GENDERED. Every string is read by a student whose
     *    gender the platform never asked for — verbal nouns («دوسة على…»),
     *    nominal sentences, or the first person. Never «اضغط», never «هتلاقي».
     *    See the note at the top of `copy/outreach.ts`.
     *
     * 2. NOTHING HERE MAY BE A GUESS. Every answer below was checked against
     *    the code that implements it, and the one that was not — the old
     *    «نسيت كلمة السر» line, which described a reset flow this product does
     *    not have — is exactly why the rule is written down. A wrong answer
     *    here is worse than no answer: it is confident, it is in the
     *    platform's own voice, and it talks a stuck student out of asking the
     *    one person who could have helped.
     *
     * Prices, dates and offers are deliberately absent and must stay absent.
     * They change without anybody touching this repo, and both halves are
     * instructed to route them at أيمن instead.
     */
    knowledge: [
      // ── الحساب والدخول ──────────────────────────────────────────────
      {
        id: 'enter',
        q: 'إزاي أدخل المنصة وأعمل حساب؟',
        a: 'من زرار «حساب جديد»: الاسم، ورقم الموبايل، وكلمة سر — والإيميل اختياري. وبعدها شوية بيانات سريعة (المحافظة، المدرسة، السنة الدراسية، ورقم ولي الأمر) عشان المنصة تعرف تورّي كورسات سنتك بالظبط. الخطوة كلها بتاخد دقيقة.',
      },
      {
        id: 'loginHow',
        q: 'عندي حساب — أدخل إزاي؟',
        a: 'من صفحة الدخول: رقم الموبايل (أو الإيميل لو كان مضاف) وكلمة السر. والحساب بيفضل مفتوح حوالي تلات شهور، وبيتجدّد لوحده كل ما المنصة تتفتح.',
      },
      {
        id: 'loginIdentity',
        q: 'الدخول بالإيميل ولا بالرقم؟',
        a: 'رقم الموبايل هو أساس الحساب. الإيميل اختياري وقت التسجيل، ولو اتضاف بيشتغل في الدخول برضه.',
      },
      {
        id: 'emailNone',
        q: 'مش عندي إيميل — أقدر أسجّل؟',
        a: 'أيوة، عادي خالص. الإيميل اختياري بالكامل، والمنصة أصلاً مابتبعتش إيميلات — الرقم هو اللي بيتم الدخول بيه.',
      },
      {
        // Where `passwordReset` is on, `assistant-knowledge.ts` swaps this
        // answer for `passwordResetCopy.assistant.passwordLost`.
        id: 'passwordLost',
        q: 'نسيت كلمة السر',
        a: 'مفيش لينك استرجاع، لأن المنصة مابتبعتش إيميلات ولا رسايل. أيمن هو اللي بيرجّع كلمة السر — من زرار «أكلّم م. أيمن» تحت، أو على الواتساب. الاتنين بيوصلوا ليه.',
      },
      {
        id: 'profileEdit',
        q: 'أعدّل بياناتي',
        a: 'من صفحة «بروفايلي» بيتعدّل الاسم والرقم والمحافظة والمدرسة والسنة الدراسية. وللعلم: تغيير السنة بيغيّر الكورسات اللي المنصة بتعرضها.',
      },
      {
        id: 'devices',
        q: 'حسابي مفتوح على جهاز مش بتاعي',
        a: 'تقفيل جهاز أو تفضية مكان لجهاز جديد بيتم من عندنا، مش من الحساب — رسالة على الواتساب أو من زرار المحادثة تحت، والجهاز بيتقفل فورًا.',
      },
      {
        id: 'banned',
        q: 'حسابي موقوف',
        a: 'الإيقاف بيقفل الدخول، وصفحة الدخول بتوري السبب. ولو فيه غلط، رسالة لأيمن وهيتظبط.',
      },
      {
        id: 'parentPhone',
        q: 'ليه بتطلبوا رقم ولي الأمر؟',
        a: 'عشان نقدر نتواصل مع ولي الأمر عن المستوى لو احتاج. مابيتستعملش في أي حاجة تانية.',
      },
      {
        id: 'privacy',
        q: 'بياناتي بتروح فين؟',
        a: 'بياناتك محفوظة عند أيمن أبو العلا وبس، ومابتتباعش ولا بتتشارك مع حد. صفحة «سياسة الخصوصية» فيها بالظبط بنجمع إيه وليه.',
      },

      // ── الكورسات والمذاكرة ──────────────────────────────────────────
      {
        id: 'coursesWhere',
        q: 'الكورسات فين؟',
        a: 'صفحة «الكورسات» فيها كل الكورسات المنشورة مرتّبة بالصف والمسار، وكورساتك إنت بتيجي في الأول. وصفحة «مساري» بتوري الكورسات المفتوحة لك بالترتيب اللي هتتذاكر بيه.',
      },
      {
        id: 'startWhere',
        q: 'أبدأ منين؟',
        a: 'من صفحة «حسابي» — فيها كارت «نكمّل من مكانك» بيودّي على آخر درس وقفت عنده. ولو دي البداية خالص، مسار «التأسيس» هو نقطة البداية للي لسه مايعرفش حاجة عن البرمجة.',
      },
      {
        id: 'essentials',
        q: 'التأسيس ده إيه؟',
        a: 'مسار قصير قبل أول سطر كود: المصطلحات والأفكار اللي بتتكرر في أي لغة برمجة، كل واحد منهم في سطرين. اللي مش عارف حاجة عن البرمجة بيبدأ من هنا.',
      },
      {
        id: 'yearMatch',
        q: 'الكورس ده لسنتي ولا لأ؟',
        a: 'كل كورس متعلّم بصفّه ومساره، والقايمة بتترتّب على أساس السنة اللي في حسابك. ولو السنة في البروفايل مش مظبوطة، تعديلها بيغيّر اللي بيتعرض.',
      },
      {
        id: 'stream',
        q: 'عام ولا لغات؟',
        a: 'المنصة بتفرّق بين مدارس عام ومدارس لغات، والاختيار ده بيتحدد في بياناتك وبيتعدّل من البروفايل. وكل درس مكتوب عليه هو للمسارين ولا لواحد بس.',
      },
      {
        id: 'lessonLocked',
        q: 'الدرس مش بيفتح',
        a: 'الدروس كلها مفتوحة جوه الكورس — مفيش درس بيستنى اللي قبله. اللي بيقفل المحتوى حاجتين بس: إن الحساب يكون داخل، وإن الكورس يكون مفتوح لك. ولو الاتنين تمام والدرس لسه واقف، ده يستاهل رسالة لأيمن ومعاها اسم الدرس.',
      },
      {
        id: 'downloads',
        q: 'الملخصات والملفات فين؟',
        a: 'مع الدرس نفسه — كل درس معاه ملخّص مكتوب وملفات للتحميل. والمراجعات والملفات الكبيرة بتتنزل كمان على قناة الواتساب.',
      },
      {
        id: 'playground',
        q: 'تجربة الكود دي إيه؟',
        a: 'صفحة «تجربة الكود»: كود JavaScript وPython بيتكتب ويشتغل على طول في المتصفح، وصفحات HTML وCSS بتتشاف وهي بتتبني، ومعاها مكتبة أمثلة جاهزة. مافيش حاجة بتتحفظ ولا بتتصحّح — المكان ده للتجريب بس.',
      },

      // ── الامتحانات والنتايج ─────────────────────────────────────────
      {
        id: 'resultsWhere',
        q: 'نتايجي فين؟',
        a: 'صفحة «نتائجي» فيها كل امتحان اتدخل، الدرجة فيه، وشكل التحسّن مع الوقت. وصفحة «بروفايلي» فيها نفس الرسوم مع باقي البيانات.',
      },
      {
        id: 'gradeLate',
        q: 'امتحنت والدرجة لسه ماظهرتش',
        a: 'الأسئلة الاختيارية بتتصحّح لحظيًا. الأسئلة المقالية بيصحّحها أيمن بنفسه، فدي بتاخد وقت — وأول ما تتصحّح بيوصل إشعار.',
      },
      {
        id: 'examProblem',
        q: 'حصلت مشكلة في نص الامتحان',
        a: 'ده اللي محتاج أيمن نفسه: النت قطع، الصفحة قفلت، أو الوقت خلص بسبب مشكلة تقنية. رسالة ليه ومعاها اسم الدرس وإيه اللي حصل بالظبط.',
      },
      {
        id: 'notifications',
        q: 'الإشعارات بتوصل إمتى؟',
        a: 'صفحة «الإشعارات» فيها كل حاجة حصلت في الحساب: امتحان اتصحّح، رد من أيمن، أو جديد اتنزل.',
      },

      // ── تواصل ومشاكل ────────────────────────────────────────────────
      {
        id: 'whatsappChannel',
        q: 'قناة الواتساب فيها إيه؟',
        a: 'الملفات والمراجعات. وأول ما يتنزل درس جديد أو يتحدد ميعاد امتحان بيوصل عليها على طول. اللينك موجود تحت في المساعد.',
      },
      {
        id: 'install',
        q: 'فيه تطبيق للموبايل؟',
        a: 'مفيش تطبيق على المتاجر — المنصة بتشتغل من المتصفح عادي. وممكن تتضاف للشاشة الرئيسية من قايمة المتصفح، وساعتها بتفتح زي أي تطبيق.',
      },
      {
        id: 'slow',
        q: 'الصفحة بطيئة أو مش بتفتح',
        a: 'قفل الصفحة وفتحها تاني الأول — ده بيحل أغلب الحالات. ولو لسه، متصفح تاني أو شبكة تانية. ولو المشكلة مستمرة، رسالة لأيمن ومعاها اسم الصفحة.',
      },
      {
        id: 'whoIsAyman',
        q: 'مين أيمن أبو العلا؟',
        a: 'المهندس أيمن أبو العلا — مدرّس البرمجة وعلوم الحاسب للمرحلة الثانوية، ومهندس برمجيات شغّال في السوق من ٨ سنين. صفحة «عن المنصة» فيها التفاصيل.',
      },
    ] as const,

    /**
     * The `knowledge` ids that state a fact about the PERSON, not the product.
     *
     * Everything else in that array survives a name swap: «رسالة لأيمن وهيتظبط»
     * is a process, and it stays true with any instructor's name in it. This
     * one does not. «مهندس برمجيات شغّال في السوق من ٨ سنين» is a CV, and
     * swapping the name in front of it does not make it true — it publishes a
     * career a second instructor has not had, in the platform's own voice, to a
     * student who asked who was teaching them.
     *
     * So the entry is DROPPED rather than rewritten on any other stack, the
     * same way `aymanOnly()` drops his photograph instead of substituting
     * somebody else's. The corpus is not left silent by it: `platformFacts()`
     * in `assistant-knowledge.ts` answers «المنصة دي بتاعة إيه؟» and «أقدر
     * أكلّم حد؟» with the tenant's own name on every stack.
     *
     * ⚠️ A new entry that states a qualification, a number of years, a degree
     * or an address belongs on this list the day it is written.
     */
    knowledgePersonal: ['whoIsAyman'] as const,

    /**
     * The footer strip, on EVERY screen of the panel.
     *
     * «عايز يقدر يتواصل مع المهندس أيمن على طول» — and before this, «على طول»
     * was not true: reaching him meant opening the panel, walking two or three
     * stops into the tree, and finding a tinted row at the bottom of a menu.
     * A student who already knew they wanted a person had to answer four
     * questions they did not care about first.
     */
    contact: {
      lead: 'محتاج حد يرد بنفسه؟',
      ayman: 'أكلّم م. أيمن',
    },

    /** The transcript's label for what the visitor pressed. */
    youPicked: 'الاختيار',

    // ── node bodies. Keys ARE the node ids. ────────────────────────────
    script: {
      root: 'أهلاً وسهلاً! أنا هنا أجاوب على أكتر الأسئلة اللي بتتسأل. دي أكترهم:',

      courses: 'تمام. السؤال عن الكورسات في إيه بالظبط؟',
      coursesList: 'دي الكورسات المفتوحة دلوقتي:',
      courseInside:
        'كل كورس متقسّم وحدات، وكل وحدة فيها دروس فيديو ومعاها ملخّص مكتوب وملفات للتحميل. بعد كل درس فيه كويز قصير يقيس فهمك، وآخر كل وحدة امتحان شامل.',
      courseStart:
        'الكورس مالوش ميعاد بداية ثابت — أول ما الاشتراك يتم بيتفتح على طول، والمشي فيه بالسرعة اللي تريّح. اللي بيكون بميعاد هو المراجعات النهائية قبل الامتحانات، ودي بتتعلن على الصفحة الرئيسية وعلى واتساب.',

      join: 'الأسئلة اللي بتتسأل هنا:',
      joinAccount:
        'دوسة على إنشاء حساب، وبعدها الاسم والرقم والمحافظة والسنة الدراسية. الخطوة دي بتاخد دقيقة، وبعدها المنصة بتعرف تورّي مواد سنتك بالظبط بدل الدوران.',
      /* ── الاشتراك، خطوة خطوة ────────────────────────────────────────
       *
       * Three bodies, one step each, because the flow HAS three steps and a
       * student who stops reading after the first one still has to be able to
       * do it. See the chain's own note in `assistant/script.ts`.
       *
       * ⚠️ NO NUMBERS. Not the plan prices — they are on the course's own
       * cards, and an offer changes them without a deploy — and not the
       * Vodafone Cash number, which lives in site settings and is rendered
       * beside a copy button in the panel the student is already looking at.
       * A number typed here is a number that goes stale silently.
       *
       * The old single line said «هيتفتح على طول وهتلاقيه في لوحتك», which was
       * wrong twice: a PRICED course does not open on subscribing, it opens
       * when a human accepts the transfer — and «هتلاقي» is second person
       * masculine, addressing half the students the platform never asked about.
       */
      joinEnroll:
        'الاشتراك بيتم من صفحة الكورس نفسه: دوسة على «اشترك دلوقتي»، وبعدها اختيار الباقة — شهر، تلات شهور، سنة كاملة، أو ترم — وكل باقة سعرها مكتوب على الكارت بتاعها. الخطوة اللي بعدها الدفع.',
      joinPay:
        'الدفع إنستاباي. رقم التحويل بيبان في نفس الشاشة ومعاه زرار نسخ. وبعد التحويل بيتبعت حاجتين: رقم الموبايل اللي التحويل اتبعت منه، وصورة سكرين شوت من إنستاباي بتوضّح المبلغ والتاريخ. وآخر حاجة دوسة على «إرسال الطلب».',
      joinReview:
        'الطلب بيروح لأيمن، وهو بيراجع الصورة والرقم على كشف إنستاباي بإيده — مفيش تفعيل تلقائي هنا. وطول ما الطلب في المراجعة بيبان على صفحة الكورس إنه في مراجعة. أول ما يتقبل، الكورس بيتفتح على طول ويوصل إشعار. ولو طوّلت أكتر من المعقول، رسالة لأيمن وهو يراجعه.',
      joinPrice:
        'الأسعار والعروض بتتغيّر من فترة للتانية، فمش عايز أقولك رقم قديم. أحسن حاجة إني أوصّلك لأيمن يقولك السعر الحالي بالظبط.',

      /* ── الكتاب الورقي ───────────────────────────────────────────────
       *
       * «طمّنه» is the whole assignment for the two nodes below, and the way
       * to fail it is to be reassuring about a date. `books.mine.note*`
       * already worked this out for the same student on their dashboard —
       * «ساعات بيتأخر يوم أو اتنين، وده عادي» — and these say the same thing
       * in the same voice, because the student may well read both.
       *
       * The heavy demand is stated OUT LOUD and early. It is true, it is why
       * the wait is longer than the confirmation screen's «٢-٣ أيام» promised,
       * and hiding it turns a busy week into what looks like an order that got
       * lost.
       */
      books: 'الكتب الورقية بتتشحن لحد باب البيت. السؤال في إيه؟',
      bookOrderHow:
        'من صفحة «الكتب»: اختيار الكتب المطلوبة وتحديد العدد، وبعدين «كمّل الطلب» — بيانات الاستلام (الاسم، الرقم، المحافظة، والعنوان)، وبعدها نفس خطوة إنستاباي: تحويل المبلغ، ورقم الموبايل اللي التحويل اتبعت منه، وصورة التحويل. والشحن بيتحسب مرة واحدة على الطلب كله مهما كان عدد الكتب.',
      /**
       * ⚠️ THIS ANSWER USED TO SAY A THING IT CANNOT KNOW.
       *
       * It opened with «الكتاب في السكة وبيوصل خلال أيام» — a statement about
       * ONE student's order, made by a node that has no session, no order id
       * and no lookup. It is said to whoever walks the tree to it, and the
       * tree is on the public site, so it was also said to somebody whose
       * order is still `address_only` (the address form was filled in and the
       * money never sent) or `rejected`. Told «it is on its way», they wait
       * for a book nobody is shipping, and the platform is the thing that
       * misled them.
       *
       * What survives is everything the module genuinely knows: where the
       * real state is written, and what is true of the SHOP rather than of
       * their order. «طمّنه إن في ضغط على الكتب» is the instructor's own ask
       * and it is kept word for word in spirit — the heavy demand is real, it
       * is why a wait runs past the confirmation screen's «٢-٣ أيام», and
       * saying it out loud is what turns a busy week into something other than
       * a lost order. Reassurance about the situation, never about a delivery
       * this cannot see.
       *
       * The statuses named are the five `/store/orders` actually renders, in
       * its own words — see `books.mine.status*`. Naming them is what makes
       * «الصفحة بتوري» a usable instruction instead of a deflection.
       */
      bookNotArrived:
        'صفحة «طلبات الكتب» بتوري كل طلب هو فين بالظبط — لسه مكمّلش، ولا بنجهّزه، ولا في الطريق، ولا وصل — ودي أدق حاجة عن الطلب ده، لأنها بتتحدّث مع كل خطوة. ونقولها بصراحة: الطلب على الكتب كتير جداً دلوقتي، فساعات بيتأخر يوم أو اتنين عن المتوقع — وده عادي وملوش لزوم قلق. ولو الصفحة بتقول إنه في الطريق وعدّت الأيام، أوصّل السؤال لأيمن على طول.',
      /*
       * The one answer on this branch that names no day, on purpose.
       *
       * Delivery is a courier's schedule, not the platform's, so a date here
       * would be a guess wearing the platform's voice. What IS the platform's
       * to promise is the phone call the day before — which is the answer to
       * what the question is really asking.
       */
      bookWhenExactly:
        'مش هقول يوم بالظبط، عشان التوصيل مع شركة شحن ومش هينفع أضمن ميعاد. اللي مضمون إن حد بيتواصل قبل التوصيل بيوم، فمحدش محتاج يقعد مستني ورا الباب. ولو عدّت الأيام ومحدش اتواصل، أوصّل السؤال لأيمن على طول.',

      study: 'السؤال في إيه؟',
      studyQuizzes:
        'الكويزات القصيرة اختيار من متعدد وصح وغلط، وبتتصحّح لحظياً وتشوف نتيجتك على طول. الامتحانات الشاملة ممكن يكون فيها أسئلة مقالية بيصحّحها أيمن بنفسه، ودي بتاخد وقت — وهيوصلك إشعار أول ما تتصحّح.',
      studyRetake:
        'كل كويز ليه محاولة واحدة بس، ودرجتها بتتسجّل وبتفضل. الاستثناء الوحيد هو الامتحان النهائي بتاع الكورس: بعده فيه امتحان تحسين مرة واحدة بأسئلة مختلفة، وأعلى درجة في الاتنين هي اللي بتتحسب — يعني التحسين مش بيضيّع درجة. ولو حصلت مشكلة تقنية في نص الامتحان، رسالة لأيمن.',
      studyProgress:
        'كل درس بيخلص بيتسجّل لوحده من غير أي حاجة، ولوحتك بتوريك نسبة كل كورس وآخر درس اتفتح عشان الكمالة تبقى من نفس المكان.',

      account: 'المشكلة في إيه؟',
      /**
       * ⚠️ THIS ANSWER USED TO DESCRIBE A FLOW THAT DOES NOT EXIST.
       *
       * It said: «دوسة على "نسيت كلمة السر" وكتابة الإيميل، وهيوصلك لينك
       * تتغيّر منه» — a button that is on no page in this app, and an email
       * from a product that sends none. `auth.config.ts` states it outright
       * next to the disabled OTP plugin: "a student who forgets their password
       * currently has none". `auth.fields.emailOptionalHint` says the same
       * thing to the student on the form itself — «المنصة مابتبعتش إيميلات».
       *
       * The cost of a wrong answer here is the worst on this surface: a
       * student locked out of their account is told to go and wait for a
       * message, so they wait instead of asking, and the one thing that could
       * actually help them is the thing the answer talked them out of.
       *
       * So it says what is true, and the node escalates.
       *
       * It is STILL the truth on a stack where `passwordReset` is off, which
       * is why it stays. Where it is on («نسيت كلمة السر؟» on /login, a code
       * on WhatsApp — `modules/password-reset`), `assistant-knowledge.ts`
       * answers with `passwordResetCopy.assistant.accountPassword` instead.
       * Better Auth's `/phone-number/reset-password` is still closed; that is
       * not the flow.
       */
      accountPassword:
        'مفيش لينك «نسيت كلمة السر» في المنصة، لأن المنصة مابتبعتش إيميلات ولا رسايل. والطريق اللي بيشتغل فعلاً خطوتين: رسالة لأيمن من هنا أو على الواتساب فيها الاسم ورقم الموبايل بتاع الحساب، وهو بيظبّط كلمة السر ويبعتها — وبعدها الدخول عادي من صفحة الدخول بالرقم وكلمة السر الجديدة. وفيه حالة واحدة مالهاش دعوة بالكلام ده كله: الحساب اللي اتعمل بجوجل مافيهوش كلمة سر من الأساس، والدخول بيتم من زرار «المتابعة بحساب جوجل» على نفس الصفحة.',
      accountProfile:
        'من صفحة حسابي بيتعدّل الاسم والرقم والمحافظة والسنة الدراسية. وللعلم: تغيير السنة بيغيّر المواد اللي المنصة بتعرضها.',
      accountVideo:
        'قفل الصفحة وفتحها تاني الأول — ده بيحل أغلب الحالات. ولو الفيديو لسه واقف، متصفح تاني أو شبكة تانية. ولو المشكلة مستمرة، أنا أوصّلك لأيمن ومعاه اسم الدرس.',
    },

    // ── choice labels. Keys ARE the choice ids. ────────────────────────
    choices: {
      back: 'رجوع',
      talk: 'أكلّم أيمن',

      courses: 'الكورسات والمحتوى',
      join: 'الاشتراك والحساب',
      books: 'الكتب والتوصيل',
      study: 'المذاكرة والامتحانات',
      account: 'مشكلة في حسابي',

      coursesAvailable: 'إيه المتاح دلوقتي؟',
      courseInside: 'الكورس فيه إيه؟',
      courseStart: 'هنبدأ إمتى؟',
      browseCourses: 'الكورسات المتاحة',
      essentials: 'أساسيات المادة',

      joinAccount: 'إزاي أعمل حساب؟',
      joinEnroll: 'إزاي أشترك في كورس؟',
      joinPrice: 'الكورس بكام؟',
      joinPay: 'أدفع إزاي؟',
      joinReview: 'وبعد ما أبعت الطلب؟',
      register: 'إنشاء حساب',

      bookOrderHow: 'إزاي أطلب الكتاب؟',
      bookNotArrived: 'طلبت كتاب ولسه مجاش',
      bookWhenExactly: 'هيوصل إمتى بالظبط؟',
      browseBooks: 'صفحة الكتب',
      myOrders: 'طلبات الكتب',

      studyQuizzes: 'الامتحانات شكلها إيه؟',
      studyRetake: 'أقدر أعيد الامتحان؟',
      studyProgress: 'تقدّمي بيتحسب إزاي؟',
      dashboard: 'لوحتي',

      accountPassword: 'نسيت كلمة السر',
      accountProfile: 'أعدّل بياناتي',
      accountVideo: 'الفيديو مش شغّال',
      login: 'صفحة الدخول',
      profile: 'صفحة حسابي',
    },

    // ── the handoff form ───────────────────────────────────────────────
    escalate: {
      title: 'إرسال لأيمن',
      lead: 'سؤالك هنا، والرد هيوصلك في نفس المكان ومعاه إشعار.',
      leadGuest: 'سؤالك هنا، ومعاه اسمك ورقم الواتساب. الرد هيوصلك هنا، وعلى رقمك.',
      /** Above the breadcrumbs of the path the visitor walked. */
      pathLabel: 'وصل لهنا من:',
      name: 'اسمك',
      namePlaceholder: 'الاسم بالكامل',
      phone: 'رقم الواتساب',
      phonePlaceholder: '01xxxxxxxxx',
      message: 'سؤالك',
      messagePlaceholder: 'سؤالك هنا…',
      send: 'إرسال',
      sending: 'بنبعت…',
      sentTitle: 'وصلت لأيمن',
      sentBody: 'هيرد من هنا. والصفحة ممكن تتقفل عادي — الرد مش هيضيع.',
      /**
       * Under the box, and only when a chat is actually travelling with it.
       *
       * It is the student's own conversation either way — but being told
       * plainly that it goes along is what stops somebody re-typing three
       * paragraphs of context they have already given once.
       */
      transcriptNote: 'محادثتك مع المساعد رايحة مع السؤال، عشان م. أيمن يشوفه في سياقه.',
      failed: 'مقدرناش نبعت رسالتك. نحاول تاني.',
      tooMany: 'رسايل كتير في وقت قصير. شوية ونحاول تاني.',
    },

    /* ── الشات نفسه — الطرفين ─────────────────────────────────────────────
     *
     * The strings BOTH ends of a conversation draw with: the instructor's
     * `/admin/inbox/[id]` and the student's panel are one chat seen from two
     * doors, and a day chip that said «النهارده» on one and «اليوم» on the
     * other would be two products.
     *
     * Read by a student as well as by him, so the gender rule applies in
     * full: every line here describes the MESSAGE or names an action with a
     * masdar — «النزول»، «تشغيل» — and never addresses the reader.
     */
    chat: {
      /** The chip between days. Anything older is a weekday or a date. */
      today: 'النهارده',
      yesterday: 'امبارح',
      /** The floating button back to the newest message. */
      jumpLabel: 'النزول لآخر رسالة',
      /** Its name when messages arrived while the reader was up the thread. `{n}` */
      jumpUnseen: 'النزول لآخر رسالة — {n} جديدة',
      /** The scroll region's accessible name. */
      regionLabel: 'الرسايل',
      /** Beside the time on a message whose words were rewritten. */
      edited: 'معدّلة',
      /* The ticks on the sender's own messages — hover titles and the
         accessible names of a mark that is otherwise only a picture. They
         describe the MESSAGE («اتبعتت»), which is one word for everybody. */
      sending: 'بتتبعت…',
      sent: 'اتبعتت — لسه ماتشافتش',
      seen: 'اتشافت',
      /* The voice-note player. Masdar, like every verb a student can read. */
      voicePlay: 'تشغيل الرسالة الصوتية',
      voicePause: 'إيقاف مؤقت',
      voiceSeek: 'مكان التشغيل',
      /** Under the composer on a keyboard, each after its keycap. */
      enterToSend: 'للإرسال',
      shiftEnterNewline: 'لسطر جديد',
      /* «اسحبها وأرد عليها» — the quote on a reply, WhatsApp style. A swipe on
         a phone; on a keyboard, the button these name. */
      reply: 'رد على الرسالة',
      replyCancel: 'إلغاء الرد',
      /** Over a quote of the reader's own message — names the message, not the reader. */
      replyOwn: 'رسالتك',
      /** Its accessible name: tapping a quote goes to what it quotes. */
      replyJump: 'الذهاب للرسالة الأصلية',
      /* A quoted message with no words in it says what it was. */
      replyImage: '📷 صورة',
      replyDocument: '📄 ملف',
      replyVoice: '🎤 رسالة صوتية',
      replyRecord: 'سجل محادثة المساعد',
      /* «جارٍ الكتابة…» — the other side has the composer going. A masdar, so
         it says the same thing whoever is typing, student or instructor. */
      typing: 'جارٍ الكتابة…',
    },

    // ── the visitor's side of an open conversation ─────────────────────
    thread: {
      title: 'محادثتك مع مهندس أيمن',
      you: 'إنت',
      ayman: 'مهندس أيمن',
      /**
       * `alt` on his photograph, beside his messages.
       *
       * The face is the load-bearing part of «رسايل م. أيمن»: a message that
       * says «شفت نتيجتك» over a generic avatar reads as a system notice
       * wearing a name. A screen-reader user gets the same claim in words.
       */
      aymanAvatarAlt: 'م. أيمن أبو العلا',
      /**
       * The card a WhatsApp link becomes inside a message.
       *
       * The card replaces the address entirely — 55 unbreakable characters do
       * not fit in a chat bubble and ran off the side of the panel — so these
       * three strings are the ONLY thing naming the destination. «القناة» and
       * not «الجروب»: that is where he uploads the material, and it is the
       * link `OutreachService.context` actually sends.
       *
       * Three parts rather than one «قناة الواتساب — كل الملفات والمراجعات»,
       * because the card now has three places to put them: the name, the line
       * that says what is in it, and the button. One string set in one weight
       * was a label pretending to be a card.
       *
       * `action` is «فتح القناة» and not «افتح القناة» — a masdar, which is
       * the same word whoever is reading it. The imperative is not; see the
       * gender rule at the top of `copy/outreach.ts`.
       */
      whatsappCard: {
        title: 'قناة الواتساب',
        lead: 'كل الملفات والمراجعات',
        action: 'فتح القناة',
      },
      /**
       * «الكورس بتاعك» — the inward twin of the card above.
       *
       * ⚠️ The card NEVER names the course, and that is not a gap. It is drawn
       * from a line that is nothing but a URL, so the only thing it knows is a
       * path; the sentence directly above it in the message
       * (`SUBSCRIBE_BODIES`) is what names the course, by title, from the
       * facts. A card that tried to name it would have to parse a slug, which
       * is how «الصف الأول الثانوي» becomes «first-year-math».
       *
       * `action` is Ayman's own wording for this button, and it is a masdar
       * phrase for the usual reason: «ادخل» is an imperative that grows a ي in
       * the feminine, and this platform never asks which reader it has.
       */
      courseCard: {
        title: 'الكورس بتاعك',
        lead: 'المحاضرات مرتبة من أول واحدة',
        action: 'ادخل اشترك من هنا',
      },
      /**
       * «تصحيح الواجب» — the card a homework review draws in the thread.
       *
       * Every string is a noun phrase or a masdar, never an imperative or a
       * participle about the reader: the brief said «شوف التصحيح», and «شوف»
       * is on the masculine-only list (`outreach/compose.spec.ts`) — the
       * feminine is «شوفي», and this platform never asks which reader it has.
       * «فتح التصحيح كامل» is the same button in a form that fits both.
       *
       * The section headings name the POINTS, not the student: «نقط القوة»
       * rather than «اللي عملته صح», whose verb is a second-person form.
       */
      homeworkCard: {
        eyebrow: 'تصحيح الواجب',
        accepted: 'مقبول',
        needsWork: 'فيه ملاحظات',
        /** The mark, on a chip beside the verdict. Grades are out of 100. */
        grade: '{grade} من 100',
        /** The second verdict on the same hand-in. */
        attempt: 'المحاولة {n}',
        good: 'نقط القوة',
        improve: 'نقط للتحسين',
        note: 'ملاحظات التصحيح',
        action: 'فتح التصحيح كامل',
      },
      /** Under his name on the first message of a thread he started. */
      aymanRole: 'مدرّس المادة',
      waiting: 'مستنيين رد أيمن.',
      /* ── الملف المرفق ────────────────────────────────────────────────
       *
       * The STUDENT's side of an attachment, so the gender rule applies in
       * full: «تحميل» is a masdar — the same word whoever is reading it —
       * where «حمّل» would be an imperative that grows a ي in the feminine.
       * Nothing here is said ABOUT the reader, so no participle is needed.
       */
      attachmentDownload: 'تحميل',
      attachmentImageAlt: 'ملف مرفق',
      replyPlaceholder: 'ردّك هنا…',
      send: 'إرسال',
      closed: 'المحادثة دي اتقفلت. ولو فيه حاجة تانية، نبدأ من الأول.',
      failed: 'مقدرناش نجيب المحادثة. تحديث الصفحة ونحاول تاني.',
    },

    // ── /admin/inbox ───────────────────────────────────────────────────
    inbox: {
      eyebrow: 'الوارد',
      title: 'صندوق الوارد',
      subtitle: 'أسئلة الطلبة والزوار — بس اللي حد كتبها بإيده.',
      empty: 'مفيش رسايل جديدة.',
      /* Nominal: «جالك» carries a ـك on a VERB and «اضغط/تشوف» are 2nd person,
         all three of which inflect. What the sentence has to say is a fact
         about the inbox, not an instruction to a person. */
      emptyHint: 'كل الرسايل مقروءة. تاب «الكل» فيه المحادثات القديمة.',

      /* ── الرسايل الأوتوماتيك ─────────────────────────────────────────
       *
       * A pointer, not a tab. «اللي بعتّه» used to be a second half of this
       * screen; it is now `/admin/outreach` («رسايلي للطلبة»), which shows
       * every automated message with the facts it was composed from — more
       * than the tab ever did. The line stays here because a screen that
       * silently stopped showing something owes the reader a sentence saying
       * where it went.
       */
      systemNote: 'الرسايل اللي المنصة بتبعتها أوتوماتيك مش هنا —',
      systemLink: 'رسايلي للطلبة',
      /** Prefixes the preview when the last word in the thread was his own. */
      previewYou: 'إنت:',
      /** On a row the platform opened and the student then answered. */
      outreachBadge: 'رسالة منك',
      /** On an outreach row the student answered — the ones that worked. */
      repliedBadge: 'وصل رد',

      /* ── filters ─────────────────────────────────────────────────────
       *
       * «غير مقروءة» is the default, and it is not a synonym for «محتاجة رد»
       * — that is the whole point of having both. Opening a thread marks it
       * read; only writing an answer marks it answered. A question he read and
       * decided needed no reply leaves the first tab and stays on the second.
       */
      /** Labels above the two dropdowns — a select whose only label is its
       *  own first option loses that label the moment anything else is
       *  chosen. */
      filterLabel: 'اعرض',
      sortLabel: 'الترتيب',
      sortNewest: 'الأحدث حركة',
      /** «مين مستني من زمان» — the thread a newest-first list buries. */
      sortOldest: 'الأقدم حركة',
      filterUnread: 'غير مقروءة',
      filterOpen: 'محتاجة رد',
      filterAnswered: 'اتردّ عليها',
      filterClosed: 'مقفولة',
      filterAll: 'الكل',
      // list columns
      colWho: 'مين',
      colAsked: 'السؤال',
      colWhen: 'إمتى',
      colStatus: 'الحالة',
      guestBadge: 'زائر',
      studentBadge: 'طالب',
      /** On the thread header — «هل الطالب ده مشترك دلوقتي؟». `null` on the
       *  guest side of `hasActiveSubscription` renders neither of these. */
      /** ⚠️ Kept for compatibility; the header now renders ONE badge per
       *  course instead — «هنا يبقى قايل هو مشترك في إيه». */
      subscribedBadge: 'مشترك',
      notSubscribedBadge: 'مش مشترك',
      /** Hover titles on a course badge. `{date}` */
      subscribedUntil: 'لحد {date}',
      subscribedNoExpiry: 'مبينتهيش',
      /** Appended to a course opened by hand, so it is never mistaken for a
       *  paid subscription on the screen where he decides how to answer. */
      subscribedByHand: 'بالإيد',
      /** A course held by the month rather than whole — «يبقى ظاهر هو مشترك في
       *  أنهي شهر». `{months}` is the curriculum numbers, «1، 2، 3»; the full
       *  titles are on the badge's hover title. */
      subscribedMonths: 'شهر {months}',
      unanswered: 'محتاجة رد',
      /* ── «ردّ بإيموجي» ────────────────────────────────────────────────
       *
       * The gesture is a long press on the bubble, which is invisible and
       * impossible without a touch screen — so there is also a button, and
       * these are its accessible names. They are never SEEN by anyone; a
       * reaction row that spelled out «اختار إيموجي» beside six emoji would
       * be labelling the obvious.
       */
      reactLabel: 'ردّ بإيموجي',
      reactClose: 'قفل الإيموجي',

      // thread
      threadTitle: 'المحادثة',

      /* ── نص محادثة المساعد ───────────────────────────────────────────
       *
       * «محتاج أشوف الشات كامل عشان أعرف هو سأل على إيه». المحادثة اللي حصلت
       * مع المساعد الآلي بتيجي جوّه الموضوع نفسه، وبتتقري هنا كـ«سجل» مش
       * كـ«كلام الطالب لك» — دي التفرقة اللي الكارت كله موجود عشانها.
       *
       * ⚠️ These are LABELS put on at render time. The format itself is marks,
       * not Arabic — see `serializeAssistantTranscript` — precisely so that
       * re-wording anything here cannot make a row already in the table
       * unreadable.
       */
      transcriptTitle: 'نص المحادثة مع المساعد الآلي',
      /** Under the title, once. It says what the card is NOT. */
      transcriptNote: 'ده اللي اتقال قبل ما السؤال يتحوّل — مش كلام مكتوب لك.',
      /** Beside each turn. Two words, because a transcript is read fast. */
      transcriptStudent: 'الطالب',
      transcriptBot: 'المساعد',
      /** Only when the older turns were dropped to fit — see the contract. */
      transcriptTrimmed: 'أول المحادثة اتشال عشان الطول — ده آخر جزء منها.',
      pathLabel: 'وصل لهنا من:',
      contactLabel: 'وسيلة التواصل',
      noPhone: 'مفيش رقم',
      /**
       * The button under the name. `wa.me`, never a `tel:` — asked for by name.
       *
       * Masdar, like every other verb on the dashboard since #180: «كلّمه» is
       * an imperative and grows a ي in the feminine.
       */
      whatsapp: 'مراسلته على واتساب',
      /** The name links here when the thread belongs to a real account. */
      openProfile: 'فتح الملف الكامل',
      replyLabel: 'ردّك',
      replyPlaceholder: 'الرد على الطالب…',
      reply: 'إرسال الرد',
      replying: 'بنبعت…',
      replyFailed: 'مقدرناش نبعت الرد. نحاول تاني.',

      /* ── المرفقات ────────────────────────────────────────────────────
       *
       * One button, both kinds — a picture and a PDF are the same gesture, and
       * making him choose an «صورة» button from a «ملف» button is a decision
       * the file extension already answered.
       *
       * `attachHint` names the ceilings the API actually enforces rather than
       * a round number, for the reason the media library's hint does: the one
       * time they disagree is the time someone waits out a 90-second upload to
       * be told no.
       *
       * Masdar throughout — «إرفاق» not «ارفق», «إزالة» not «شيل» — under the
       * rule #180 extended to the whole dashboard: the reader is not
       * necessarily him, and the product should not speak in two voices on
       * adjacent screens.
       */
      attach: 'إرفاق ملف',
      attachHint: 'صورة (٨ ميجا) أو PDF / PowerPoint / Word / Excel (٩٥ ميجا)',
      attaching: 'بنرفع…',
      attachRemove: 'إزالة الملف',
      /* «متصل دلوقتي» — beside the student's name: the platform is open in
         one of their tabs right now. Otherwise when they last closed it.
         `{when}` is a relative time («قبل ١٠ دقائق»). */
      presenceOnline: 'متصل دلوقتي',
      /* «بحث» — across names, phones and every message. */
      searchLabel: 'بحث',
      searchPlaceholder: 'اسم، رقم، أو كلمة من الرسايل…',
      searchEmpty: 'مفيش محادثات فيها «{q}»',
      matchLabel: 'لقيناها في:',
      /* «تثبيت» — keeps a thread on top of the inbox for everyone. */
      pin: 'تثبيت فوق',
      unpin: 'إلغاء التثبيت',
      pinnedBadge: 'مثبّتة',
      /* «ملاحظات خاصة» — about the student, never shown to them. */
      noteTitle: 'ملاحظة خاصة',
      noteHint: 'الطالب مش بيشوفها — ليك وللمساعدين بس.',
      noteAdd: 'إضافة ملاحظة خاصة',
      noteEdit: 'تعديل',
      noteSave: 'حفظ',
      noteCancel: 'إلغاء',
      notePlaceholder: 'مثلاً: المستوى كويس، أو فيه مشكلة في الدفع…',
      noteSaved: 'اتحفظت الملاحظة',
      noteFailed: 'الملاحظة ماتحفظتش — جرّب تاني',
      noteBy: 'آخر تعديل: {name}',
      noteBadge: 'فيه ملاحظة خاصة',
      /* «صوت الرسايل» — the chime when a student writes, per browser. */
      soundOn: 'صوت الرسايل شغّال',
      soundOff: 'صوت الرسايل مقفول',
      presenceLastSeen: 'آخر ظهور {when}',
      /* «ردود جاهزة» — saved answers one tap from the composer. */
      quickReplies: 'ردود جاهزة',
      quickRepliesEdit: 'تعديل الردود',
      quickRepliesBack: 'رجوع للردود',
      quickRepliesAdd: 'إضافة رد',
      quickRepliesSave: 'حفظ الردود',
      quickRepliesSaved: 'اتحفظت الردود',
      quickRepliesFailed: 'الردود ماتحفظتش — جرّب تاني',
      quickRepliesEmpty: 'مفيش ردود محفوظة لسه — «تعديل الردود» وضيف اللي بتكتبه كتير.',
      quickRepliesPlaceholder: 'نص الرد…',
      quickRepliesRemove: 'مسح الرد ده',
      /* The starter set, offered until the list is saved once. Written TO a
         student, so no imperatives and nothing that assumes boy or girl. */
      quickRepliesDefaults: [
        'أهلاً، تحت أمرك 🙏',
        'تمام، هبعتلك الحل بعد شوية.',
        'ممكن صورة السؤال عشان أشوفه؟',
        'الإجابة موجودة في الدرس ده بالتفصيل 👌',
        'تم تفعيل الاشتراك ✅ بالتوفيق!',
        'شكرًا على سؤالك 🌟',
      ],
      attachTooLarge: 'الملف كبير أوي.',
      attachBadType: 'نوع الملف ده مش مدعوم.',
      attachFailed: 'مقدرناش نرفع الملف. نحاول تاني.',
      /* ── الرسايل الصوتية — المحاضر بس ─────────────────────────────────── */
      voiceRecord: 'سجّل رسالة صوتية',
      voiceStop: 'ابعت التسجيل',
      voiceCancel: 'إلغاء التسجيل',
      /** Denied, or no microphone at all — one sentence for both, because the
       *  next step is the same and the browser has already said which. */
      voiceDenied: 'المتصفح مسمحش بالمايك',
      voiceUnsupported: 'المتصفح ده مابيسجلش صوت',
      voiceUploading: 'بيرفع التسجيل…',
      /* ── تعديل ومسح ───────────────────────────────────────────────────── */
      messageEdit: 'تعديل',
      messageDelete: 'مسح',
      messageDeleteConfirm: 'تمسح الرسالة دي؟ مش هترجع.',
      messageEditSave: 'حفظ',
      messageEditCancel: 'إلغاء',
      /** Beside the time on a message whose words were rewritten. Silently
       *  changing what somebody already read is the one thing an edit must not
       *  do, so the fact that it happened is on the bubble. */
      messageEdited: 'معدّلة',
      messageActionFailed: 'مانفعش',
      /** Alt text on an attached picture, in a transcript that already names the sender. */
      attachmentImageAlt: 'الملف المرفق',
      /** The download link on a file card. */
      attachmentDownload: 'تحميل',
      close: 'قفل المحادثة',
      closing: 'بنقفل…',
      reopen: 'افتحها تاني',
      closed: 'المحادثة مقفولة.',
      // statuses
      statusOpen: 'مفتوحة',
      statusAnswered: 'اتردّ عليها',
      statusClosed: 'مقفولة',

      /* ── التنبيه بالرسايل الجديدة ────────────────────────────────────────
       *
       * The sidebar badge and the alert that fires when the number goes up.
       * The badge counts UNREAD threads — the same rule the inbox's default
       * filter uses, and the same rule the row's accent border uses — so
       * glancing at the number and opening the screen can never disagree.
       *
       * It counted «محتاجة رد» until 2026-08-18. That number only went down
       * when he typed something, so a question he had read and decided needed
       * no answer sat in the badge forever: «مش عايز إنها لازم أرد عشان تبقى
       * اسمها مقروءة». «محتاجة رد» is still a tab; it is just not what a badge
       * on an inbox means.
       */
      /** `{n}` — unread threads. Screen-reader text for the badge. */
      badgeLabel: '{n} رسالة جديدة',
      /** The OS/toast notification when a new message lands. */
      alertTitle: 'رسالة جديدة في صندوق الوارد',
      /** `{n}` — how many arrived since the last check. */
      /* Nominal, not «مقرتهاش» — that is a 2nd-person verb and it grows a ي in
         the feminine, which is exactly what #180 removed from the rest of the
         dashboard. «مش مقروءة» describes the message rather than the reader. */
      alertBodyOne: 'في رسالة جديدة مش مقروءة.',
      alertBodyMany: 'في {n} رسايل جديدة مش مقروءة.',
      alertOpen: 'فتح الوارد',
      /** The header toggle that asks the browser for notification permission. */
      alertsEnable: 'تفعيل تنبيهات الرسايل',
      alertsEnabled: 'التنبيهات شغالة',
      alertsBlocked: 'المتصفح مانع التنبيهات — فعّلها من إعدادات الموقع',
    },
  },
  /**
   * «نيوز» — the public articles section.
   *
   * ⚠️ The section is NAMED news and is deliberately not a news feed. Its
   * content is evergreen: what a variable is, how a loop runs, why an
   * algorithm is not a program. Exam dates and ministry decisions are
   * excluded on purpose — they go stale, aggregators republish them wrong,
   * and a wrong date on a teacher's own site costs more trust than the
   * traffic is worth. Programming does not change by decree.
   *
   * Every string here is written for two readers at once: a student skimming,
   * and a search engine deciding what this page is about. That is why the
   * headings are questions — «إيه هي الحلقة التكرارية» is what people type,
   * «الحلقات» is what nobody types.
   */
  news: {
    eyebrow: '06 / نيوز',
    title: 'نيوز',
    /** The `<h1>` on the index, and the strongest single ranking signal on it. */
    /*
     * ⚠️ These three describe what the section ACTUALLY holds, and they were
     * rewritten once already because they did not. They promised «أساسيات
     * البرمجة … بأمثلة كود شغّالة» — variables, loops, functions, arrays —
     * while every published article is a curriculum explainer with no code in
     * it at all. An `<h1>` and a meta description that answer a different
     * query than the page body is the one SEO defect the section cannot
     * survive: it is the query Google matches the index on.
     *
     * If the section ever does carry code tutorials, change these back. Do
     * not leave them describing an intention.
     */
    heading: 'شرح منهج البرمجة والذكاء الاصطناعي — بكالوريا',
    subtitle:
      'شرح كل درس في المنهج، وملخصات الوحدات، وقاموس المصطلحات، ونماذج أسئلة بالإجابات — لأولى وتانية بكالوريا.',
    /** Meta description for `/news`. ≤160 chars, same rule as a post's excerpt. */
    description:
      'شرح منهج البرمجة والذكاء الاصطناعي لطلبة البكالوريا المصرية: كل درس مشروح، ملخصات الوحدات، قاموس المصطلحات، ونماذج أسئلة بالإجابات.',
    /**
     * The footer row. NOT «نيوز» — a footer link is an internal anchor, and
     * its text is what tells a crawler what the destination is about. Nobody
     * searches «نيوز»; this is the phrase they type.
     */
    footerLink: 'شرح المنهج والدروس',
    empty: 'لسه مفيش مقالات منشورة.',
    /** `{n}` is a whole number of minutes — see `readingMinutes`. */
    readingTime: 'قراءة {n} دقيقة',
    published: 'اتنشر',
    updated: 'اتعدّل',
    backToList: 'كل المقالات',
    /** The in-article CTA. `{course}` is the related course's title. */
    relatedTitle: 'الموضوع ده كامل في كورس',
    relatedBody: 'الكلام اللي فوق ده مقدّمة. الشرح الكامل بالفيديو والتمارين والاختبارات في «{course}».',
    relatedCta: 'فتح الكورس',
    /** Shown instead of `related*` when the article has no course attached. */
    fallbackTitle: 'نبدأ من الأول',
    fallbackBody: 'لو المقالة دي عجبتك، المنهج كامل مرتّب بالصف والمسار — والكورسات كلها مجانية.',
    fallbackCta: 'الكورسات المتاحة',
    /** `aria-label` on the article list. */
    listLabel: 'قائمة المقالات',
    /**
     * CTA التواصل تحت كل مقالة — منفصل عن `related*`/`fallback*` فوق وبيبان
     * معاهم الاتنين، لأنه سؤال تاني مش بديل: «الكورس ده يفيدني؟» مقابل «عايز
     * أسأل حد مباشرة». `{instructor}` جايَّة من `tenantName(copy.site.instructor)`
     * في الصفحة نفسها — متكتبش اسم هنا، شوف تعليق `tenantName`'s own guard.
     */
    whatsappTitle: 'عندك سؤال؟',
    whatsappBody: 'اتركه مع {instructor} على واتساب، وهيردّلك بنفسه.',
    whatsappCta: 'التواصل على واتساب',
  },

  quiz: {
    /** The two papers of a course exam, as the student sees them named. */
    papers: { original: 'الامتحان الأصلي', improvement: 'امتحان التحسين' },
    hint: 'مراجعة الإجابات كويس قبل التسليم.',
    start: 'نبدأ الامتحان',
    /**
     * Shown inside the gate dialog when creating the attempt fails.
     *
     * `StartAttemptButton` used to wrap the call in `try/finally` with no
     * `catch`, so a 4xx/5xx/offline rejection was swallowed: the spinner
     * stopped, the dialog stayed open, and absolutely nothing else happened.
     * From the student's side that is «بضغط ابدأ وما بيحصلش حاجة» — the exact
     * complaint the retry hook in `lib/use-error-retry.ts` was written for,
     * arriving through a path that never reached an error boundary because
     * the rejection never propagated.
     *
     * It names the likeliest real cause (connection) instead of blaming them,
     * and it does not promise the attempt was not created — the server may
     * have created one and lost the response, and «ابدأ» will resume it.
     */
    startFailed: 'مقدرناش نبدأ الامتحان دلوقتي. مفيش محاولة اتحرقت خالص — تأكيد على النت ونجرّب تاني.',
    resume: 'نكمّل امتحانك',
    attemptNo: 'المحاولة رقم {n}',
    /** Stated on the intro of every quiz that is not an improvable exam. */
    singleAttempt: 'محاولة واحدة',
    /** …and on the ones that are. */
    twoAttempts: 'محاولة + تحسين',
    /**
     * …and what the SAME tile says once there is no sitting left.
     *
     * The tile answers "how many goes do I get", and it answered it with the
     * allowance — «١ · محاولة واحدة» — on a screen the student can only be
     * looking at because they have already used it: «هنا أصلاً ملكش ولا
     * محاولة، ومكتوب المحاولات ١». It now counts what is LEFT, which on that
     * screen is none.
     *
     * Not the same string as `noAttemptsLeft` even though both describe the
     * same fact: that one is the SENTENCE in the place the start button would
     * be («الامتحان ده اتقدّم خلاص»), this one is a tile's label under a «٠».
     * Repeating the sentence twelve pixels above itself is not emphasis.
     */
    noSittingsLeft: 'مفيش محاولات تانية',
    questionCount: '{n} سؤال',
    totalMarks: 'الدرجة الكلية {marks}',
    duration: 'مدة الامتحان {minutes} دقيقة',
    noTimeLimit: 'من غير وقت محدد',
    timeLeft: 'الوقت المتبقي',
    timeAlmostUp: 'الوقت قرب يخلص',
    /** Discrete screen-reader announcements at meaningful countdown
     *  thresholds only (`aria-live="polite"`, `quiz-timer.tsx`) — the visual
     *  clock still ticks every second, but a per-second `aria-live` update
     *  would interrupt a screen-reader user constantly during an exam
     *  (I7). Fixed strings, not a template over a raw number, because these
     *  fire at four known instants only. */
    timeRemaining10Min: 'باقي 10 دقايق على انتهاء وقت الامتحان',
    timeRemaining5Min: 'باقي 5 دقايق على انتهاء وقت الامتحان',
    timeRemaining1Min: 'باقي دقيقة واحدة على انتهاء وقت الامتحان',
    timeRemaining30Sec: 'باقي 30 ثانية على انتهاء وقت الامتحان',
    questionOf: 'سؤال {current} من {total}',
    next: 'التالي',
    previous: 'السابق',
    /** The flag's accessible name, and it does not change when the flag is
     *  set — `aria-pressed` carries the state (`question-view.tsx`). Masdar
     *  phrases rather than «علّم»/«شيل», which only work on a male reader. */
    flag: 'علامة مراجعة',
    unflag: 'إزالة علامة المراجعة',
    /** A label and a figure, not «٣ سؤال معلّم»: the counted noun AND its
     *  adjective both change form with the number. */
    flaggedCount: 'علامات المراجعة: {n}',
    /** A passive. «جاوبت» is the masculine spelling — the feminine grows a ي. */
    answeredCount: 'اتجاوب {answered} من {total}',
    clearAnswer: 'مسح إجابتي',
    navigator: 'خريطة الأسئلة',
    saving: 'بيتحفظ…',
    saved: 'اتحفظ',
    saveFailed: 'مقدرناش نحفظ إجابتك — بنحاول تاني',
    staleTab: 'الامتحان ده مفتوح في مكان تاني. تحديث الصفحة عشان نكمّل من هنا.',
    submit: 'تسليم الامتحان',
    submitConfirmTitle: 'نسلّم الامتحان؟',
    submitConfirmBody: 'بعد التسليم مفيش رجوع ولا تعديل في الإجابات.',
    submitConfirmUnanswered: 'لسه فيه {count} سؤال من غير إجابة.',
    submitConfirmAllAnswered: 'كل الأسئلة اتجاوبت.',
    submitCancel: 'الرجوع للأسئلة',
    submitConfirmAction: 'أيوه، نسلّم',
    /** Takes the place of `submitConfirmAction` on the confirm button for as
     *  long as the submission is actually in flight. Deliberately the same
     *  shape as `saving` above: «بيتحفظ…» is the pending form a student has
     *  already met dozens of times on the autosave label by the time they
     *  reach this button, so «بيتسلّم…» is recognised rather than read. Same
     *  single U+2026 ellipsis as every other pending string in this file —
     *  three separate dots render with the wrong spacing in Arabic. */
    submitting: 'بيتسلّم…',
    alreadySubmitted: 'الامتحان ده اتسلّم خلاص.',
    /** The other confirm in the runner, and the one the student never asked
     *  for: on Android the back gesture is how you leave any screen, so on a
     *  running attempt it is intercepted and asked about instead of obeyed
     *  (`quiz-runner.tsx`). The body states the two facts that actually decide
     *  the answer — the answers are already saved, and the clock does NOT stop
     *  while you are away — because a bare «متأكد؟» tells a student something
     *  is at stake without saying what, and here it is minutes of a paper they
     *  cannot pause. */
    leaveTitle: 'الخروج من الامتحان؟',
    leaveBody: 'إجاباتك محفوظة، بس الوقت هيفضل ماشي بره. والرجوع للكمالة من نفس المكان ممكن قبل ما الوقت يخلص.',
    /** The safe answer, and the one the dialog focuses — same rule as
     *  `submitCancel`: the way back into the exam takes zero thought. */
    leaveStay: 'نكمّل الامتحان',
    leaveConfirm: 'الخروج من الامتحان',
    timeUpTitle: 'الوقت خلص',
    timeUpBody: 'امتحانك اتسلّم تلقائيًا.',
    graceRemaining: 'الوقت خلص — فاضل {seconds} ثانية للتسليم.',
    checkAnswer: 'عرض الإجابة',
    correct: 'إجابة صحيحة',
    incorrect: 'إجابة خاطئة',
    partial: 'إجابة صح جزئيًا',
    needsGrading: 'لسه عند مهندس أيمن للتصحيح',
    /** «مجاوبتش» was the masculine form; this is the fact, not the reader. */
    notAnswered: 'من غير إجابة',
    yourAnswer: 'إجابتك',
    rightAnswer: 'الإجابة الصحيحة',
    explanation: 'الشرح',
    questionFeedback: 'ملاحظة على إجابتك',
    marksEarned: '{earned} من {max}',
    resultsTitle: 'نتيجتك',
    reviewTitle: 'مراجعة إجاباتك',
    reviewLocked: 'المراجعة مش متاحة دلوقتي',
    reviewLockedUntilClose: 'مراجعة الإجابات بتفتح بعد ما الامتحان يقفل.',
    /** A noun, not «ناجح» — the adjective is masculine and it sits on the
     *  result of every student, half of whom are girls. `results-voice.spec`
     *  already bans «ناجح» on «نتائجي» for the same reason. */
    passed: 'نجاح',
    /**
     * The verdict on a sitting that came in under the pass mark — a STATE, not
     * an instruction.
     *
     * It read «محتاجة محاولة تانية» until #179, and that is a promise this
     * platform stopped keeping: every quiz is one graded sitting (see
     * `DEFAULT_REVIEW_OPTIONS`'s note on why the practice mode was removed,
     * and `attemptAllowance`). So the badge sat on the results screen of an
     * exam whose own headline said «الامتحان ده اتقدّم خلاص», telling a student
     * to do the one thing the server would refuse — «ما يبقاش فيها أصلاً
     * محتاجة محاولة تانية، يبقى راجع بس».
     *
     * «محتاجة مراجعة» is true wherever it renders: on a spent lecture quiz the
     * only move left IS to go back over it, and on an exam that still offers
     * an improvement sitting the invitation to sit it is a separate, actual
     * button («دخول امتحان التحسين») rather than a word in a badge.
     */
    failed: 'محتاجة مراجعة',
    passMark: 'درجة النجاح {percent}%',
    noAttemptsLeft: 'الامتحان ده اتقدّم خلاص',
    closed: 'الامتحان قفل',
    notOpenYet: 'الامتحان لسه مفتحش',
    notEnrolled: 'الامتحان للمشتركين في الكورس بس',
    /**
     * What the exam pages say when the API REFUSES the student (a 403) —
     * instead of the not-found page they used to show for it, which read as
     * «the exam is gone» to a student who could see it on their dashboard.
     *
     * `lockedLapsed` is a subscription that ran out (`expired`, `revoked`,
     * `not_yet_valid`); `lockedNotIncluded` is one that is live but does not
     * cover this exam (another month, another term, codes only). Both name the
     * reason and the way back, about the SUBSCRIPTION — never «إنت مش مشترك»,
     * which would address the reader.
     */
    lockedLapsed: 'اشتراكك في الكورس خلص، والامتحان بيفتح تاني أول ما الاشتراك يتجدّد.',
    lockedNotIncluded: 'الامتحان ده مش ضمن اشتراكك الحالي في الكورس.',
    /**
     * The runner's page after the window shut (`quiz_closed` from `resume`) —
     * the 17:00 wave on `/admin/errors`, students reopening their paper the
     * minute it closed. True for every overdue policy: whatever the sweep then
     * does with the attempt, the answers that were autosaved are on the
     * server, and the exam page is where its outcome shows.
     */
    closedSavedBody: 'الإجابات اللي اتحفظت متسجّلة عندنا، ونتيجتها هتظهر في صفحة الامتحان.',
    /** The link from either state back to the exam's own page. */
    toQuizPage: 'صفحة الامتحان',
    previousAttempts: 'محاولاتك السابقة',
    bestScore: 'أعلى درجة',
    essayPending: 'إجابتك المقالية لسه عند مهندس أيمن للتصحيح',

    /* ── ورقة نُصّها لسه عند المهندس ──────────────────────────────────────
     *
     * امتحان نص السنة بمية درجة: خمسين اختياري بيتصحّحوا على طول، وخمسين
     * مقالي مهندس أيمن بيصحّحهم بإيده. الشاشة كانت بتقول «٤٨٫٥ من ١٠٠» —
     * رقم صح حسابيًا (`gradeAttempt` بيحسب المقالي صفر لحد ما يتصحّح)
     * وبيتقري رسوب. والطالب «هيتخض».
     *
     * الحل مش جملة لطيفة جنب نفس الرقم — الحل مقام تاني: اللي اتصحّح
     * بيتحسب من اللي اتصحّح، واللي فاضل يتقال كـ درجة جاية، مش كـ درجة
     * ضايعة. `mark-split.ts` (API) هو اللي بيقسمها.
     */
    /** فوق الرقم نفسه، بدل «نتيجتك» — بيقول الرقم ده بتاع إيه بالظبط. */
    pendingEyebrow: 'درجة الاختياري',
    /** تحت الرقم مباشرةً. الجملة اللي بتمنع الخضّة. */
    pendingRest: 'باقي {marks} درجة في الأسئلة المقالية لسه عند مهندس أيمن بيصحّحها بنفسه.',
    /** «وهيتبعتلك» — الوعد، ومكان وصوله. */
    pendingWillArrive: 'أول ما يخلّص تصحيحها، الدرجة النهائية هتوصلك هنا وفي الإشعارات.',
    /** بادچ مكان «ناجح»/«محتاجة مراجعة» — الحكم لسه مش حكم. */
    pendingNotFinal: 'لسه بتتصحّح',
    /** سطر الـ meta في لستة المحاولات على صفحة الامتحان. */
    pendingRowMeta: '{earned} من {max} في الاختياري · وباقي {rest} درجة للتصحيح',
    wordCount: '{n} كلمة',
    typeAnswer: 'إجابتك هنا',
    chooseOne: 'إجابة واحدة بس',
    chooseMany: 'كل الإجابات الصحيحة',
    /* ── the question card ─────────────────────────────────────────────────
     * «سؤال ٣» on its own pill, what kind of answer it wants, and what it is
     * worth — the head of every question in the runner and on the review. */
    questionNumber: 'سؤال {n}',
    questionMarks: '{n} درجة',
    /** What each kind of question wants, said in words above the options: a
     *  radio and a checkbox are 20px apart in shape and nobody reads them.
     *  Nouns, never an imperative — one string serves every student. */
    kinds: {
      mcq_single: 'إجابة واحدة بس',
      mcq_multi: 'ممكن أكتر من إجابة',
      true_false: 'صح ولا خطأ',
      short_answer: 'إجابة قصيرة',
      ordering: 'ترتيب',
      essay: 'إجابة مكتوبة',
    },
    /** أ ب ج د — the name of an option on the paper, in the served order. */
    optionLetters: ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح', 'ط', 'ي'],
    true: 'صح',
    false: 'خطأ',
    /* ── Ordering ────────────────────────────────────────────────────────── */
    /** Above the list. Says both gestures, because the drag is the discoverable
     *  one and the buttons are the one that works on a phone with a screen
     *  reader — a student who cannot drag must not have to guess. */
    orderInstruction: 'ترتيب العناصر بالسحب، أو بأزرار التحريك',
    /** On the per-row controls. «فوق»/«تحت» and not «قبل»/«بعد»: the list is
     *  vertical, and in an RTL page «قبل» is the ambiguous one. */
    moveUp: 'تحريك لفوق',
    moveDown: 'تحريك لتحت',
    /** Announced after every move, for a student who cannot see the list
     *  reflow. `{item}` is the option's own text, stripped of markup. */
    movedTo: '{item} — المركز {position} من {total}',
    /** The two lists on the review screen. The student's own order is shown
     *  even when it is right, because «صح» without seeing what you wrote
     *  teaches nothing. */
    yourOrder: 'ترتيبك',
    rightOrder: 'الترتيب الصحيح',
    /** All-or-nothing, said before the student starts rather than after they
     *  are graded — a half-right sequence scores zero, and that is the kind of
     *  rule that has to be visible on the question itself. */
    orderAllOrNothing: 'السؤال ده بيتصحح كامل — الترتيب لازم يبقى مظبوط كله',
    /** The join/split delimiter between multiple option bodies in a
     *  right-answer/response summary (e.g. "أ، ب") — a formatting
     *  primitive, not a message, but still Arabic-locale punctuation and so
     *  lives here rather than as a bare literal in `apps/api`/`apps/web`. */
    answerListSeparator: '، ',
    blockedTitle: 'الامتحان مش متاح دلوقتي',
    /** On `/quizzes/:lessonId`, opening the review for one past attempt. Also
     *  the per-quiz action on `/results`. */
    reviewAnswers: 'مراجعة الإجابات',
    /** Replaces `start` on an improvable exam the student has already sat. */
    improveExam: 'دخول امتحان التحسين',
    /** The improvement sitting exists but has been used. */
    improveUsed: 'محاولة التحسين اتستعملت',
    /** Marks which of two sittings is the one that counts. */
    counts: 'الدرجة المحتسبة',
    /** The review screen's filter, and what it says when nothing is wrong. */
    wrongOnly: 'الغلطات بس',
    showAll: 'كل الأسئلة',
    wrongCount: '{n} غلط من {total}',
    allCorrect: 'مفيش ولا غلطة — ورقة كاملة',
    scoreBandExcellent: 'أداء ممتاز',
    scoreBandGood: 'أداء كويس',
    scoreBandNeedsWork: 'الدرس محتاج مراجعة تانية',
    reviewLockedDuringBody: 'مراجعة الإجابات بتفتح بعد تسليم المحاولة.',
    unansweredChipLabel: 'سؤال {n}',
    /**
     * «نتيجة الامتحان» — the review page's 2026-11 board. The board's own
     * words «نجحت»، «حسّن درجتك»، «شوف الحل» and «محتاج تراجعها» are each
     * the masculine form, so every line here is a noun or about the PAPER.
     */
    reviewBoard: {
      /** The passed hero's headline, before the quiz's title. */
      passedTitle: 'برافو!',
      passedLine: 'درجة تستاهل، والمجهود باين فيها.',
      highLine: 'درجة امتياز. نظرة سريعة على الشرح بتثبّت المعلومة.',
      /** The calm hero for a paper under its pass mark. */
      lowTitle: 'لسه في الطريق',
      lowLine: 'الدرجة دي بداية مش نهاية. الخطوة الجاية: مراجعة الغلطات مع الشرح، وبعدها رجوع للدرس.',
      /** Under the percentage in the ring. */
      markOf: '{score} من {total}',
      statCorrect: 'صح',
      statWrong: 'غلط',
      statPending: 'بتتصحّح',
      mistakesTitle: 'أسئلة محتاجة مراجعة',
      /** A mistake row: what was picked, and the right one. */
      picked: 'إجابتك: {answer}',
      right: 'الصح: {answer}',
      notPicked: 'من غير إجابة',
      solution: 'عرض الحل',
      /** Past the rows shown, the rest are in the full paper below. */
      moreMistakes: 'و{n} كمان في الإجابات تحت',
      answersTitle: 'إجاباتك',
      nextLecture: 'المحاضرة الجاية',
      nextQuiz: 'الامتحان الجاي',
    },
  },
  /**
   * The gate a student passes through before their FIRST question, and the
   * different one they pass through before an improvement sitting.
   *
   * Both say the same load-bearing fact in different words: the result is
   * recorded and it is not coming off. That sentence is the whole reason this
   * screen exists — a student who reads it and presses on cannot later be
   * surprised by their own transcript.
   */
  examGate: {
    title: 'قبل البداية',
    intro: 'الكلام ده يستاهل دقيقة قراية.',
    focusTitle: 'تركيز في كل سؤال',
    focusBody: 'الامتحان بيتفتح مرة واحدة، ومفيش رجوع بعد التسليم.',
    recordedTitle: 'درجتك هتتسجّل',
    recordedBody: 'النتيجة بتتحفظ في سجلك وبتفضل فيه — مش بتتمسح ولا بتترجع.',
    onceTitle: 'محاولة واحدة بس',
    onceBody: 'الكويز ده ليه محاولة واحدة، فالتركيز من أول سؤال لآخر سؤال.',
    onceExamBody: 'دي محاولتك الأصلية. بعدها فيه محاولة تحسين واحدة، وأعلى درجة هي اللي بتتحسب.',
    timedBody: 'الامتحان {minutes} دقيقة من أول دوسة على «نبدأ»، والوقت بيمشي حتى لو الصفحة اتقفلت.',
    untimedBody: 'مفيش وقت محدد، بس المحاولة بتفضل مفتوحة لحد ما تتسلّم.',
    agree: 'تمام، نبدأ الامتحان',
    cancel: 'مش دلوقتي',

    improveTitle: 'امتحان التحسين',
    improveIntro: 'قبل الدخول، في حاجتين لازم يكونوا معروفين.',
    improveDifferentTitle: 'الأسئلة هتكون مختلفة',
    improveDifferentBody: 'ده امتحان تاني بأسئلة غير اللي فاتت. مذاكرة الأول، والاعتماد على اللي فات مش هينفع.',
    improveSafeTitle: 'درجتك الحالية في أمان',
    improveSafeBody: 'أعلى درجة في الاتنين هي اللي بتتحسب. ولو الدرجة طلعت أقل، الأولى هي اللي هتفضل.',
    improveOnceBody: 'ودي فرصتك الوحيدة للتحسين — مفيش محاولة تالتة.',
    improveAgree: 'تمام، نبدأ التحسين',
  },
  quizErrors: {
    exactlyOneCorrect: 'لازم تحدد إجابة صحيحة واحدة بالظبط',
    /** «انشر المسودات» — a draft that disappeared (deleted, or published by
     *  someone else) between the list and the press. */
    publishDraftGone: 'السؤال ده اتمسح أو اتغيّر قبل ما يتنشر',
    publishDraftFailed: 'السؤال ده ماتنشرش — افتحه وجرّب تنشره لوحده',
    atLeastTwoOptions: 'لازم يكون فيه اختيارين على الأقل',
    trueFalseNeedsTwo: 'سؤال صح وخطأ لازم يكون له اختيارين بالظبط',
    multiWeightsMustSumToOne: 'مجموع أوزان الإجابات الصحيحة لازم يساوي 1',
    multiNeedsPositive: 'لازم يكون فيه إجابة صحيحة واحدة على الأقل',
    shortAnswerNeedsFullCredit: 'لازم يكون فيه نموذج إجابة واحد على الأقل بوزن 1',
    patternRequired: 'نموذج الإجابة لسه فاضي',
    patternTooLong: 'نموذج الإجابة طويل جدًا',
    tooManyWildcards: 'نموذج الإجابة فيه علامات * كتير جدًا',
    stemRequired: 'نص السؤال لسه فاضي',
    optionBodyRequired: 'نص الاختيار لسه فاضي',
    essayHasNoOptions: 'السؤال المقالي مالوش اختيارات',
    /** Three, not two — with two items a guess is a coin flip, and the
     *  question wanted to be true/false. See `OrderingSchema`. */
    orderingNeedsThree: 'سؤال الترتيب لازم يكون فيه 3 عناصر على الأقل',
    maxWordsBelowMin: 'أكبر عدد كلمات لازم يكون أكبر من أقل عدد',
    fractionRange: 'وزن الاختيار لازم يكون بين -1 و 1',
    importNoQuestions: 'مفيش أسئلة في النص ده',
    importNoAnswerLine: 'السؤال رقم {n}: مفيش سطر إجابة',
    importUnknownLetter: 'السؤال رقم {n}: حرف إجابة مش موجود ({letter})',
    importNoOptions: 'السؤال رقم {n}: مفيش اختيارات',
    importUnknownType: 'السؤال رقم {n}: نوع سؤال مش معروف',
    /** `GROUP:` بقيمة فيها مسافة أو رموز — المفتاح كلمة واحدة. */
    importBadGroup: 'السؤال رقم {n}: اسم المجموعة ({group}) لازم يكون كلمة واحدة من غير مسافات — حروف وأرقام و _ - . بس',
    /** `LESSON:` بقيمة مش رقم درس (uuid). */
    importBadLesson: 'السؤال رقم {n}: رقم الدرس ({lesson}) مش مكتوب صح — انسخه من لوحة التحكم زي ما هو',
    /** `LESSON:` برقم مكتوب صح بس مفيش درس بيه (اتمسح، أو من ستاك تاني). */
    importUnknownLesson: 'السؤال رقم {n}: مفيش درس بالرقم ده ({lesson})',
  },
  /**
   * The markdown twin of every public page — what an AI assistant reads when
   * it fetches this site with `Accept: text/markdown` instead of rendering
   * our JavaScript. See `apps/web/lib/agents/markdown-render.ts`.
   *
   * ⚠️ These strings are read by a MACHINE and then quoted to a STUDENT, which
   * makes them ordinary user-facing copy with an unusually long echo: a
   * sentence here can come back out of ChatGPT months later, in front of a
   * parent deciding whether to pay. `contentNote` in particular is the only
   * thing standing between an assistant and confidently telling someone the
   * lessons are free to read — it is a factual correction, not a disclaimer,
   * and it must not be softened into marketing.
   *
   * Everything else on those pages comes from the namespaces above; only the
   * few labels the markdown rendering ADDS live here.
   */
  agents: {
    courseOutline: 'محتوى الكورس',
    faqTitle: 'الأسئلة الشائعة',
    metaYear: 'الصف',
    metaSubject: 'المادة',
    metaTrack: 'المسار',
    metaSystem: 'النظام',
    metaLessons: 'عدد المحاضرات',
    /**
     * «الكورس بكام؟» is one of the three things anybody asks about a course,
     * and until 2026-09-15 the markdown twin — the document an assistant
     * actually reads — was the only surface on the site that did not answer it.
     * The visible page has carried the price block all along.
     */
    metaPrice: 'السعر',
    /**
     * The byline and the dates on a markdown twin. The HTML page has shown both
     * since the «نيوز» section shipped; the document written for machines
     * showed neither, and an engine deciding whether to cite a page weighs
     * exactly these two.
     */
    /**
     * On a course whose lessons have not gone up yet — the machine-readable
     * counterpart of the «قريبًا» panel the HTML page renders. Without it the
     * agent documents listed a course with four purchasable plans and «0:00»
     * beside a description promising recorded lectures, and an assistant
     * recommending it was recommending an empty shelf.
     */
    metaContentPending: 'المحتوى لسه بينزل',
    metaAuthor: 'الكاتب',
    metaUpdated: 'آخر تعديل',
    sourcePage: 'الصفحة الأصلية',
    agentIndex: 'فهرس الوكلاء',
    publicApi: 'واجهة البيانات العامة',
    /**
     * ⚠️ THREE notes, not one, and picking the wrong one is the failure this
     * split exists to stop.
     *
     * `contentNote` used to close EVERY markdown twin — including the thirty-two
     * free articles, whose whole body is teaching material that needs no
     * account, and `/books.md`, whose printed books are sold through a guest
     * checkout (`create`/`submitPayment`/`uploadScreenshot` are `@Public()` on
     * the API). So the document written for assistants ended every free page by
     * telling the assistant the page was paid. That is the exact mirror of the
     * `price: '0'` falsehood on the course graph, pointing the other way: there
     * a paid thing was published as free, here free things are published as
     * gated — and this one suppresses the only long-form free teaching corpus
     * the site has.
     */
    contentNote:
      'اللي معروض هنا هو الفهرس العام للكورسات. الدروس نفسها — الفيديو والملفات والاختبارات — محتاجة حساب طالب واشتراك في الكورس.',
    /**
     * For the pages that are genuinely open: `/about`, `/essentials`, `/news`
     * and every article.
     *
     * ⚠️ The second sentence is not padding — it is `contentNote`'s guard,
     * restated. Without it an assistant reads «مفتوحة» and generalises it to
     * the lessons, which is the falsehood this whole split is correcting,
     * inverted.
     */
    openNote:
      'الصفحة دي منشورة كاملة ومفتوحة للقراءة من غير حساب ومن غير اشتراك. اللي محتاج حساب واشتراك هو دروس الكورسات نفسها — الفيديو والملفات والاختبارات.',
    /**
     * For `/books.md`. Says the one thing an assistant needs and a student
     * asks: that ordering needs no account.
     *
     * ⚠️ Says nothing about the delivery FEE. `renderBooksMarkdown` already
     * prints `books.shippingOnce`/`shippingFreeOnce` from the live setting two
     * blocks above this line, and a second statement of a number that can
     * change in the admin panel is a number that will disagree with itself.
     */
    booksNote:
      'الكتب دي مطبوعة وبتتشحن لحد باب البيت. الطلب مابيحتاجش حساب — بتكتب العنوان، بتحوّل، وبتبعت صورة التحويل.',
  },

  /**
   * الخصوصية والشروط.
   *
   * ⚠️ كل جملة هنا بيان عن سلوك حقيقي للنظام، مش نص قانوني عام منقول.
   * قائمة البيانات مشتقة حرفياً من `StudentProfile` و`User` في
   * `schema.prisma`، وقائمة الأطراف التانية مشتقة من الـ CSP المنشورة فعلاً
   * على الإنتاج. لو حقل اتشال من السكيما أو دومين اتشال من الـ CSP، السطر
   * اللي بيقابله هنا بقى كذب — عدّله في نفس الـ PR.
   */
  legal: {
    privacyTitle: 'سياسة الخصوصية',
    privacyLead: 'إيه اللي بنجمعه منك، وليه، ومين بيشوفه.',
    termsTitle: 'شروط الاستخدام',
    termsLead: 'قواعد استخدام المنصة، مكتوبة بلغة تتقري.',
    updatedAt: 'آخر تحديث: أغسطس ٢٠٢٦',

    ownerTitle: 'مين اللي بيدير المنصة',
    ownerBody:
      'المنصة دي بيديرها ويشرف عليها أيمن أبو العلا شخصياً، مدرّس الحاسب الآلي وتكنولوجيا المعلومات. هو الجهة المسؤولة عن أي بيانات بتتجمع هنا.',
    ownerContactLabel: 'للتواصل بخصوص بياناتك:',
    ownerContactFallback:
      'التواصل معانا من أي حساب من حسابات التواصل المذكورة في آخر الصفحة.',

    collectTitle: 'البيانات اللي بنجمعها',
    collectAccount: 'بيانات الحساب',
    /**
     * ⚠️ This sentence enumerates exactly what `/register` asks for, and it is
     * a PUBLISHED legal page — changing the sign-up form without changing this
     * line makes the privacy policy untrue.
     *
     * Rewritten when the phone became the account identifier: it used to say
     * «الاسم والبريد الإلكتروني وكلمة السر», which stopped being accurate the
     * moment the email became optional and the number became required.
     */
    collectAccountBody:
      'الاسم ورقم الموبايل وكلمة السر. البريد الإلكتروني اختياري — ممكن يفضل فاضي والتسجيل بيكمّل عادي. كلمة السر بتتخزّن مشفّرة ومحدش يقدر يقراها، ولا إحنا. ولو الحساب فيه صورة شخصية، بتتخزّن عندنا لحد ما تتشال أو تتغيّر.',
    collectProfile: 'بيانات الطالب',
    /**
     * ⚠️ This sentence is a factual claim about a form, and it went stale the
     * moment the form changed. It said «اسم المدرسة (اختياري)»; `schoolName`
     * became required in f672e20, so the policy was telling a student they
     * could skip a field the wizard would then refuse to move past.
     *
     * A privacy policy that is wrong about what it collects is worse than no
     * policy — this page exists BECAUSE Search Console flagged the domain
     * under «الصفحات المضلّلة», and "we asked for less than we did" is exactly
     * the shape of that accusation. Anything that changes what `/onboarding`
     * requires has to change this line in the same commit.
     */
    collectProfileBody:
      'الاسم الكامل، النوع، رقم الهاتف، المحافظة والمدينة، اسم المدرسة، ونوع المدرسة (عام ولا لغات) والصف الدراسي. دي بنستخدمها عشان نعرف نعرضلك الكورسات اللي تخص صفك بالظبط.',
    collectParents: 'رقم تليفون ولي الأمر',
    /**
     * Same correction, and a bigger one: this described TWO optional fields
     * («حقلين اختياريين تماماً — ممكن يفضلوا فاضيين والتسجيل بيكمّل عادي»).
     * The mother's number stopped being asked for at all, and the remaining
     * one became REQUIRED in f672e20 — so the policy described a form with one
     * more field than exists and a rule that is the opposite of the truth.
     *
     * The «مابنبعتلهمش حاجة لحد دلوقتي» half is kept, because it is still true
     * and it is the part that actually reassures anybody.
     */
    collectParentsBody:
      'رقم واحد، وإجباري — عشان نقدر نتواصل مع ولي الأمر بخصوص مستوى الطالب لو احتجنا. وللأمانة: لحد النهاردة مابنبعتلهوش أي حاجة ومابنستخدمهوش في أي غرض تاني، وأكيد مابنبيعهوش ولا بنشاركهوش مع حد.',
    collectProgress: 'تقدّمك في الدراسة',
    collectProgressBody:
      'المحاضرات اللي فتحتها وخلّصتها، مدة المشاهدة، ومحاولات الاختبارات ودرجاتها. ده اللي بيخلّي شريط التقدّم والنتايج شغّالين.',
    collectTechnical: 'بيانات تقنية',
    collectTechnicalBody:
      'الأجهزة اللي الحساب دخل منها عشان تبان وتتقفل من الإعدادات، وسجلّ للعمليات الإدارية على المنصة.',

    neverTitle: 'حاجات مابنجمعهاش',
    /*
     * ⚠️ The last sentence used to read «المنصة مجانية ومفيش أي مدفوعات فيها
     * أصلاً», and it stayed on the live privacy page for months after checkout
     * shipped — the platform takes InstaPay and Vodafone Cash transfers and
     * sells a printed book. A false statement on a legal page is the worst
     * place to leave one, and an assistant quoting «المنصة مجانية» to a parent
     * is quoting it from here.
     *
     * The reassuring half is true and is kept: no card data is stored, because
     * no card is ever entered — the student transfers and uploads a receipt.
     */
    neverBody:
      'مابنطلبش الرقم القومي، ولا أرقام كروت، ولا صور مستندات رسمية. الاشتراك بيتدفع بتحويل على إنستاباي أو فودافون كاش وإنت بترفع صورة التحويل، فمفيش بيانات كروت بتتكتب على المنصة أصلاً ولا بتتخزّن عندنا.',

    shareTitle: 'مين تاني بيشوف البيانات',
    shareBody: 'مابنبيعش بياناتك ومابنأجرهاش لحد، ومابنستخدمهاش في إعلانات. الأطراف التانية الوحيدة اللي ليها علاقة بالموقع:',
    shareCloudflare:
      'كلاودفلير — بتقدّم الموقع وبتحميه، وبتجمع إحصائيات زيارات مجمّعة من غير كوكيز تتبّع.',
    shareYoutube:
      'يوتيوب — الفيديوهات متشغّلة من نطاق youtube-nocookie، وهو الوضع اللي بيمنع يوتيوب من حط كوكيز تتبّع قبل ما الفيديو يشتغل.',
    // ⚠️ ده مش بند تجميلي. Clarity طرف تالت بيستقبل **تسجيل** لحركة الاستخدام
    // على الشاشة، مش أرقام مجمّعة — فمن غير السطر ده الصفحة بتبقى بتقول حاجة
    // مش حقيقية. لو التسجيل اتقفل يومًا، السطر ده يتشال معاه.
    shareClarity:
      'مايكروسوفت كلاريتي — بتسجّل حركة الاستخدام على الصفحات (الدوس والتمرير ومكان الوقوف) عشان نعرف إيه اللي مش واضح ونصلّحه. التسجيل بيخفي محتوى الشاشة الحسّاس، وصفحات الإدارة مستثناة منه تمامًا.',
    shareHosting: 'السيرفر اللي المنصة شغّالة عليه، وبياناتها متخزّنة فيه.',

    cookiesTitle: 'الكوكيز',
    cookiesBody:
      'بنستخدم كوكيز ضرورية: واحدة بتفضّلك مسجّل دخول، وواحدة بتحمي الفورمات من التزوير. وفيه كوكيز من مايكروسوفت كلاريتي بتفرّق بين الزيارة والتانية عشان إحصائيات الاستخدام. كلها كوكيز خاصة بالموقع ده لوحده — مفيش كوكيز إعلانات ولا كوكيز بتتبعك عبر مواقع تانية.',

    rightsTitle: 'حقوقك',
    rightsBody:
      'في أي وقت بياناتك بتتشاف وتتعدّل من صفحة الملف الشخصي، وأي جهاز داخل بحسابك بيتقفل من الإعدادات. ولو فيه طلب لمسح الحساب وكل البيانات المرتبطة بيه، رسالة لنا وهنعملها. البيانات بتفضل متخزّنة طول ما الحساب موجود.',

    minorsTitle: 'الطلبة تحت ١٨ سنة',
    minorsBody:
      'المنصة موجّهة لطلبة الثانوي، فأغلب المستخدمين قاصرين. وأي ولي أمر عايز يشوف بيانات ابنه أو يطلب مسحها — التواصل معانا والرد بيجي.',

    changesTitle: 'لو الصفحة دي اتغيّرت',
    changesBody:
      'لو غيّرنا حاجة جوهرية في اللي بنجمعه أو بنستخدمه فيه، هنحدّث الصفحة دي وهنغيّر تاريخ آخر تحديث اللي فوق.',

    termsUseTitle: 'استخدام المنصة',
    termsUseBody:
      'الحساب شخصي — يخص طالب واحد. مشاركة بياناتك مع حد تاني بتعرّض الحساب للإيقاف. المنصة بتسجّل الأجهزة اللي بيتم الدخول منها، وكلها بتبان وأي واحدة بتتقفل من الإعدادات.',
    termsContentTitle: 'المحتوى',
    termsContentBody:
      'الفيديوهات والملفات والاختبارات كلها ملك أيمن أبو العلا. الاستخدام للمذاكرة الشخصية بس، ومينفعش إعادة نشرها أو توزيعها أو بيعها.',
    termsQuizTitle: 'الاختبارات',
    termsQuizBody:
      'كل كويز ليه محاولة واحدة، ودرجتها بتتسجّل في سجلك وبتفضل فيه. الاستثناء الوحيد هو الامتحان النهائي بتاع الكورس: ليه محاولة تحسين واحدة بأسئلة مختلفة، وأعلى درجة في الاتنين هي اللي بتتحسب.',
    termsAvailabilityTitle: 'التوفّر',
    termsAvailabilityBody:
      'بنحاول المنصة تفضل شغّالة طول الوقت، بس ممكن تقف لصيانة أو لظرف خارج عن إرادتنا. مفيش ضمان بتوفّر مستمر ١٠٠٪.',
    termsTerminationTitle: 'إيقاف الحساب',
    termsTerminationBody:
      'ممكن نوقف حساب لو اتخالفت الشروط دي — زي مشاركة الحساب أو إعادة نشر المحتوى. وتقدر انت كمان تطلب مسح حسابك في أي وقت.',

    seeAlsoPrivacy: 'سياسة الخصوصية',
    seeAlsoTerms: 'شروط الاستخدام',
    backHome: 'الرجوع للرئيسية',
    /**
     * The way out, for a student who arrived here mid-signup.
     *
     * `backHome` is the only exit these pages had, it sat at the very BOTTOM
     * of a document several screens long, and it went to the marketing home
     * page — which for someone three steps into the account form is not "back"
     * by any reading. «دخلت على سياسة الخصوصية من تحت، أنا مش قادر إن أنا
     * أرجع». This one names the place they actually came from and is rendered
     * at the TOP, before the policy rather than after it.
     */
    backToOnboarding: 'الرجوع لإكمال بياناتك',
  },

  /**
   * `/links` — the one URL that goes in a YouTube, Facebook, TikTok and
   * Instagram bio, because each of those allows exactly one.
   *
   * ## Why the strings here are so short
   *
   * This page is read on a phone, one-handed, seconds after a tap out of a
   * video. Nothing on it is a paragraph: every row is a title and one line
   * saying where the tap lands. The long-form versions of these ideas already
   * exist on `/about` and the landing page, and a bio page that repeats them
   * is a page nobody finishes.
   *
   * ## What is deliberately NOT written here
   *
   * The account handles — «@aymanaboelela1» and the rest. They are DERIVED from the
   * URLs in `site-profiles.ts` at render time, not typed again here, because a
   * handle written in two places is a handle that will eventually disagree
   * with the link beside it. On a page whose whole job is «ده هو حسابه
   * الرسمي», a handle that does not match its own href is the one error that
   * matters.
   */
  linkhub: {
    /** The `<h1>`. The bare NAME — this is a profile card and it leads with whose. */
    title: 'أيمن أبو العلا',
    /**
     * The `<title>`, and deliberately NOT the name.
     *
     * `/about` was built to win a search for «أيمن أبو العلا» without competing
     * with the homepage; a third page titled with those same three words would
     * put the site in a race against itself for the one query it most wants.
     * This one says what the page is FOR, which is also the honest answer to
     * why a visitor would open it.
     */
    pageTitle: 'كل اللينكات',
    role: 'مدرّس البرمجة وعلوم الحاسب — البكالوريا المصرية',
    /**
     * Sits under the name like a verification badge. It is a true statement —
     * these are the accounts, and this page is on his own domain — and it is
     * the reason the page exists: students find copies of his content on pages
     * that are not his.
     */
    verified: 'الحسابات الرسمية',
    lead: 'كل حاجة في مكان واحد: المنصة، والقنوات، والتواصل.',
    /** ≤160 characters, for the meta description and the share card. */
    description:
      'كل حسابات ولينكات المهندس أيمن أبو العلا في مكان واحد — المنصة والكورسات، يوتيوب وإنستجرام وتيك توك وفيسبوك، وقناة الواتساب.',

    groupPlatform: 'المنصة',
    groupFollow: 'تابعه',
    groupTalk: 'التواصل',

    coursesTitle: 'الكورسات',
    coursesNote: 'كل محاضرات البرمجة وعلوم الحاسب، مرتّبة بالصف',
    registerTitle: 'حساب مجاني في دقيقة',
    registerNote: 'الحساب بياخد دقيقة، وأول محاضرة مفتوحة على طول',
    essentialsTitle: 'التأسيس',
    essentialsNote: 'قبل أول سطر كود — الأساسيات من الصفر',
    newsTitle: 'نيوز',
    newsNote: 'مقالات قصيرة بالعربي، وبأمثلة كود شغّالة',
    aboutTitle: 'مين أيمن أبو العلا؟',
    aboutNote: 'الحكاية كاملة، والكورسات اللي بيدرّسها',

    whatsappChannelTitle: 'قناة الواتساب',
    whatsappChannelNote: 'أول ما ينزل درس أو يتحدد ميعاد امتحان، هيوصلك',
    whatsappTitle: 'التواصل على واتساب',
    whatsappNote: 'لو عندك سؤال عن الاشتراك أو المحتوى',
    facebookGroupTitle: 'جروب الطلبة',
    facebookGroupNote: 'الطلبة بيسألوا وبيساعدوا بعض',
    telegramTitle: 'تيليجرام',
    telegramNote: 'نفس الإعلانات، لو بتفضّل تيليجرام',

    /**
     * Appended, screen-reader-only, to every row that leaves this origin.
     *
     * `target="_blank"` with no warning is a WCAG 3.2.5 finding, and on this
     * page it is also just true and worth saying: the whole point of the row is
     * that the page it opens is somewhere else.
     */
    opens: 'يفتح في تبويب جديد',
    site: 'الموقع الرسمي',
    /** «الكتب» on the bio-link page — a destination, not an ad. */
    booksTitle: 'اطلب الكتاب',
    booksNote: 'كتب المنهج بالترمين، توصلك لحد البيت',

    /**
     * The year → عربي/لغات sheets behind «الكورسات», «مراجعة الترم الأول» and
     * «اطلب الكتاب» (`(link)/links/linkhub-picker.tsx`). Every line is
     * ungendered — questions and nouns, no imperatives — because the reader is
     * whoever the WhatsApp reply was sent to.
     */
    picker: {
      coursesNote: 'اختيار السنة والنسخة، والكورس المناسب بيظهر على طول',
      coursesHead: 'الكورس المناسب',
      booksNote: 'كتاب الترم الأول وباكدج الترم التاني — التوصيل لحد البيت',
      revisionTitle: 'مراجعة الترم الأول',
      revisionNote: 'مراجعة شاملة على الترم كله قبل الامتحان',
      revisionPoints: ['مراجعة شاملة على كل وحدات الترم الأول', 'مناسبة قبل امتحان الترم مباشرة', 'تنزل خلال شهر بإذن الله'],
      revisionCta: 'الاشتراك في المراجعة',
      revisionOwned: 'المراجعة مفتوحة بالفعل على الحساب ده',
      revisionSoon: 'المراجعة لسه بتتجهز — تابعوا قناة الواتساب',
      badgeNew: 'جديد',
      yearQ: 'في سنة كام؟',
      streamQ: 'عربي ولا لغات؟',
      arabic: 'عربي',
      arabicHint: 'المنهج بالعربي',
      languages: 'لغات',
      languagesHint: 'Languages',
      stepOf: 'خطوة {n} من {total}',
      planQ: 'الاشتراك بإيه؟',
      monthly: 'بالشهر',
      perMonth: 'للشهر',
      yearly: 'السنة كاملة',
      price: '{n} جنيه',
      owned: 'الكورس ده مفتوح بالفعل على الحساب',
      openCourse: 'دخول الكورس',
      details: 'تفاصيل الكورس',
      needsAccount: 'الاشتراك محتاج حساب — بعد تسجيل الدخول أو عمل حساب، صفحة الدفع بتفتح على طول.',
      termFirst: 'الترم الأول',
      termSecond: 'الترم التاني',
      bookCta: 'طلب الكتاب',
      outOfStock: 'خلص مؤقتًا',
      freeShipping: 'السعر شامل الشحن لحد البيت',
      change: 'تغيير',
      back: 'رجوع',
      close: 'إغلاق',
      loading: 'لحظة…',
      failed: 'مقدرناش نحمّل البيانات دلوقتي.',
      retry: 'إعادة المحاولة',
      none: 'مفيش حاجة متاحة للاختيار ده لسه.',
    },
  },

  /**
   * «قسم الكتب» — the printed-book shop.
   *
   * ## The rule this block is written around
   *
   * Every sentence here is about a PHYSICAL object arriving at a house. That is
   * a different promise from anything else on the platform, and the copy has to
   * carry it: a student who orders a book and is told nothing about delivery
   * assumes it is a download, and finds out otherwise a week later.
   *
   * So the delivery fee is stated three times — on the shelf, in the cart, and
   * on the confirmation — and never as an asterisk. «٦٥ جنيه شحن» is not fine
   * print; it is a quarter of the price of a book and hiding it is how a cart
   * gets abandoned at the last step.
   *
   * ## No gendered address
   *
   * «اختار», «اطلب», «هيوصلك» — the same masculine-neutral imperative the rest
   * of the product uses, because this platform never asks whether the student is
   * a boy or a girl and copy that guesses would be wrong for half of them.
   */
  /**
   * «إزاي أشترك؟» — the one question with a definite published answer and no
   * public page.
   *
   * ## Why this exists
   *
   * Verified 2026-09-15: `/checkout`, `/pricing`, `/payment`, `/faq` and
   * `/help` all 404. Every course page publishes its prices and then says the
   * lessons need «حساب طالب واشتراك» — and stops. The checkout that shipped
   * InstaPay and Vodafone Cash is behind auth, so a visitor who has not signed
   * in sees none of it, and neither does an assistant. The one public sentence
   * naming both rails sits inside `/privacy`'s «حاجات مابنجمعهاش», where it
   * exists to say no card data is stored — not to tell anyone how to pay.
   *
   * ## Three things this page must never say
   *
   * ⚠️ NO turnaround window. `subscribe.success` deliberately says «هيوصلك
   * إشعار أول ما يتم» and names no hours, for the reason recorded there: a
   * stated window becomes a complaint the moment it slips.
   *
   * ⚠️ NO refund or cancellation policy. Nothing public states one and
   * `/terms` is silent, so writing one here would be inventing policy on the
   * instructor's behalf.
   *
   * ⚠️ NO destination number. It is his personal wallet, and an indexed page
   * carrying a payment destination is the template every scam clone wants. It
   * is not needed to answer the question either — the checkout shows it live,
   * at the step where it is used.
   *
   * ⚠️ The rail NAMES come from `subscribe.railInstapay`/`railVodafoneCash`,
   * never retyped. The screenshot-hint bug was exactly a second hand-written
   * copy of a rail name drifting from the first.
   */
  subscribePage: {
    title: 'إزاي تشترك في الكورس',
    lead: 'الاشتراك بيتم من على المنصة نفسها، والدفع تحويل — إنستاباي أو فودافون كاش. الخطوات بالترتيب:',
    metaTitle: 'إزاي تشترك في كورسات أيمن أبو العلا — الخطوات وطرق الدفع',
    metaDescription:
      'خطوات الاشتراك في كورسات البرمجة والذكاء الاصطناعي: تعمل حساب، تختار الباقة، تحوّل بإنستاباي أو فودافون كاش، وترفع صورة التحويل.',
    eyebrow: 'قبل ما تبدأ',

    step1Title: 'اعمل حساب',
    step1Body: 'الاشتراك بيتربط بحسابك، فلازم تسجّل الأول. التسجيل مجاني ومش بيتطلب أي بيانات دفع.',
    step2Title: 'افتح الكورس واضغط «اشترك دلوقتي»',
    step2Body: 'كل كورس ليه صفحته، وأسعار الباقات مكتوبة عليها قبل ما تضغط أي حاجة.',
    step3Title: 'اختار الباقة',
    step3Body: 'شهر، ٣ شهور، ترم، أو سنة كاملة — بيختلفوا من كورس لكورس، واللي متاح بيبان قدامك.',
    step4Title: 'اختار هتحوّل بإيه',
    step4Body: 'إنستاباي ولا فودافون كاش. لو واحدة منهم مش متاحة دلوقتي هتلاقيها مكتوبة كده قدامك.',
    step5Title: 'حوّل على الرقم اللي بيظهرلك',
    step5Body:
      'الرقم بيتعرض في الخطوة دي نفسها بعد ما تختار طريقة التحويل. مابنعرضهوش هنا عشان الرقم بيتقرا من الإعدادات وقت الطلب، والصفحة دي ممكن تكون متخزّنة عند حد من فترة.',
    step6Title: 'ارفع صورة التحويل',
    step6Body:
      'اكتب رقم الموبايل اللي حوّلت منه، وارفع سكرين شوت واضح بيوضّح المبلغ والتاريخ.',
    step7Title: 'استنى التفعيل',
    step7Body: 'الطلب بيتراجع، وهيوصلك إشعار على المنصة أول ما الاشتراك يتفعّل.',

    /** The rails, as a list under the steps — the answer to «بتقبلوا إيه؟». */
    railsTitle: 'طرق الدفع المتاحة',
    railsNone: 'طرق الدفع بتتظبط من لوحة التحكم، وبتبان لك وقت الاشتراك.',

    /**
     * ⚠️ The answers are the SAME sentences the steps above render — a FAQ
     * that paraphrases its own page is two wordings of one fact, and
     * `faqPageJsonLd` requires the answer text to be the text on the page.
     */
    faqQ1: 'إزاي أشترك في كورس؟',
    faqQ2: 'بتقبلوا إيه في الدفع؟',
    faqQ3: 'دفعت، وبعدين؟',

    booksNote:
      'الكتب المطبوعة حاجة تانية خالص: بتتطلب من صفحة الكتب من غير حساب أصلاً، وبتتشحن لحد باب البيت.',
    booksCta: 'صفحة الكتب',
    coursesCta: 'شوف الكورسات وأسعارها',
  },

  books: {
    badge: 'كتب المنهج',
    pageTitle: 'الكتب',
    /** The `<title>`/meta pair. Says what is for sale AND that it ships. */
    metaTitle: 'كتب أيمن أبو العلا — اطلبها وتوصلك البيت',
    metaDescription:
      'كتب البرمجة وعلوم الحاسب بالترم الأول والتاني، شرح وأسئلة ونماذج امتحانات. اطلب اللي محتاجه ويوصلك لحد باب البيت.',
    lead: 'كل كتب المنهج في مكان واحد — كتاب أو أكتر في طلب واحد، والباقي علينا.',
    /* ── «الترم التاني» hero cards (`BooksTermSpotlight`, his stack only) ──
       One card per year with the عربي / لغات choice inside it — see that
       component. `chosenValue` says the pick back in words before the button
       does, so a student cannot pay for the wrong edition by misreading a
       cover. */
    spot: {
      kicker: 'جديد · الترم التاني',
      kickerFirst: 'كتاب الترم الأول · {year}',
      edition: 'النسخة',
      arabic: 'عربي',
      arabicHint: 'الكتب بالعربي',
      languages: 'لغات',
      languagesHint: 'Languages — بالإنجليزي',
      chosen: 'اختيارك:',
      chosenValue: '{title} · {year} · نسخة {edition}',
      contents: 'الطلب فيه',
      addCta: 'إضافة نسخة {edition} للطلب',
    },
    /** «كتب المنهج» on the landing page — `BooksShowcase`. */
    show: {
      newTerm: 'جديد · الترم التاني',
      firstTermHint: 'كتاب لكل سنة — نسخة عربي ونسخة لغات',
      from: 'من',
      // A noun, not «اطلب/اختار»: an imperative is masculine (CLAUDE.md §7).
      orderCta: 'الطلب من هنا',
    },
    /**
     * The shelf a book with no subject sits under.
     *
     * A real shelf and not a dumping ground: a revision booklet that spans three
     * subjects has nowhere else to go, and dropping it would silently hide
     * stock. It renders LAST, always.
     */
    generalShelf: 'كتب عامة',
    /* ── The three sections inside one subject ─────────────────────────────
       `full` says «السنة كاملة» rather than «الترمين»: it is ONE book, and
       «الترمين» reads as a pair being sold together. */
    termFirst: 'الترم الأول',
    termSecond: 'الترم التاني',
    termFull: 'السنة كاملة',
    /** The year chip on a card. `{n}` is 1–3. */
    yearChip: 'الصف {n}',
    pages: '{n} صفحة',
    /** On the shelf head — how many titles this subject has. Distinct from
     *  `pages` above, which counts the pages inside ONE book. */
    shelfCount: '{n} كتاب',
    /* ── The card's own actions ─────────────────────────────────────────── */
    add: 'إضافة للطلب',
    added: 'في الطلب',
    remove: 'إزالة',
    /** On a book whose `stock` has hit zero. It still renders — a card that
     *  vanishes reads as a broken page — and it says why it cannot be bought. */
    outOfStock: 'خلص دلوقتي',
    /* ── The basket ───────────────────────────────────────────────────────── */
    cartTitle: 'طلبك',
    cartEmpty: 'لسه مفيش كتب في الطلب',
    /** Under `cartEmpty` in the basket rail — what the rail is FOR, before
     *  there is anything in it. Passive on purpose: one string for every
     *  student, so no «اختار/اختاري». */
    cartEmptyHint: 'أي كتاب يتضاف هيظهر هنا بسعره، والإجمالي تحته.',
    /** The line that does the most work on this page. Stated on the shelf, not
     *  only at checkout, so nobody meets it as a surprise. */
    shippingOnce: 'الشحن من {price} على حسب المحافظة — مرة واحدة على الطلب كله مهما كان عدد الكتب',
    /** The zones spelled out, under the line above — «الرقم ده جه منين». */
    shippingZones: 'القاهرة والجيزة {near} · وجه بحري {delta} · الصعيد وسيناء والبحر الأحمر {far}',
    /* ── The shop's shipping CARD (`BooksShippingChip`) ────────────────────
       The two lines above are one run-on sentence, and that is fine where
       they are read as text (`/books.md`). On the shelf they were rendered
       as one pill and glued together — «…عدد الكتبالقاهرة والجيزة 80» — with
       the three zones in 11px type. The card says the rule first, as a
       headline, and then gives each zone its own row and its own price. */
    shippingHeadline: 'الشحن مرة واحدة على الطلب كله، مهما كان عدد الكتب',
    /** Under the headline: the floor, said as a floor. `{price}` is the
     *  cheapest zone. Omitted when that zone is free — «من 0» is not a floor. */
    shippingFromNote: 'بيبدأ من {price} ج، على حسب المحافظة',
    shippingZoneNear: 'القاهرة والجيزة',
    shippingZoneDelta: 'وجه بحري',
    shippingZoneFar: 'الصعيد وسيناء والبحر الأحمر',
    /** The unit after a bare `formatEGP` figure, set smaller than the number
     *  on a card and a zone row. */
    currencyShort: 'ج',
    /**
     * The same shelf line when the fee is ZERO.
     *
     * Still its own sentence, and now for a second reason on top of the one it
     * was written for: `shippingOnce` above says prices EXCLUDE delivery, which
     * is precisely false when delivery is free. The two lines make opposite
     * promises and neither can stand in for the other.
     *
     * (The original reason, kept because it is the sharper one: «الشحن ٠ ج مرة
     * واحدة على الطلب كله» reads as a broken template — it spends a whole clause
     * promising a fee is charged only once, about a fee that is not charged —
     * and free delivery is the strongest thing this line can say, so burying it
     * inside a caveat about quantity throws it away.)
     */
    shippingFreeOnce: 'التوصيل مجانًا — السعر شامل الشحن لحد باب البيت',
    subtotal: 'الكتب',
    shipping: 'الشحن',
    /**
     * The VALUE in the shipping row of a price breakdown when the fee is zero,
     * in the basket and in the course page's «اطلب الكتاب» summary alike.
     *
     * The row stays rather than being dropped: a breakdown that lists «الكتب»
     * and «الإجمالي» with nothing between them invites the reader to wonder
     * what was left out, and «مجانًا» is a better answer to that than a silence
     * — or than «٠ ج», which reads as a number that failed to load.
     */
    shippingFree: 'مجانًا',
    /**
     * The VALUE in the shipping row BEFORE a governorate has been chosen.
     *
     * A third state, never a zero and never the cheapest zone: «٨٠ ج» shown to
     * somebody in أسوان and then replaced by «١٥٠ ج» one field later is a price
     * that went up on them, which is the single commonest reason a cart is
     * abandoned at the address step. Naming the rule instead is honest and
     * turns the change that follows into an answer rather than a surprise.
     */
    shippingByGovernorate: 'على حسب المحافظة',
    /** Only on an order the admin discounted — the row that makes «الكتب» +
     *  «الشحن» add up to the total above them. `{price}` */
    discount: 'خصم',
    discountValue: '− {price}',
    /** The cart's row for `multiBookDiscountCents` — «أكتر من كتاب = خصم». */
    multiDiscount: 'خصم أكتر من كتاب',
    /** The shop header's offer badge — no «لما تطلب»: an imperative/second
     *  person verb is masculine (CLAUDE.md §7). {amount} is the live setting. */
    multiDiscountBadge: 'خصم {amount} ج على الطلب لو فيه أكتر من كتاب',
    /** The «الشحن» row when every zone is 0 — the price already carries it. */
    shippingIncluded: 'مجانًا — شامل في السعر',
    total: 'الإجمالي',
    /** The TOTAL row in the same "no address yet" state — the lowest it can
     *  possibly be, said as a floor rather than as a price. `{price}` */
    totalFrom: 'من {price}',
    /**
     * The shelf line, and the CTA on a course page's «اطلب الكتاب», now that
     * delivery depends on where the parcel is going.
     *
     * It quotes the book and the CHEAPEST zone, and says «من» out loud. The
     * previous wording added one fee to one price and promised a single total,
     * which is now only true for القاهرة والجيزة.
     */
    shippingFromByGovernorate: 'والشحن من {price} على حسب المحافظة',
    quantity: 'العدد',
    /** The per-book line inside the basket — «٢ × ٢٥٠ جنيه»: how many, at what
     *  each. The title is already the line above it. */
    lineQuantity: '{quantity} × {price}',
    /** The same line in the CHECKOUT summary, where the title has to be on it —
     *  «كتاب الفيزياء ×٢». A separate template rather than reusing the one
     *  above with a title shoved into its `{price}` slot. */
    lineTitleQuantity: '{title} ×{quantity}',
    checkout: 'كمّل الطلب',
    /** Under the checkout button. Says the next step before it happens. */
    checkoutNote: 'هتكتب العنوان، وبعدين تحوّل وتبعت صورة التحويل.',
    /** Screen-reader announcement after add/remove, since the summary that
     *  changes is usually off-screen on a phone. */
    cartAnnounce: 'الطلب فيه {n} كتاب — الإجمالي {price}',
    /* ── Empty and error states ───────────────────────────────────────────── */
    empty: 'لسه مفيش كتب متاحة دلوقتي',
    emptyNote: 'أول ما ينزل كتاب هتلاقيه هنا.',
    /** When a book in the basket was withdrawn between browsing and ordering. */
    staleCart: 'في كتاب في طلبك مبقاش متاح — حدّث الصفحة وجرب تاني',

    /* ══ «كتبي» — the student's own orders, inside the app shell ═══════════
       Ordering a printed book was the one flow on this platform that ended in
       silence. The confirmation screen said «هيوصلك» and after that the only
       way to learn anything was to phone and ask, which is exactly what
       students did. Every string below exists to answer one of the two
       questions that call was about: «وصل ولا لسه؟» and «هو أصلاً وصلكم؟». */
    mine: {
      /** The section heading on `/dashboard`. «كتبي» and not «طلباتي»: the
       *  student is looking for the BOOK, and the order is how it got there. */
      title: 'كتبي',
      /** The link out of the section to the full history. */
      all: 'كل طلباتي',
      /** The history page itself. */
      pageTitle: 'طلبات الكتب',
      pageLead: 'كل كتاب طلبته، وهو فين دلوقتي.',
      /** Nothing ordered yet — with the one action that fixes it. «لسه» is
       *  doing real work: it says this is a state, not a dead end. */
      /**
       * «كمّل الدفع» — الزرار على طلب `address_only`، وصفحة الدفع اللي بيوَدّي
       * عليها.
       *
       * ⚠️ الجملة اللي فوقه (`noteAddressOnly`) بتقول «كمّل الدفع» من زمان،
       * وماكانش تحتها زرار. الباب موجود من الأول
       * (`POST /book-orders/:id/payment`)، بس اللي كان بيوصله هو
       * `localStorage` على المتصفح اللي الطلب اتعمل منه — كافي لزائر قفل
       * التاب، ومش كافي لطالب مسجّل بيبصّ على طلبه من جهاز تاني.
       *
       * «كمّل الدفع» مش «ادفع»: الطلب اتسجّل خلاص والعنوان محفوظ، والفعل هو
       * إكمال حاجة مبدوءة.
       *
       * ⚠️ مصدر، مش أمر: «كمّل» فعل أمر للولد («كمّلي» للبنت)، والمنصة ما
       * بتسألش ولد ولا بنت (CLAUDE.md §7). نفس الحل اللي `unlockCodes.submit`
       * عامله: «تفعيل الكود».
       */
      resumeCta: 'إكمال الدفع',
      resumeBadge: 'طلب لسه مفتوح',
      resumeTitle: 'كمّل دفع طلب الكتاب',
      resumeLead: 'العنوان متسجّل خلاص — فاضل التحويل وصورته.',
      empty: 'لسه ما طلبتش أي كتاب',
      emptyNote: 'كتب المنهج بتتشحن لحد باب البيت.',
      emptyCta: 'شوف الكتب',
      /** The button on a student who ALREADY has a book — «يقدر يطلب كمان كتاب
       *  تاني». Worded as an addition, never as a repeat of something failed. */
      orderAnother: 'اطلب كتاب تاني',
      /** The chip on the order card. One word each, because the sentence under
       *  it is where the explaining happens. */
      /** «مكمّلتش» كانت كلام لولد. دي حالة الطلب، مش كلام عن الطالب. */
      statusAddressOnly: 'مستني التحويل',
      statusPaid: 'بنجهّزه',
      /** «في المطبعة» داخليًا — بس الطالب بيشوف «بنطبعه»، لأن ده اللي بيحصل
       *  فعلًا وهو أوضح من اسم محطة إدارية مش بتاعته. */
      statusPrinting: 'بنطبعه',
      statusShipped: 'في الطريق',
      statusDelivered: 'وصلك',
      statusReturned: 'رجع',
      statusRejected: 'اترفض',
      /* ── The reassurance line. THE reason this section exists ──────────
         «أوقات الكتاب بيتأخر — طمّنه.» Each of these is written to be read by
         somebody who is already slightly worried, so none of them promises a
         date the platform cannot keep, and none of them ends without saying
         what happens next. */
      noteAddressOnly: 'الطلب اتسجّل والعنوان محفوظ، فاضل التحويل وصورته. أول ما يوصلنا بنجهّز الكتاب على طول.',
      notePaid: 'الفلوس وصلت وبنجهّز الكتاب للطباعة والشحن. مفيش داعي للقلق — أول ما شركة الشحن تستلمه هيبان هنا.',
      /** ما بيوعدش بيوم — الطبعة بترجع لما ترجع — بس بيقول الخطوة اللي بعدها،
       *  زي باقي السطور هنا. */
      notePrinting: 'نسختك دخلت المطبعة مع طبعة جديدة. أول ما تخرج وتتشحن هتلاقي هنا إنها في الطريق.',
      /** What the courier last said, under the note — «فين الكتاب دلوقتي؟». */
      courierStatus: 'شركة الشحن: {status}',
      /** `{name}` — the number is rendered beside it, isolated LTR. */
      courierAgent: 'المندوب: {name}',
      noteShipped: 'شركة الشحن استلمت الكتاب وهو في الطريق. ساعات بيتأخر يوم أو اتنين، وده عادي — أول ما يوصل هيبان هنا إنه اتسلّم.',
      noteDelivered: 'الكتاب وصلك. لو في أي مشكلة فيه كلّم الدعم وإحنا نظبّطها.',
      noteReturned: 'شحنة الكتاب رجعت لشركة الشحن ومتسلّمتش. هنتواصل على نفس الرقم عشان نبعتها تاني — ولو فيه رقم أو عنوان أدق، كلّم الدعم.',
      /* ── «استلمت الكتاب» ────────────────────────────────────────────────
         الزرار ده بيظهر على الطلب اللي «في الطريق» بس، والطالب هو اللي بيقفله.
         قبل كده الطلب ما كانش بيتقفل غير لما حد في الإدارة يفتكر يعلّمه، يعني
         تاريخ الاستلام كان بيقول «الأدمن ضغط إمتى» مش «الكتاب وصل إمتى».
         واللي بيعرف ده هو اللي ماسك الكتاب.
         الصيغة فعل ماضي عن الطالب نفسه — «استلمت» مش «تأكيد الاستلام» — عشان
         اللي بيضغط بيقول حاجة حصلت، مش بيوافق على إجراء. */
      confirmReceived: 'استلمت الكتاب',
      confirmReceivedHint: 'أول ما الكتاب يوصل، الزرار ده بيعرّفنا إنه وصل فعلاً.',
      confirmReceivedWorking: 'بنسجّل…',
      /** The question before it is recorded — «يطلعله بوب أب يأكد عليها». */
      confirmReceivedAsk: 'الكتاب وصلك فعلاً؟',
      confirmReceivedAskBody: 'أول ما نسجّل إنه وصل، الطلب بيتقفل ويتنقل لقايمة الكتب اللي اتسلّمت.',
      confirmReceivedYes: 'أيوه، وصلني',
      confirmReceivedNo: 'لسه',
      /** الطلب اتقفل ونزل تحت «وصلك» — بيتقال مرة واحدة وبعدها الكرت نفسه
       *  بيقول الباقي. */
      confirmReceivedDone: 'تمام، سجّلناها. مبروك الكتاب!',
      /** ⚠️ الفشل هنا مش بيلغي حاجة — الطلب زي ما هو والطالب يقدر يعيد. */
      confirmReceivedFailed: 'مقدرناش نسجّلها دلوقتي. جرّب تاني بعد شوية.',
      /** The rejection line. The admin's own words follow it verbatim, exactly
       *  as `payment_rejected` does — a reason paraphrased is a reason argued
       *  with. */
      noteRejected: 'الطلب ده اترفض.',
      /** Prefixes the admin's text so it reads as a quote and not as ours. */
      rejectionReason: 'السبب:',
      /** The support link under a delivered or rejected order. */
      support: 'كلّم الدعم',
      /** Dates on the card — «اتطلب ١٢ سبتمبر». `{date}` is already formatted. */
      placedOn: 'اتطلب {date}',
      shippedOn: 'اتشحن {date}',
      deliveredOn: 'وصل {date}',
      /** The «×٢» on a line inside the card. */
      lineQuantity: '×{quantity}',
      /* ── The tracker — «الكتاب وصل لحد فين» ───────────────────────────────
         The stages in the words the owner used for them: «هل بيتطبع،
         استلمته شركة الشحن، وصل». Every label is about the BOOK or the order
         («اتدفع»، «وصل»), never about the student, so none of them has a
         gender to get wrong. See `lib/book-order-track.ts` for which one is
         current when. */
      /** The tracker's accessible name — read by a screen reader, not shown. */
      trackerLabel: 'الكتاب وصل لحد فين',
      stageOrdered: 'اتطلب',
      stagePaid: 'اتدفع',
      /** The payment stage while the order is `address_only`. */
      stageAwaitingTransfer: 'مستني التحويل',
      /** Current or ahead — the copy is (or will be) at the printer. */
      stagePrinting: 'بيتطبع',
      /** Behind it, with a print run on record (`printedAt`). */
      stagePrinted: 'اتطبع',
      /** Behind it with NO print run — a reprint handed over the counter.
       *  «اتطبع» there would claim a print run that never happened. */
      stagePrepared: 'اتجهز',
      stageCourier: 'استلمته شركة الشحن',
      stageDelivered: 'وصل',
      /** The stop that replaces the rest of the journey on a return. */
      stageReturned: 'رجع من شركة الشحن',
      stageRejected: 'اترفض',
      /** The live line under «استلمته شركة الشحن» while the parcel is out —
       *  what makes «في الطريق» visible between pickup and arrival. The
       *  `{status}` form is used when the courier has reported something. */
      onTheWay: 'في الطريق',
      onTheWayWith: 'في الطريق — {status}',
      /** «كتب الطلب» — the covers' group label for a screen reader. */
      coversLabel: 'كتب الطلب',
    },
  },
  /**
   * «كود الكورس» — `/codes`, the course page's «عندك كود؟» card, and the
   * padlock dialog's shortcut.
   *
   * ⚠️ One string for every student: no imperative on a button (masdar —
   * «تفعيل الكود»), no «عايز/حابب». See `no-gendered-address` in the header.
   */
  unlockCodes: {
    pageTitle: 'كود الكورس',
    eyebrow: 'فتح بكود',
    title: 'كود واحد… والمحاضرة مفتوحة',
    lead: 'الكود ٦ حروف وأرقام بيوصل على واتساب بعد الدفع. بمجرد كتابته هنا، اللي فيه بيتفتح على الحساب على طول — ولو كود شحن، المبلغ بيتضاف للمحفظة.',
    inputLabel: 'كود الفتح',
    inputHint: 'حروف إنجليزي وأرقام — الحروف الصغيرة والمسافات مش مشكلة.',
    /** The single field on a course page's «عندك كود؟» card, where the hint
     *  line under it was dropped to keep the card short. */
    fieldPlaceholder: 'الكود — ٦ حروف وأرقام',
    submit: 'تفعيل الكود',
    submitting: 'بنفعّل الكود…',
    paste: 'لصق',
    errors: {
      invalid: 'الكود ده مش موجود. ممكن حرف اتكتب غلط — مراجعته حرف حرف.',
      used: 'الكود ده اتستخدم قبل كده. كل كود بيشتغل مرة واحدة بس لطالب واحد.',
      revoked: 'الكود ده اتلغى. للاستفسار، التواصل على واتساب.',
      course_unavailable: 'الكورس بتاع الكود ده لسه مش متاح. الكود محفوظ وصالح — المحاولة تاني أول ما الكورس ينزل.',
      locked: 'محاولات غلط كتير ورا بعض. المحاولة تاني بعد {minutes} دقيقة.',
      shape: 'الكود ٦ حروف وأرقام.',
      network: 'مقدرناش نوصل للسيرفر دلوقتي. المحاولة تاني بعد شوية.',
    },
    successBadge: 'اتفتح',
    successTitle: 'تم! الكود اشتغل',
    successLead: 'اللي في الكود بقى على الحساب في «{course}».',
    successStart: 'يلا نبدأ',
    successAnother: 'تفعيل كود تاني',
    successCourse: 'صفحة الكورس',
    /** A WALLET code — it opens nothing, it adds money. */
    walletTitle: 'المحفظة اتشحنت!',
    walletLead: 'الكود ضاف {amount} جنيه للمحفظة.',
    walletBalance: 'رصيد المحفظة دلوقتي {balance} جنيه',
    walletOpen: 'المحفظة',
    kind: {
      course: 'الكورس كله',
      term: 'ترم',
      month: 'شهر',
      section: 'وحدة',
      lesson: 'محاضرة',
    },
    lessonCount: '{count} محاضرة',
    withExtras: 'بالكويز والواجب',
    open: 'فتح',
    comingSoon: 'بتنزل قريب',
    historyTitle: 'اتفتح بأكواد قبل كده',
    historyEmpty: 'لسه مفيش أكواد اتفعّلت على الحساب ده.',
    historyRevoked: 'اتلغى',
    historyOn: '{date}',
    stepsTitle: 'الكود بيشتغل إزاي؟',
    steps: [
      'التواصل على واتساب واختيار المحاضرة أو الوحدة',
      'الدفع وإرسال صورة التحويل',
      'الكود بيوصل في رسالة',
      'كتابته هنا — والمحتوى يتفتح فورًا',
    ],
    buyTitle: 'محاضرة واحدة بس؟',
    buyBody: 'ممكن شراء محاضرة لوحدها بالكويز والواجب بتوعها، أو كذا محاضرة، أو وحدة، أو ترم، أو الكورس كله — والكود بيوصل في رسالة.',
    buyCta: 'التواصل على واتساب',
    whatsappMessage: 'السلام عليكم، بخصوص شراء محاضرة بكود',
    whatsappMessageCourse: 'السلام عليكم، بخصوص شراء محاضرة بكود من كورس «{course}»',
    cardTitle: 'عندك كود؟',
    cardLead: 'كود الفتح بيفتح محاضرة أو وحدة أو ترم من الكورس ده — مرة واحدة ولطالب واحد.',
    cardSingle: 'محاضرة واحدة بس؟ التواصل على واتساب والكود يوصل في رسالة.',
    cardCta: 'تفعيل كود',
    lockedCta: 'عندك كود؟',
  },
  /**
   * «المحفظة» — `/wallet`, the checkout's «الدفع من المحفظة» card, and the
   * statement.
   *
   * ⚠️ One string for every student, like the rest of this file: masdar on
   * every button («شحن»، «إرسال»، «نسخ»), no imperative («اشحن»، «ابعت»), and
   * ـك only on a NOUN («رصيدك»، «طلبك»), never on a verb.
   */
  wallet: {
    pageTitle: 'المحفظة',
    eyebrow: 'محفظة المنصة',
    balanceLabel: 'الرصيد المتاح',
    currency: 'جنيه',
    heroLead: 'شحنة واحدة، وبعدها الاشتراك في أي كورس أو شهر بضغطة — من غير تحويل وصورة كل مرة.',
    pending: '{amount} جنيه في الطريق — بيتراجعوا دلوقتي',
    topupTitle: 'شحن المحفظة',
    topupLead: 'تلات طرق للشحن — اختيار الأنسب:',
    methods: {
      code: 'كود شحن',
      instapay: 'إنستاباي',
      vodafone_cash: 'فودافون كاش',
    },
    methodHints: {
      code: 'كود ٦ حروف بيوصل في رسالة — والمبلغ بيتضاف فورًا',
      instapay: 'تحويل على رقم إنستاباي وصورة الإيصال',
      vodafone_cash: 'تحويل من فودافون كاش وصورة الإيصال',
    },
    methodUnavailable: 'مش متاح دلوقتي',
    codeTitle: 'كود شحن المحفظة',
    codeLead: 'نفس الخانة بتفعّل أكواد الكورسات كمان — الكود بيتقري ويتفعّل على طول.',
    amountLabel: 'المبلغ بالجنيه',
    amountQuick: 'مبالغ جاهزة',
    instructions: 'تحويل {amount} جنيه على الرقم ده من {rail}، وبعدها رفع صورة الإيصال هنا.',
    instructionsNoAmount: 'تحويل المبلغ على الرقم ده من {rail}، وبعدها رفع صورة الإيصال هنا.',
    copyNumber: 'نسخ الرقم',
    copied: 'اتنسخ',
    senderLabel: {
      instapay: 'الرقم أو عنوان إنستاباي اللي اتحوّل منه',
      vodafone_cash: 'رقم فودافون كاش اللي اتحوّل منه',
    },
    senderPlaceholder: {
      instapay: 'name@instapay',
      vodafone_cash: '01xxxxxxxxx',
    },
    noteLabel: 'ملاحظة (اختياري)',
    notePlaceholder: 'مثلًا: التحويل من حساب ماما',
    screenshotLabel: 'صورة إيصال التحويل',
    screenshotPick: 'اختيار صورة الإيصال',
    screenshotChange: 'تغيير',
    submit: 'إرسال طلب الشحن',
    submitting: 'بنبعت الطلب…',
    sentTitle: 'طلب الشحن وصل!',
    sentLead: 'هيتراجع في أقرب وقت، والرصيد بيتضاف والإشعار بيوصل أول ما يتقبل.',
    sentAnother: 'طلب شحن تاني',
    backToCheckout: 'الرجوع للاشتراك',
    missingNote: 'ناقص {amount} جنيه عشان الاشتراك — المبلغ متكتب جاهز.',
    errors: {
      amount: 'المبلغ لازم يبقى بين ١٠ و٥٠٬٠٠٠ جنيه',
      sender: 'الرقم أو العنوان اللي اتحوّل منه مطلوب',
      screenshot: 'صورة الإيصال مطلوبة',
      upload: 'الصورة ماترفعتش — نجرّب تاني',
      tooMany: 'فيه ٣ طلبات شحن لسه بتتراجع — أول ما يتراجعوا ممكن طلب جديد',
      generic: 'حصلت مشكلة — نجرّب تاني بعد شوية',
    },
    requestsTitle: 'طلبات الشحن',
    status: {
      pending: 'بيتراجع',
      approved: 'اتشحن',
      rejected: 'مااتقبلش',
    },
    requestAmount: '{amount} جنيه',
    approvedAmount: 'اتشحن {amount} جنيه',
    historyTitle: 'حركة المحفظة',
    historyEmpty: 'لسه مفيش أي حركة على المحفظة — أول شحنة بتظهر هنا.',
    balanceAfter: 'الرصيد بعدها {amount} جنيه',
    kind: {
      admin_credit: 'شحن من الإدارة',
      code_topup: 'كود شحن',
      transfer_topup: 'شحن بالتحويل',
      refund: 'فلوس رجعت من اشتراك',
      course_purchase: 'اشتراك',
      admin_debit: 'خصم من الإدارة',
      referral_reward: 'مكافأة دعوة',
      referral_reversal: 'مكافأة دعوة اترجعت',
    },
    via: {
      instapay: 'إنستاباي',
      vodafone_cash: 'فودافون كاش',
    },
  },
  /**
   * «السناتر» — the student's half: «نوع الدراسة», «نوع الحضور», the weekly
   * slot, and the ID card the scanner on the centre's door reads.
   *
   * ⚠️ One string serves boys and girls and the platform never asks which, so
   * nothing here is an imperative or a second-person verb («اختار»، «استخدم»،
   * «عايز»): a masdar («اختيار الميعاد»), a passive («بيتقري»), or a noun
   * with ـك («ميعادك»), which is spelled the same for both.
   */
  centers: {
    /** «نوع الدراسة» — ثانوي عام أو أزهري. Not «مدرستك» (عام/لغات), which is
     *  a different split and already asked on step 2. */
    studyType: 'نوع الدراسة',
    studyGeneral: 'عام',
    studyGeneralHint: 'ثانوي عام',
    studyAzhari: 'أزهري',
    studyAzhariHint: 'ثانوي أزهري',
    /** The same two hints on a stack that also teaches الإعدادية, where
     *  «ثانوي» is wrong for most of its students. */
    studyGeneralHintAnyStage: 'تعليم عام',
    studyAzhariHintAnyStage: 'تعليم أزهري',
    studyTypeError: 'لازم نحدد نوع الدراسة',

    /** Only asked on a stack that has a centre with a slot — see
     *  `CentersListSchema`. */
    attendance: 'نوع الحضور',
    attendanceOnline: 'أونلاين',
    attendanceOnlineHint: 'على المنصة، من أي مكان',
    attendanceCenter: 'سنتر',
    attendanceCenterHint: 'حصة كل أسبوع في السنتر',
    attendanceError: 'لازم نحدد نوع الحضور',

    /** The heading on `/settings/section` over all three questions. */
    groupTitle: 'الدراسة والحضور',

    slotsTitle: 'اختيار الميعاد المناسب',
    slotsHint: 'ميعاد واحد في الأسبوع — وتغييره متاح في أي وقت من «بياناتك».',
    /** «سنتر» picked, and no slot open to this year. Says what still works
     *  rather than leaving an empty box under the question. */
    slotsEmpty: 'مفيش مواعيد سنتر متاحة للصف ده دلوقتي — الحضور «أونلاين» شغّال لحد ما مواعيد جديدة تنزل.',
    slotError: 'لازم نحدد ميعاد السنتر',
    /** `{price}` is whole pounds, Western digits. */
    slotPrice: 'الحصة {price} جنيه',
    /** Arabic counts one, two and three-to-ten differently from eleven up. */
    seatsOne: 'فاضل مكان واحد',
    seatsTwo: 'فاضل مكانين',
    seatsFew: 'فاضل {n} أماكن',
    seatsMany: 'فاضل {n} مكان',
    /** The chip on a slot that takes no new bookings — the admin's switch, or
     *  no seat left. The card stays visible so the student sees it exists. */
    slotFull: 'فل',
    /** On the slot this student already holds: it stays selectable even when
     *  it is «فل», because the full seat is theirs. */
    slotCurrent: 'ميعادك',
    mapLink: 'الموقع على الخريطة',
    /**
     * The save came back 409 `center_slot_full`: somebody took the last seat
     * between the list loading and the press. The list is refetched as this
     * shows, so the card that was picked now wears «فل».
     */
    slotFullError: 'الميعاد ده اتملى — ممكن اختيار ميعاد تاني من المواعيد اللي فاضلة.',
    /** 404 `center_slot_not_found` — the admin closed it meanwhile. */
    slotGoneError: 'الميعاد ده مبقاش متاح — ممكن اختيار ميعاد تاني.',
    /** 400 `center_slot_other_year` — the year changed under a picked slot. */
    slotOtherYearError: 'الميعاد ده لصف تاني — ممكن اختيار ميعاد من مواعيد الصف ده.',
    /** Under the wizard when a slot refusal walks it back to the slot step. */
    slotConflictHint: 'رجعنا لخطوة الميعاد — المواعيد اتحدّثت.',

    // ── «كارت الحضور» on /profile ──────────────────────────────────────────
    cardTitle: 'كارت الحضور',
    cardSubtitle: 'الكود ده بيتقري على باب السنتر لتسجيل الحضور.',
    /** `{id}` is the student number. Latin on purpose — it is what the person
     *  at the door types when the scanner fails, and what the barcode says. */
    cardId: 'ID: {id}',
    /** Accessible names for the two codes. `{code}` is e.g. `ST4373`. */
    cardQrLabel: 'كود QR لتسجيل الحضور: {code}',
    cardBarcodeLabel: 'باركود لتسجيل الحضور: {code}',
    cardBooking: 'ميعاد السنتر',
    cardNoBooking: 'الحضور «سنتر»، ولسه مفيش ميعاد محجوز.',
    cardPickSlot: 'اختيار الميعاد من «بياناتك»',
    cardOnline: 'الحضور أونلاين — والكود نفسه بيشتغل في أي حصة في السنتر.',
  },
  /**
   * «كارت النتيجة» و«شهادة الإتمام» — الصورتين اللي الطالب بينزّلهم ستوري.
   *
   * ⚠️ كل جملة هنا بتتطبع على صورة بتتنشر باسم الطالب، فمافيش ولا فعل أمر ولا
   * فعل ماضي بيحدّد ولد ولا بنت («أتمّ»، «ابدأ»، «امسح» كلها ممنوعة هنا).
   * الصيغ اللي اتاخدت: مصدر («بإتمام»)، مبني للمجهول («تُمنح»)، أو متكلّم
   * («بذاكر»)، وده اللي بيشيل الجنس من غير ما الجملة تبان غريبة.
   *
   * `{teacher}` و`{site}` بيتملوا من `tenantName()` ودومين الستاك نفسه.
   */
  shareCard: {
    openResult: 'كارت النتيجة',
    dialogResultTitle: 'كارت نتيجتك جاهز',
    dialogCertificateTitle: 'شهادتك جاهزة',
    dialogHint: 'صورة جاهزة للستوري — واللي يشوفها يعرف المذاكرة بتحصل فين.',
    download: 'تنزيل الصورة',
    downloadPdf: 'تنزيل PDF',
    share: 'مشاركة',
    close: 'إغلاق',
    rendering: 'بنجهّز الصورة…',
    /** The button under it is `retry` — a noun, no imperative, same rule as
     *  the card copy above. It used to be a question with nothing to press. */
    failed: 'الصورة ماتجهّزتش.',
    retry: 'محاولة تانية',
    resultKicker: 'نتيجتي في',
    scoreOf: 'من {total}',
    studyWith: 'بذاكر مع {teacher}',
    qrHint: 'الكود ده بيوديك للمنصة',
    tiers: {
      perfect: 'الدرجة النهائية',
      legendary: 'أداء أسطوري',
      high: 'مستوى عالي',
      onTrack: 'في الطريق الصح',
    },
    tierLines: {
      perfect: 'ولا غلطة واحدة.',
      legendary: 'قريب جدًا من الكمال.',
      high: 'شغل نضيف ومذاكرة باينة.',
      onTrack: 'خطوة كمان والدرجة تعلى.',
    },
    /*
     * شهادتين بشكلين — «وشهادة الكويز تبقى شكلها مختلف عن شهادة الامتحان».
     * الوحدة: أسود ونار. الامتحان: عاجي وكحلي ودهب.
     */
    certificateGrantedTo: 'تُمنح هذه الشهادة إلى',
    certificateTeacher: 'مدرّس المادة',
    certificateDate: 'التاريخ',
    unitTitle: 'شهادة إتمام وحدة',
    unitTitleEn: 'UNIT COMPLETION',
    unitFor: 'تقديرًا لإتمام',
    unitAverage: 'بمتوسط {percent} في كويزات الوحدة',
    unitSeal: 'وحدة',
    examTitle: 'شهادة تفوّق',
    examTitleEn: 'CERTIFICATE OF EXCELLENCE',
    examFor: 'تقديرًا للتفوّق في',
    examScore: '{score} من {total}',
    examSeal: 'تفوّق',
    openUnitCertificate: 'شهادة الوحدة',
    openExamCertificate: 'شهادة التفوّق',
    pageTitle: 'شهاداتي',
    pageLead: 'شهادة لكل وحدة كويزاتها اتحلّت بمتوسط {min} أو أكتر، وشهادة تفوّق لكل امتحان بنفس الدرجة.',
    examsHeading: 'شهادات التفوّق',
    unitsHeading: 'شهادات الوحدات',
    lockedHeading: 'في الطريق',
    earnedOn: '{date}',
    lockedBadge: 'لسه',
    unitProgress: 'الكويزات: {taken} من {total}',
    unitAverageSoFar: 'المتوسط لحد دلوقتي: {percent}',
    unitNeeds: 'الشهادة محتاجة كل الكويزات بمتوسط {min} أو أكتر.',
    continueCourse: 'استكمال الكويزات',
    emptyTitle: 'مافيش وحدات لسه',
    emptyBody: 'أول ما يبقى عندك كورس فيه كويزات، شهادات وحداته هتستناك هنا.',
    emptyCta: 'الكورسات',
  },
} as const;

export type Copy = typeof copy;
