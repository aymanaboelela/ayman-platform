/**
 * «البث المباشر» — the teacher's live broadcasts, run from the admin, watched
 * by subscribers inside the platform.
 *
 * Two audiences in one file: `admin` is staff copy, the rest is read by
 * students. Both are held to the students' voice — no masculine address and
 * no teacher's name (every stack streams on ITS teacher's channel). The
 * student blocks never carry a YouTube link or the words that would send a
 * student looking for one; only the admin's first-time note names the studio.
 * `live-voice.spec.ts` walks the whole object.
 */

const n = (value: number) => value.toLocaleString('ar-EG');

export const liveCopy = {
  nav: 'البث المباشر',

  admin: {
    title: 'البث المباشر',
    lead: 'البث بيطلع على قناة اليوتيوب المتربطة، والطلبة بيتفرّجوا عليه جوّه المنصة بس — من غير لينك يتنقل ومن غير ما حد يفتح يوتيوب.',

    channel: {
      connected: (title: string) => `القناة المتربطة: ${title}`,
      missingTitle: 'لازم قناة يوتيوب متربطة الأول',
      missingBody: 'البث بيطلع على قناة المنصة نفسها، فالربط بيتعمل مرة واحدة وبعدها كل حاجة من هنا.',
      connect: 'ربط قناة اليوتيوب',
      connecting: 'بيفتح جوجل…',
      openStudio: 'الربط من صفحة يوتيوب',
      notConfigured: 'ربط اليوتيوب محتاج إعداد من ناحية السيرفر الأول — أول ما يتظبط الزرار هيشتغل.',
      firstTimeTitle: 'أول بث على القناة؟',
      firstTimeBody:
        'يوتيوب بيطلب تفعيل البث المباشر على القناة مرة واحدة من studio.youtube.com ← «إنشاء» ← «بث مباشر»، والتفعيل بياخد لحد ٢٤ ساعة. بعدها كل حاجة من هنا.',
    },

    callback: {
      connected: 'القناة اتربطت ✓',
      denied: 'الإذن اتلغى من صفحة جوجل — ممكن المحاولة تاني في أي وقت.',
      expired: 'صفحة الربط قعدت كتير أو اتفتحت من حساب تاني. نجرّب تاني من هنا.',
      noChannel: 'الحساب ده مالوش قناة يوتيوب — الدخول لازم يبقى بحساب جوجل اللي عليه القناة.',
      noRefresh: 'جوجل ما ادّاش إذن دايم. نلغي الإذن من إعدادات حساب جوجل ونربط تاني.',
      failed: 'الربط ما كملش. نجرّب تاني بعد شوية.',
    },

    create: {
      title: 'بث جديد',
      name: 'عنوان البث',
      namePlaceholder: 'مثلًا: مراجعة ليلة الامتحان',
      audience: 'مين يقدر يتفرّج',
      audiences: {
        everyone: 'كل طلبة المنصة',
        subscribers: 'مشتركين الكورس',
        month: 'مشتركين شهر معيّن',
      },
      audienceHints: {
        everyone: 'أي حساب مسجّل دخول على المنصة، معاه اشتراك أو لأ.',
        subscribers: 'اللي معاه اشتراك شغّال في الكورس كله أو في الترم. اللي شاري شهر لوحده أو اشتراكه منتهي مش هيدخل.',
        month: 'اللي شاري الشهر ده، واللي معاه اشتراك في الكورس كله أو في الترم بتاع الشهر.',
      },
      audienceEmpty: 'مفيش كورسات منشورة لسه.',
      monthCourse: 'كورس الشهر',
      month: 'الشهر',
      noMonths: 'الكورس ده مفيهوش شهور.',
      when: 'إمتى',
      now: 'دلوقتي',
      later: 'في ميعاد',
      at: 'الميعاد',
      deleteAfter: 'مسح التسجيل بعد',
      keep: 'من غير مسح',
      hours: (count: number) => `${n(count)} ساعات`,
      hours24: '٢٤ ساعة',
      submit: 'تجهيز البث',
      working: 'بيجهّز على يوتيوب…',
      needTitle: 'العنوان لازم ٣ حروف على الأقل.',
      needCourse: 'لازم كورس واحد على الأقل.',
      needMonth: 'لازم نختار الشهر.',
      needTime: 'الميعاد لازم يبقى بعد دلوقتي.',

      description: 'الوصف',
      descriptionReset: 'رجوع للقالب',
      descriptionHint: 'بيتملى من آخر وصف اتكتب هنا. الفصول بتتظبط بعد البث (أول سطر لازم يبدأ بـ 00:00).',
      thumbnail: 'الصورة المصغّرة (اختياري)',
      thumbnailPick: 'اختيار صورة',
      thumbnailChange: 'تغيير الصورة',
      thumbnailFailed: (reason: string) => `البث اتجهّز، بس الصورة ماترفعتش: ${reason}`,
      privacy: 'الظهور على يوتيوب',
      privacies: {
        unlisted: 'غير مُدرج — بالرابط بس',
        public: 'عام — يظهر في القناة كـ «قادم»',
      } as Record<string, string>,
      more: 'إعدادات يوتيوب (التصنيف، التاجز، اللغة، قائمة التشغيل)',
      test: 'تجربة',
      testHint: 'بث تجربة: محدش من الطلبة بيشوفه، مفيش إشعار ولا بانر «لايف دلوقتي»، وبيفضل غير مُدرج على يوتيوب.',
      testSubmit: 'تجهيز بث تجربة',
      madeForKids: 'مخصص للأطفال',
      madeForKidsHint: 'يوتيوب بيثبّت الاختيار ده وقت الإنشاء ومابيتغيّرش بعدها. «مخصص للأطفال» بيقفل شات يوتيوب والإعلانات المخصصة.',
      yes: 'أيوه',
      no: 'لأ',
    },

    /**
     * The house description — what YouTube Studio's description usually
     * carries: where to watch the rest, chapters, hashtags. `site` is the
     * stack's own address; no name, so every teacher's stack can use it as is.
     */
    descriptionTemplate: (site: string) =>
      [
        `📚 الشرح كامل والمراجعات والامتحانات على المنصة: ${site}`,
        '',
        '⏱️ الفصول:',
        '00:00 البداية',
        '05:00 الشرح',
        '45:00 أسئلة وحلول',
        '',
        '#ثانوية_عامة #البكالوريا #مراجعة #لايف',
      ].join('\n'),

    playlist: {
      label: 'قائمة التشغيل',
      none: 'من غير قائمة',
      loading: 'بيجيب القوايم…',
      empty: 'مفيش قوايم تشغيل على القناة.',
      reload: 'تحديث القوايم',
      hint: 'البث بيتضاف للقائمة دي على يوتيوب أول ما يتجهّز.',
    },

    languages: {
      ar: 'عربي',
      en: 'إنجليزي',
    } as Record<string, string>,

    session: {
      status: {
        scheduled: 'متجهّز لميعاده',
        waiting: 'مستني الإشارة',
        live: 'على الهوا',
        ended: 'خلص',
        deleted: 'التسجيل اتمسح',
      },
      signal: {
        good: 'الإشارة ممتازة',
        ok: 'الإشارة كويسة',
        bad: 'الإشارة ضعيفة',
        noData: 'مفيش إشارة',
      } as Record<string, string>,
      viewers: (count: number) => `${n(count)} بيتفرّج دلوقتي`,
      startsAt: (when: string) => `ميعاده ${when}`,
      startedAt: (when: string) => `بدأ ${when}`,
      endedAt: (when: string) => `خلص ${when}`,
      deletesAt: (when: string) => `التسجيل هيتمسح ${when}`,
      keeps: 'التسجيل متساب',
      audience: (titles: string) => `للمشتركين في: ${titles}`,
      audienceEveryone: 'لكل طلبة المنصة',
      audienceMonth: (month: string, course: string) => `لمشتركين ${month} — ${course}`,
      audienceMonthGone: 'الشهر بتاع البث ده اتمسح — محدش هيقدر يدخل لحد ما نختار جمهور تاني.',

      ingestTitle: 'بيانات البرنامج (OBS)',
      rtmpUrl: 'رابط السيرفر',
      streamKey: 'مفتاح البث',
      copy: 'نسخ',
      copied: 'اتنسخ ✓',
      keySecret: 'المفتاح ده سر — اللي معاه يقدر يبث على القناة.',
      howTo: [
        'في OBS: Settings ← Stream ← Service: Custom',
        'رابط السيرفر في Server، ومفتاح البث في Stream Key',
        'Start Streaming — والبث بيبدأ لوحده أول ما الإشارة توصل',
      ],

      start: 'بدء البث',
      starting: 'بيبدأ…',
      stop: 'قفل البث',
      stopping: 'بيقفل…',
      stopConfirm: 'نقفل البث؟ الطلبة هيخرجوا منه، والتسجيل هيفضل لحد ميعاد المسح.',
      remove: 'مسح',
      removeConfirm: 'نمسح البث ده؟ الفيديو هيتمسح من القناة ومن المنصة، ومفيش رجوع.',
      removing: 'بيتمسح…',
      refresh: 'تحديث',
      testBadge: 'تجربة',
      testNote: 'بث تجربة — مش ظاهر للطلبة ومفيش إشعار. الفرجة من «فتح صفحة البث».',
      openWatch: 'فتح صفحة البث',

      adBreak: 'فاصل إعلاني',
      adBreakSeconds: (seconds: number) => `${n(seconds)} ثانية`,
      adBreakConfirm: (seconds: number) => `نشغّل فاصل إعلاني ${n(seconds)} ثانية دلوقتي؟ الإعلان بيظهر للطلبة جوّه المنصة كمان.`,
      adBreakDone: 'الفاصل اتبعت ليوتيوب ✓ (بيبدأ خلال ثواني)',

      lesson: {
        title: 'حفظ التسجيل كدرس',
        hint: 'درس فيديو جديد في آخر الوحدة، بيشغّل التسجيل (ونسخة التابلت لما تجهز). الحفظ بيلغي مسح التسجيل.',
        noMirror: 'على المنصة دي مفيش نسخة احتياطية، فالدرس هيتشغّل من يوتيوب — والتسجيل لازم يفضل «غير مُدرج» أو «عام».',
        course: 'الكورس',
        section: 'الوحدة',
        noSections: 'الكورس ده مفيهوش وحدات.',
        name: 'اسم الدرس',
        publish: 'ينزل للطلبة على طول',
        submit: 'حفظ كدرس',
        working: 'بيتحفظ…',
        done: 'اتحفظ كدرس ✓',
        open: 'فتح الدرس',
        needSection: 'لازم نختار الوحدة.',
        needName: 'اسم الدرس لازم حرفين على الأقل.',
      },

      mirror: {
        none: '',
        waiting: 'نسخة التابلت هتتعمل بعد ما يوتيوب يجهّز التسجيل',
        working: 'نسخة التابلت بتتعمل…',
        ready: 'نسخة التابلت جاهزة ✓',
        failed: 'نسخة التابلت ما اتعملتش — التسجيل شغّال من يوتيوب للباقيين',
      },
    },

    settings: {
      title: 'إعدادات البث',
      open: 'الإعدادات',
      close: 'قفل الإعدادات',
      save: 'حفظ',
      saving: 'بيتحفظ…',
      saved: 'اتحفظ ✓',
      name: 'العنوان',
      description: 'الوصف',
      descriptionHint: 'بيظهر تحت الفيديو على يوتيوب. لحد ٥٠٠٠ بايت (الحرف العربي بحرفين)، ومن غير < أو >.',
      when: 'الميعاد',
      category: 'التصنيف',
      categories: {
        '27': 'تعليم',
        '28': 'علوم وتكنولوجيا',
        '22': 'أشخاص ومدوّنات',
        '24': 'ترفيه',
        '26': 'شروحات ونصايح',
        '25': 'أخبار',
      } as Record<string, string>,
      tags: 'التاجز',
      tagsHint: 'التاجز مفصولة بفاصلة.',
      privacy: 'مين يشوفه على يوتيوب',
      privacies: {
        unlisted: 'غير مُدرج — بالرابط بس (والمنصة)',
        public: 'عام — يظهر لأي حد على يوتيوب',
        private: 'خاص — محدش يشوفه على يوتيوب',
      } as Record<string, string>,
      privacyWarning: 'العام بيظهر لأي حد على يوتيوب. جوّه المنصة يفضل للمشتركين بس.',
      privateWarning: '«خاص» بيخفي الفيديو عن الطلبة كمان — بيتطبّق بعد ما البث يخلص ونسخة المنصة تجهز بس.',
      privateAfterEndWaits: 'هيتحوّل «خاص» أول ما نسخة المنصة تجهز.',
      shareLink: 'رابط المشاركة',
      dvr: 'الرجوع لورا أثناء البث (DVR)',
      latency: 'التأخير',
      latencies: {
        ultraLow: 'أقل تأخير (أحسن للتفاعل)',
        low: 'تأخير قليل',
        normal: 'عادي (أعلى جودة)',
      } as Record<string, string>,
      lockedOnceLive: 'بيتغيّر قبل ما البث يبدأ بس.',
      autoStart: 'يبدأ لوحده أول ما الإشارة توصل',
      autoStop: 'يقفل لوحده لما الإشارة تقف',
      afterEnd: 'بعد ما يخلص',
      privacyAfterEnd: 'تتغيّر الخصوصية لـ',
      privacyAfterEndKeep: 'زي ما هي',
      thumbnail: 'الصورة المصغّرة',
      thumbnailHint: 'JPG أو PNG لحد ٢ ميجا. يوتيوب بيطلب قناة متوثّقة عشان تتغيّر.',
      thumbnailUpload: 'رفع صورة',
      thumbnailUploading: 'بترفع…',
      thumbnailDone: 'الصورة اتغيّرت ✓',
      chat: 'الشات',
      chatEnabled: 'شات الطلبة تحت البث',
      youtubeChatIn: 'رسايل شات يوتيوب تظهر في المنصة',
      teacherToYoutube: 'ردودي تتبعت لشات يوتيوب كمان',
      studentsToYoutube: 'رسايل الطلبة تتبعت لشات يوتيوب (بتصرف من الحصة اليومية)',
      quotaNote: 'التواصل مع يوتيوب بيصرف من حصة يومية — لو خلصت، شات المنصة يفضل شغّال ويوتيوب بيقف لحد بكره.',
      language: 'لغة البث',
      madeForKids: 'مخصص للأطفال',
      madeForKidsFixed: 'بيتحدد وقت الإنشاء بس — يوتيوب مابيسمحش يتغيّر بعدها.',
      test: 'بث تجربة (للإدارة بس — من غير إشعار ولا بانر)',
      testLocked: 'بيتغيّر قبل ما البث يبدأ بس.',
      ads: 'الإعلانات',
      adsOptions: {
        keep: 'زي إعدادات القناة',
        off: 'من غير إعلانات',
        on: 'إعلانات — الفواصل بالزرار',
        auto: 'إعلانات — يوتيوب يحط الفواصل لوحده',
      } as Record<string, string>,
      adsHint: 'للقنوات اللي في برنامج شركاء يوتيوب بس. الإعلانات بتظهر للطلبة جوّه المنصة كمان.',
      chatSlow: 'وضع البطء',
      chatSlowOff: 'مقفول',
      chatSlowSeconds: (seconds: number) => (seconds >= 60 ? `رسالة كل ${n(seconds / 60)} دقيقة` : `رسالة كل ${n(seconds)} ثانية`),
      chatSubscribersOnly: 'الكتابة في الشات للمشتركين بس',
      chatSubscribersOnlyHint: 'اللي معاه اشتراك شغّال بس يكتب، والباقي يقرا.',
      cannot:
        'حاجات يوتيوب مابيسمحش بيها من برّه الاستوديو: إعدادات شات يوتيوب نفسه (قفله، وضع البطء، المشتركين بس)، تثبيت رسالة جوّه شات يوتيوب، وتغيير «مخصص للأطفال» بعد الإنشاء. وضع البطء والمشتركين بس هنا بيشتغلوا على شات المنصة.',
    },

    chat: {
      title: 'الشات',
      empty: 'لسه مفيش رسايل.',
      placeholder: 'رد على الشات…',
      send: 'إرسال',
      toYoutube: 'كمان على يوتيوب',
      pin: 'تثبيت',
      unpin: 'إلغاء التثبيت',
      remove: 'مسح',
      mute: 'كتم',
      unmute: 'إلغاء الكتم',
      muted: 'مكتوم',
      muteYoutubeConfirm: 'كتم ده على يوتيوب هيمنعه من الشات ٤ ساعات ويصرف ٢٠٠ وحدة من الحصة اليومية. نكمّل؟',
      clear: 'مسح الشات كله',
      clearConfirm: 'نمسح كل رسايل الشات ده؟ مفيش رجوع.',
      unmuteAll: 'إلغاء كتم الكل',
      youtubeMuteNote: 'كتم يوتيوب بيتشال لوحده بعد ٤ ساعات.',
      export: 'تنزيل الشات',
      fromYoutube: 'يوتيوب',
      sentToYoutube: 'اتبعت ليوتيوب',
      quota: (spent: number, cap: number) => `حصة يوتيوب النهارده: ${n(spent)} من ${n(cap)}`,
      off: 'شات الطلبة مقفول',
    },

    history: 'البثوث اللي فاتت',
    historyEmpty: 'مفيش بث لسه.',
    active: 'البث الحالي',

    errors: {
      generic: 'حصلت مشكلة، نجرّب تاني.',
      notConnected: 'القناة مش متربطة أو الإذن اتلغى من عند جوجل — نربطها تاني.',
      liveNotEnabled:
        'البث المباشر مش متفعّل على القناة. التفعيل بيتعمل مرة واحدة من يوتيوب ← «إنشاء» ← «بث مباشر»، وبياخد لحد ٢٤ ساعة.',
      quota: 'حصة يوتيوب اليومية انتهت، بتتجدد كل يوم حوالي الساعة ١٠ الصبح بتوقيت مصر.',
      throttled: 'طلبات كتير ورا بعض — دقيقة ونجرّب تاني.',
      notReady: 'يوتيوب لسه مش شايف إشارة من البرنامج — البث يبدأ أول ما الإشارة توصل.',
      lockedSetting: 'الإعداد ده بيتغيّر قبل ما البث يبدأ بس.',
      privateNoMirror: '«خاص» بيخفي الفيديو عن الطلبة كمان، لأن المنصة بتعرضه من يوتيوب. على المنصة دي مفيش نسخة احتياطية، فالاختيار ده مقفول.',
      privateWaitCopy: '«خاص» بيخفي الفيديو عن الطلبة لحد ما نسخة المنصة تجهز. الأنسب «بعد ما يخلص ← خاص»، وهيتحوّل لوحده أول ما النسخة تجهز.',
      partialSave: (what: string, reason: string) => `اتحفظ كل حاجة ماعدا ${what} — يوتيوب رد: ${reason}`,
      partialParts: {
        snippet: 'التصنيف والتاجز واللغة',
        playlist: 'قائمة التشغيل',
        ads: 'الإعلانات',
      } as Record<string, string>,
      descriptionTooLong: 'الوصف أطول من المسموح على يوتيوب (٥٠٠٠ بايت — الحرف العربي بحرفين).',
      angleBrackets: 'يوتيوب مابيقبلش العلامتين < و > في العنوان أو الوصف.',
      alreadyMuted: 'الحساب ده مكتوم على يوتيوب بالفعل — الكتم بيتشال لوحده بعد ٤ ساعات.',
      quotaChat: 'حصة يوتيوب اليومية للبث خلصت — شات المنصة شغّال، ويوتيوب بيرجع بكره.',
      youtube: (message: string) => `يوتيوب رد: ${message}`,
      monthMissing: 'الشهر ده مش موجود أو مش تبع كورس منشور — نختار شهر تاني.',
      testPublic: 'بث التجربة مايبقاش «عام» — عشان يوتيوب مايبعتش إشعار لمشتركين القناة.',
      testLocked: 'التجربة بتتغيّر قبل ما البث يبدأ بس.',
      notLive: 'الفاصل الإعلاني بيشتغل والبث على الهوا بس.',
      lessonExists: 'التسجيل ده اتحفظ كدرس قبل كده.',
      lessonNotEnded: 'التسجيل بيتحفظ كدرس بعد ما البث يخلص.',
      sectionMissing: 'الوحدة دي مش موجودة.',
    },
  },

  /* ── Students ─────────────────────────────────────────────────────────── */

  banner: {
    live: 'لايف دلوقتي',
    soon: 'لايف قرّب',
    startsAt: (when: string) => `هيبدأ ${when}`,
    cta: 'دخول البث',
  },

  watch: {
    back: 'رجوع',
    liveBadge: 'لايف',
    recordingBadge: 'تسجيل',
    waitingTitle: 'البث لسه مابدأش',
    waitingAt: (when: string) => `ميعاده ${when} — الصفحة هتشتغل لوحدها أول ما يبدأ.`,
    waitingSoon: 'هيبدأ خلال دقايق — الصفحة هتشتغل لوحدها أول ما يبدأ.',
    endedNoRecording: 'البث خلص.',
    deletedTitle: 'التسجيل اتمسح',
    deletedBody: 'تسجيل البث ده اتشال بعد المدة المحددة.',
    recordingUntil: (when: string) => `التسجيل متاح لحد ${when}`,
    notAllowedTitle: 'البث ده للمشتركين',
    notAllowedBody: 'البث متاح للمشتركين في الكورس بتاعه بس.',
    notFound: 'البث ده مش موجود.',
  },

  /* ── Chat (students) ──────────────────────────────────────────────────── */

  chat: {
    title: 'الشات',
    empty: 'لسه مفيش رسايل — أول سؤال ممكن يبقى منك.',
    placeholder: 'سؤال أو تعليق…',
    send: 'إرسال',
    teacher: 'المدرّس',
    anonymous: 'حساب من المنصة',
    /** A YouTube author with no name. Never «يوتيوب» on a student screen; the line already says «من برّه المنصة». */
    youtubeViewer: 'مشاهد',
    pinned: 'متثبّت',
    fromOutside: 'من برّه المنصة',
    off: 'الشات مقفول دلوقتي.',
    closed: 'الشات بيقفل لما البث يخلص.',
    muted: 'الكتابة في الشات مقفولة على الحساب ده في البث ده.',
    slow: 'ثواني بين كل رسالة والتانية.',
    slowFor: (seconds: number) => (seconds >= 60 ? `وضع البطء شغّال: رسالة كل ${n(seconds / 60)} دقيقة.` : `وضع البطء شغّال: رسالة كل ${n(seconds)} ثانية.`),
    subscribersOnly: 'الكتابة في الشات ده للمشتركين بس.',
    busy: 'الشات زحمة دلوقتي — ثواني ونبعت تاني.',
    failed: 'الرسالة ماوصلتش، نجرّب تاني.',
    reconnecting: 'بيرجع يتصل…',
  },

  /* ── Notifications ────────────────────────────────────────────────────── */

  notification: {
    title: (title: string) => `لايف دلوقتي: ${title}`,
    titleNoName: 'فيه بث لايف دلوقتي',
    body: 'البث بدأ — الدخول من المنصة.',
  },
} as const;
