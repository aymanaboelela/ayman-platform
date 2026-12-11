/**
 * «اختبارات مجانية» — the free self-test on every lesson. The pages are
 * public (SEO); STARTING a quiz needs an account since 2026-12-11, so no line
 * here may promise «من غير تسجيل» any more.
 *
 * A module of its own rather than a key in `copy/ar.ts`, for the reason
 * `copy/mistakes.ts` gives: a tab left open from an older build has no module
 * id for a path that did not exist when it loaded
 * (`turbopack-module-ids-outlive-a-deploy`).
 *
 * ⚠️ Read by a visitor nobody knows anything about — not even whether they are
 * a student. Every line is a nominal sentence or the first person plural, never
 * an imperative or a participle that inflects for a boy or a girl
 * (`quiz-voice.spec.ts` is the tripwire). Buttons are masdars — «بدء
 * الاختبار», not «ابدأ». The section is NOT called «اختبر نفسك» for the same
 * reason: «اختبر» is said to a boy.
 *
 * `{count}` everywhere is `arabicCount(n, quizExperience.counts.questions)` —
 * «20 سؤال», «3 أسئلة».
 */
export const practiceCopy = {
  meta: {
    indexTitle: 'اختبارات مجانية على كل درس — البرمجة والذكاء الاصطناعي بكالوريا',
    indexDescription:
      'اختبار مجاني على كل درس في البرمجة والذكاء الاصطناعي لأولى وتانية ثانوي بكالوريا، عربي ولغات، بالتصحيح والشرح فورًا.',
    /** `{year}` the grade label, `{track}` عربي/لغات. */
    trackTitle: 'اختبارات البرمجة والذكاء الاصطناعي {year} {track} — مجانًا',
    trackDescription:
      'اختبار مجاني على كل درس في منهج {year} ({track})، بالتصحيح والشرح بعد كل سؤال.',
    /** `{lesson}` is the lesson title. */
    setTitle: 'اختبار على درس {lesson} أونلاين — {year} {track}',
    setDescription:
      '{count} على درس {lesson} ({year} {track})، اختيار وصح وغلط، بالتصحيح والشرح بعد كل سؤال — مجانًا.',
  },
  years: { 1: 'أولى ثانوي بكالوريا', 2: 'تانية ثانوي بكالوريا' },
  yearsShort: { 1: 'أولى ثانوي', 2: 'تانية ثانوي' },
  tracks: { arabic: 'عربي', languages: 'لغات' },
  trackNotes: {
    arabic: 'الأسئلة بالعربي، بنفس ألفاظ كتاب الوزارة',
    languages: 'الأسئلة بالإنجليزي، بنفس مصطلحات كتاب اللغات',
  },
  index: {
    badge: 'مجانًا · على كل درس',
    title: 'اختبارات مجانية على كل درس',
    lead: 'أسئلة على شكل الامتحان، والتصحيح والشرح بعد كل سؤال، والنتيجة بتتحفظ على الجهاز ده عشان مستواك في كل درس يبقى قدامك.',
    chooseHeading: 'الاختبارات لأنهي سنة؟',
    chooseLead: 'اختيار السنة، وبعدها عربي ولا لغات، وبعدها الدرس.',
    lessons: '{n} درس',
    open: 'فتح الاختبارات',
    best: 'أعلى نتيجة: {score} من {total}',
    notYet: 'لسه ما اتحلّش',
    start: 'بدء الاختبار',
    /** Followed by the lesson code, which the page isolates as an LTR run. */
    lessonCode: 'درس',
    empty: 'لسه مفيش اختبارات منشورة هنا — قريب.',
    otherTrack: 'اختبارات {track}',
    stats: {
      questions: 'سؤال',
      lessons: 'درس',
      instant: 'تصحيح وشرح فوري',
    },
  },
  /** The section on the landing page. */
  invite: {
    eyebrow: 'مجانًا · على كل درس',
    title: 'اختبارات مجانية على كل درس',
    lead: 'مستواك في كل درس في دقايق: أسئلة على شكل الامتحان، والإجابة الصح وشرحها بعد كل سؤال، ونتيجة بتتحفظ عشان المذاكرة تبقى على أساس.',
    year2: 'اختبارات تانية ثانوي',
    year1: 'اختبارات أولى ثانوي',
    all: 'كل الاختبارات',
  },
  run: {
    back: 'كل الاختبارات',
    intro: '{count} على الدرس، من الأسهل للأصعب. بعد كل إجابة بيظهر الصح والشرح، وفي الآخر النتيجة ومستواك.',
    start: 'بدء الاختبار',
    steps: ['إجابة سؤال سؤال', 'الصح والشرح على طول', 'النتيجة ومستواك في الآخر'],
    progress: 'سؤال {n} من {total}',
    scoreSoFar: '{n} صح لحد دلوقتي',
    true: 'صح',
    false: 'غلط',
    /** The Languages track's statements are English, so their two buttons are too. */
    trueEn: 'True',
    falseEn: 'False',
    correct: 'إجابة صح',
    wrong: 'إجابة غلط',
    rightAnswer: 'الإجابة الصح: {answer}',
    explanation: 'الشرح',
    next: 'السؤال اللي بعده',
    finish: 'النتيجة',
    optionsLabel: 'الاختيارات',
  },
  result: {
    heading: 'النتيجة',
    score: '{score} من {total}',
    percent: '{p}٪',
    bands: {
      excellent: { label: 'ممتاز', note: 'الدرس ده متذاكر كويس جدًا. الخطوة الجاية درس جديد.' },
      great: { label: 'كويس جدًا', note: 'قريب جدًا من الدرجة النهائية — الأسئلة اللي تحت هي اللي فاضلة.' },
      good: { label: 'كويس', note: 'الأساس موجود، ومراجعة الأسئلة الغلط تحت بتقفل الفجوة.' },
      review: { label: 'محتاج مراجعة', note: 'الدرس محتاج قراية تانية — شرح الدرس كامل في اللينك تحت، وبعده إعادة الاختبار.' },
    },
    best: 'أعلى نتيجة على الجهاز ده في الدرس ده: {score} من {total}',
    newBest: 'رقم قياسي جديد في الدرس ده',
    mistakesHeading: 'الأسئلة اللي محتاجة مراجعة',
    noMistakes: 'ولا غلطة — كل الإجابات صح.',
    yourAnswer: 'الإجابة اللي اتختارت: {answer}',
    retry: 'إعادة الاختبار',
    lessonArticle: 'شرح الدرس كامل',
    another: 'اختبار درس تاني',
    courseTitle: 'الدرس بالفيديو والتمارين',
    courseBody: 'كل درس مشروح فيديو، ومعاه تمرين واختبار بدرجة محفوظة، وامتحانات شهرية.',
    courseCta: 'تفاصيل الكورس',
  },
  /**
   * Starting a quiz needs an account (2026-12-11). The runner sends a visitor
   * with no session to `/register?next=<the quiz>?start=1`, and the auth
   * pages print `notice` instead of their generic «نكمّل» line whenever `next`
   * is a practice quiz — the reason is the quiz, so the sentence names it.
   * No imperative: «سجّل» / «تبدأ» are said to a boy.
   */
  gate: {
    notice: 'الاختبار مجاني، ومحتاج بس حساب على المنصة — بعد التسجيل الاختبار بيبدأ على طول ونتيجتك ومستواك بيظهروا في الآخر.',
    loading: 'بنجهّز الأسئلة…',
    failed: 'الأسئلة ماحمّلتش — نجرّب تاني؟',
    retry: 'إعادة المحاولة',
  },
  /** The card on the student dashboard (and the rail row's label is `footerLink`). */
  home: {
    eyebrow: 'مجانًا لكل الطلبة',
    title: 'اختبارات مجانية على كل درس',
    /** `{questions}` / `{lessons}` are counts; `{year}` `{track}` the student's own. */
    lead: '{questions} على {lessons} في منهج {year} {track}: التصحيح والشرح بعد كل سؤال، ومستواك في كل درس في الآخر.',
    /** No year/track on the profile, or a year with no sets of its own. */
    leadAll: 'أسئلة على شكل الامتحان على كل درس، والتصحيح والشرح بعد كل سؤال، ومستواك في الآخر.',
    cta: 'فتح الاختبارات',
  },
  /** `/free-tests` — the same quizzes listed inside the student shell (the rail row). */
  shell: {
    /** `{year}` `{track}` the student's own; `{lessons}` a count. */
    mine: 'اختبارات {year} {track}',
    all: 'كل الاختبارات',
  },
  /** The anchor text people type, as `copy.news.footerLink` does. */
  footerLink: 'اختبارات مجانية',
} as const;
