/**
 * «رابط دخول» — every string around the one-time sign-in link
 * (`@ayman/contracts/admin/login-link`): the WhatsApp message, the login
 * page's notices, and the two admin screens.
 *
 * ⚠️ No teacher name anywhere in here: the message opens with `{platform}`,
 * filled from `tenantName(copy.site.platformName)` on the server, so every
 * stack signs it with its own name (CLAUDE.md §2). Never gendered (§7) —
 * `login-link-voice.spec.ts` trips on the usual imperatives.
 */
export const loginLinkCopy = {
  /**
   * Short on purpose: it is read on a lock screen. No password in it, ever —
   * the link IS the credential, and it works once.
   */
  message: '{platform}\nده رابط دخولك على المنصة من غير باسورد — بيشتغل مرة واحدة:\n{link}\nصالح {days} أيام. الرابط ده سرّي، محدش من المنصة هيطلبه.',

  login: {
    /** The big «forgot password» door, under the form. */
    forgotTitle: 'نسيت كلمة السر؟ هنبعت كود على واتساب',
    forgotBody: 'رقم الموبايل بتاع الحساب، وكود من 6 أرقام بيوصل على الواتساب، وكلمة سر جديدة في دقيقة.',
    forgotAction: 'ابعتوا الكود',
    /** `?link=` on `/login` — a link that did not sign anyone in. */
    refused: {
      used: 'رابط الدخول ده اتفتح قبل كده — بيشتغل مرة واحدة بس. كود على الواتساب من «نسيت كلمة السر؟» تحت بيرجّع الحساب في دقيقة.',
      expired: 'رابط الدخول ده خلصت مدته. كود على الواتساب من «نسيت كلمة السر؟» تحت بيرجّع الحساب في دقيقة.',
      invalid: 'رابط الدخول ده مش شغّال. كود على الواتساب من «نسيت كلمة السر؟» تحت بيرجّع الحساب في دقيقة.',
      blocked: 'الحساب ده موقوف. رسالة للفريق على الواتساب لو فيه حاجة غلط.',
    },
  },

  admin: {
    sectionTitle: 'رابط دخول من غير باسورد',
    sectionLead:
      'لو الطالب خرج من حسابه ومش فاكر كلمة السر: بيوصله رابط على الواتساب يدخل بيه مرة واحدة، صالح أسبوع. الرابط مابيظهرش هنا خالص.',
    send: 'ابعت رابط دخول',
    sending: 'بنبعت…',
    results: {
      sent: 'اتبعت الرابط على الواتساب.',
      recent: 'اتبعتله رابط في آخر 24 ساعة ({at}) — مش هنبعت تاني قبل كده.',
      unavailable: 'رقم الواتساب بتاع المنصة مش مربوط أو وصل لحدّه النهارده. جرّب بعد شوية.',
      no_phone: 'الحساب ده مالوش رقم موبايل.',
      banned: 'الحساب ده موقوف.',
      not_student: 'الرابط للطلاب بس.',
      failed: 'مقدرناش نبعت الرابط — جرّب تاني.',
    },

    list: {
      title: 'اتعملهم خروج',
      lead:
        'طلاب دخلوا قبل 4 ديسمبر ومافتحوش المنصة من ساعتها: الكوكي القديمة بتاعتهم بتتمسح بعد 90 يوم من الدخول، والحساب نفسه شغّال. رابط دخول بيرجّعهم من غير باسورد.',
      withinDays: 'وكمان اللي هيخرجوا خلال',
      days: 'يوم',
      apply: 'عرض',
      expired: 'خرجوا خلاص',
      upcoming: 'هيخرجوا قريب',
      recentlyLinked: 'اتبعتلهم رابط في آخر 24 ساعة',
      empty: 'مفيش حد محتاج رابط دلوقتي.',
      name: 'الاسم',
      phone: 'الموبايل',
      year: 'السنة',
      cookieEndsAt: 'الكوكي بتخلص',
      lastSeenAt: 'آخر دخول',
      lastLinkAt: 'آخر رابط',
      never: '—',
      bulkSend: 'ابعت رابط دخول للكل ({count})',
      bulkConfirm:
        'هيتبعت رابط دخول لـ {count} طالب على الواتساب، واحد ورا التاني بنفس سرعة الحملات (عشان الرقم مايتقفلش). اللي اتبعتله رابط في آخر 24 ساعة مش هيتبعتله تاني.',
      bulkStart: 'ابدأ الإرسال',
      bulkStarted: 'بدأ الإرسال: {count} طالب. المتابعة من صفحة الحملات.',
      bulkNone: 'كل اللي في القايمة اتبعتلهم رابط في آخر 24 ساعة.',
      bulkFailed: 'مقدرناش نبدأ الإرسال — جرّب تاني.',
      openCampaign: 'متابعة الإرسال',
      openList: 'اتعملهم خروج',
    },

    /** The campaign row the bulk send creates, on the campaigns screen. */
    campaignName: 'روابط دخول — اتعملهم خروج ({date})',
  },
} as const;
