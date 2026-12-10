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

  /**
   * The one-tap page a suspected link-preview fetcher (or a phone whose user
   * agent merely looks like one) gets instead of a burnt token. A human taps
   * «دخول» and is in; a preview bot never submits a form.
   */
  gate: {
    title: '{platform} — رابط دخول',
    body: 'رابط دخول على المنصة من غير باسورد، بيشتغل مرة واحدة. الدخول من الزرار ده:',
    action: 'دخول',
  },

  login: {
    /** The big «forgot password» door, under the form. */
    forgotTitle: 'نسيت كلمة السر؟ هنبعت كود على واتساب',
    forgotBody: 'رقم الموبايل بتاع الحساب، وكود من 6 أرقام بيوصل على الواتساب، وكلمة سر جديدة في دقيقة.',
    forgotAction: 'إرسال الكود',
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
      'لحساب اتعمله خروج وكلمة السر مش متفتكرة: رابط على واتساب رقم الحساب للدخول مرة واحدة من غير باسورد، صالح أسبوع. الرابط مابيظهرش هنا خالص.',
    send: 'إرسال رابط دخول',
    sending: 'جاري الإرسال…',
    results: {
      sent: 'اتبعت الرابط على الواتساب.',
      recent: 'فيه رابط اتبعت على الحساب ده في آخر 24 ساعة ({at}) — الإرسال التاني بعد ما تعدّي.',
      unavailable: 'رقم الواتساب بتاع المنصة مش مربوط أو وصل لحدّه النهارده. المحاولة تانية بعد شوية.',
      no_phone: 'الحساب ده مالوش رقم موبايل.',
      banned: 'الحساب ده موقوف.',
      not_student: 'الرابط للطلاب بس.',
      opted_out: 'رقم الحساب ده طالب إيقاف الرسايل، فمفيش إرسال عليه.',
      failed: 'الرابط ماتبعتش — المحاولة تاني بعد شوية.',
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
      recentlyLinked: 'رابط اتبعت في آخر 24 ساعة',
      empty: 'مفيش حد محتاج رابط دلوقتي.',
      name: 'الاسم',
      phone: 'الموبايل',
      year: 'السنة',
      cookieEndsAt: 'الكوكي بتخلص',
      lastSeenAt: 'آخر دخول',
      lastLinkAt: 'آخر رابط',
      never: '—',
      bulkSend: 'إرسال رابط دخول للكل ({count})',
      bulkConfirm:
        'هيتبعت رابط دخول لـ {count} حساب على الواتساب، واحد ورا التاني بنفس سرعة الحملات (عشان الرقم مايتقفلش). أي حساب اتبعت عليه رابط في آخر 24 ساعة، أو رقمه طالب إيقاف الرسايل، بيتعدّى.',
      bulkStart: 'بدء الإرسال',
      bulkStarted: 'بدأ الإرسال: {count} حساب. المتابعة من صفحة الحملات.',
      bulkNone: 'كل الحسابات اللي في القايمة اتبعت عليها رابط في آخر 24 ساعة.',
      bulkFailed: 'الإرسال مابدأش — المحاولة تاني بعد شوية.',
      openCampaign: 'متابعة الإرسال',
      openList: 'اتعملهم خروج',
    },

    /** The campaign row the bulk send creates, on the campaigns screen. */
    campaignName: 'روابط دخول — اتعملهم خروج ({date})',
  },
} as const;
