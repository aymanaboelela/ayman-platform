import { z } from '@ayman/contracts/zod';

/**
 * Flag DECLARATIONS. The database holds only values, so:
 *   - a flag that exists in the table but not here is ignored entirely, and
 *   - a flag declared here but never written reads as `defaultValue`.
 * That asymmetry is what makes deleting a flag safe — you delete the
 * declaration and the row becomes inert rather than becoming an unknown.
 */
export interface FlagDeclaration {
  key: string;
  descriptionAr: string;
  defaultValue: boolean;
  /**
   * The value a NON-Ayman stack starts with, when it differs from
   * `defaultValue` — the same «off by default on everyone else» that
   * `defaultForTenant` means in `admin/entitlements.ts` (`quizGame`).
   *
   * Only read where a row is CREATED (`FlagsService.onModuleInit` and the
   * seed), through `IS_AYMAN` on the API. After that the row is the teacher's:
   * his toggle from `/admin/flags` wins, and a deploy never rewrites it. A
   * flag without this field behaves exactly as it always did.
   */
  defaultForTenant?: boolean;
}

export const FLAG_DECLARATIONS = [
  { key: 'catalog.showComingSoon', descriptionAr: 'إظهار الكورسات اللي لسه مش متاحة', defaultValue: false },
  { key: 'quiz.practiceMode', descriptionAr: 'تفعيل وضع التدريب في الاختبارات', defaultValue: true },
  { key: 'quiz.showReviewAfterSubmit', descriptionAr: 'عرض المراجعة بعد تسليم الاختبار', defaultValue: true },
  { key: 'player.trackProgress', descriptionAr: 'تسجيل تقدم مشاهدة الدروس', defaultValue: true },
  { key: 'onboarding.askParentPhones', descriptionAr: 'السؤال عن أرقام ولي الأمر', defaultValue: true },
  { key: 'home.showTestimonials', descriptionAr: 'إظهار آراء الطلبة في الصفحة الرئيسية', defaultValue: false },
  { key: 'sessions.enforceDeviceLimit', descriptionAr: 'تطبيق حد الأجهزة المسموح بها', defaultValue: false },
  /*
   * «ساحة التحدي» — ماتش مباشر بين طالبين. اتعملت للستاك الأصلي بطلب صاحبه
   * («المنصة بتاعتي»)، فمفتوحة عنده (`IS_AYMAN`) ومقفولة على أي ستاك تاني لحد
   * ما المدرّس يفتحها من `/admin/flags` — والتنانين في لوحتها ورا
   * `aymanOnly` مهما حصل.
   */
  {
    key: 'arena.enabled',
    descriptionAr: 'ساحة التحدي: ماتش مباشر بين طالبين على أسئلة الكورس',
    defaultValue: true,
    defaultForTenant: false,
  },
  /*
   * «دفتر غلطاتي» — كل سؤال غلط فيه الطالب في أي كويز، مجمّع في مكان واحد،
   * وبيديله يعيد الاختبار عليه لحد ما يثبّته. اتعملت بطلب صاحب الستاك الأصلي
   * («أي غلطة في أي كويز»)، فمفتوحة عنده ومقفولة على أي ستاك تاني لحد ما
   * المدرّس يفتحها من `/admin/flags` — نفس منطق `arena.enabled` بالظبط.
   */
  {
    key: 'mistakes.enabled',
    descriptionAr: 'دفتر غلطاتي: كل سؤال غلط فيه الطالب، وإعادة الاختبار عليه',
    defaultValue: true,
    defaultForTenant: false,
  },
  /**
   * «اختبارات مجانية» — the public, no-account self-test per lesson
   * (`/practice`, `GET /api/practice/*`). Off on a new stack: an empty section
   * is worse than none, so a teacher switches it on once they have sets.
   */
  {
    key: 'practice.enabled',
    descriptionAr: 'اختبارات مجانية على كل درس (بحساب مجاني)',
    defaultValue: true,
    defaultForTenant: false,
  },
  /**
   * «الشهر بيفضل مع الطالب» on a stack that sells each month as its own
   * course («كورس الشهر التاني») with the old thirty-day plan. Ayman sells
   * curriculum months (`CourseMonth`), which are open-ended by construction,
   * so on his stack this changes nothing. On a teacher whose monthly course
   * IS the month's content, thirty days meant the content a student paid for
   * locked itself a month later (2026-11-01: 57 students on Adel and Sabry).
   * On: a MONTHLY course-wide purchase writes `validUntil: null`. Quarterly
   * and yearly keep their dates.
   */
  {
    key: 'payments.monthlyNeverExpires',
    descriptionAr: 'الاشتراك الشهري بيفضل مع الطالب على طول (مابيخلصش بعد ٣٠ يوم)',
    defaultValue: false,
  },
  /**
   * «مرشد الاشتراك» — the first-visit guide (`apps/web/components/guide`): a
   * dialog that walks a NEW visitor from «which year?» to the checkout, then a
   * helper circle beside the register form and the real payment steps.
   *
   * A FLAG and not an entitlement, on purpose. It has no API surface — it
   * reads the public catalogue and hands over to the checkout that already
   * exists — so an entitlement key for it would lock nothing, which is exactly
   * what `entitlements-coverage.spec.ts` refuses. It is a display switch, like
   * `home.showTestimonials`, and the teacher can turn it off the day a dialog
   * is not wanted.
   *
   * On for the original stack, off on every other until its teacher opens it
   * — same shape as `arena.enabled`. Nothing in it is his: the face and the
   * name are the stack's own mark and `TENANT_DISPLAY_NAME`, and the recorded
   * voice and the dragon stay behind `IS_AYMAN` (an opened stack gets the same
   * guide, text only).
   *
   * ⚠️ The web does NOT read this through `isEnabled()` below: a missing row
   * there answers `defaultValue`, which would switch the guide ON for a
   * tenant whose API has not booted the new declaration yet. See
   * `apps/web/lib/flags.ts`.
   */
  {
    key: 'guide.firstVisit',
    descriptionAr: 'مرشد الاشتراك: نافذة للزائر الجديد بتمشّيه من الصف للدفع، ومساعد صغير جنب التسجيل والدفع',
    defaultValue: true,
    defaultForTenant: false,
  },
] as const satisfies readonly FlagDeclaration[];

export type FlagKey = (typeof FLAG_DECLARATIONS)[number]['key'];

export const FeatureFlagSchema = z.object({
  key: z.string(),
  descriptionAr: z.string(),
  enabled: z.boolean(),
  updatedAt: z.string(),
});

export const FeatureFlagListSchema = z.array(FeatureFlagSchema);
export type FeatureFlag = z.infer<typeof FeatureFlagSchema>;
export type FeatureFlagList = z.infer<typeof FeatureFlagListSchema>;

export const FeatureFlagPatchSchema = z.object({ enabled: z.boolean() }).strict();

/** Undeclared keys and missing rows both resolve to the declared default. */
export function isEnabled(flags: FeatureFlagList, key: FlagKey): boolean {
  const declaration = FLAG_DECLARATIONS.find((entry) => entry.key === key);
  if (!declaration) return false;
  return flags.find((flag) => flag.key === key)?.enabled ?? declaration.defaultValue;
}
