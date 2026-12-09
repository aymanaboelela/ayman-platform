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
      audienceHint: 'المشتركين في الكورسات دي بس — اللي اشتراكه منتهي مش هيدخل.',
      audienceEmpty: 'مفيش كورسات منشورة لسه.',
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
      needTime: 'الميعاد لازم يبقى بعد دلوقتي.',
    },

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

      mirror: {
        none: '',
        waiting: 'نسخة التابلت هتتعمل بعد ما يوتيوب يجهّز التسجيل',
        working: 'نسخة التابلت بتتعمل…',
        ready: 'نسخة التابلت جاهزة ✓',
        failed: 'نسخة التابلت ما اتعملتش — التسجيل شغّال من يوتيوب للباقيين',
      },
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
      youtube: (message: string) => `يوتيوب رد: ${message}`,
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

  /* ── Notifications ────────────────────────────────────────────────────── */

  notification: {
    title: (title: string) => `لايف دلوقتي: ${title}`,
    titleNoName: 'فيه بث لايف دلوقتي',
    body: 'البث بدأ — الدخول من المنصة.',
  },
} as const;
