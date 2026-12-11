import type { LiveAudience } from '@ayman/contracts/live';
import type { AccessScope, Prisma } from '../../generated/prisma/client';
import { grantLiveness, type GrantWindow } from '../entitlement/grant-liveness';

/**
 * «مين يتفرّج» — who may watch one broadcast, use its chat, see it on the
 * «لايف دلوقتي» banner and be told it went live. One rule, four doors:
 * `LiveService.assertCanWatch` / `watch` / `nowFor` and `notifyAudience`.
 *
 * The rule is turned into a `Rule` once, then either matched in memory
 * against one student's grants (`ruleAdmits`) or turned into the grant query
 * that finds everyone it admits (`ruleGrantWhere`). Both read the SAME
 * `Rule`, so the banner and the notification can never disagree with the
 * watch page about who is in.
 *
 * Why not `EntitlementService.resolveCourseAccess` (the gate before
 * 2026-12-10): it answers «any access to this course at all», which counts
 * a `course_month` grant — and month grants are open-ended (no `validUntil`),
 * so whoever once bought ONE month of a course could watch every broadcast
 * for it forever. The owner's three audiences say exactly which grants count.
 *
 * Partial scopes (`section`, `lesson`) never open a broadcast.
 */

export interface AudienceRow {
  audience: string;
  courseIds: readonly string[];
  audienceMonthId: string | null;
  /**
   * «تجربة» — a rehearsal admits NO student, whatever the audience says:
   * no watch page, no chat, no banner, no notification. Staff still pass
   * (`assertCanWatch` lets `social:read` through before any rule).
   */
  test?: boolean;
}

export interface AudienceCourse {
  id: string;
  subjectId: string;
  requiresGrant: boolean;
  status: string;
}

export interface AudienceMonth {
  id: string;
  courseId: string;
  termId: string | null;
}

export interface AudienceFacts {
  courses: ReadonlyMap<string, AudienceCourse>;
  months: ReadonlyMap<string, AudienceMonth>;
}

export type Rule =
  | { kind: 'everyone' }
  | { kind: 'nobody' }
  | {
      kind: 'grants';
      /** `course` and `term` grants on these courses count. */
      courseIds: string[];
      /** `term` grants must name this term — `null` = any term of `courseIds`. */
      termId: string | null;
      /** «مدرّس المادة» grants on these subjects count (a full subscription). */
      subjectIds: string[];
      /** A `course_month` grant counts only for this month — `null` = none do. */
      monthId: string | null;
      /** A free course in the audience: the platform-wide grant opens it. */
      platform: boolean;
    };

export function audienceOf(row: AudienceRow): LiveAudience {
  return row.audience === 'everyone' || row.audience === 'month' ? row.audience : 'subscribers';
}

export function audienceRule(row: AudienceRow, facts: AudienceFacts): Rule {
  if (row.test) return { kind: 'nobody' };
  const audience = audienceOf(row);
  if (audience === 'everyone') return { kind: 'everyone' };

  if (audience === 'month') {
    // A month deleted since (SET NULL), or whose course is gone or
    // unpublished, admits nobody — never «everyone who has the course».
    const month = row.audienceMonthId ? facts.months.get(row.audienceMonthId) : undefined;
    const course = month ? facts.courses.get(month.courseId) : undefined;
    if (!month || !course || course.status !== 'published') return { kind: 'nobody' };
    return {
      kind: 'grants',
      courseIds: [course.id],
      // A month grouped under a term is covered by THAT term's subscription;
      // an ungrouped month (made before terms) by any term of its course.
      termId: month.termId,
      subjectIds: [course.subjectId],
      monthId: month.id,
      platform: !course.requiresGrant,
    };
  }

  const courses = [...new Set(row.courseIds)]
    .map((id) => facts.courses.get(id))
    .filter((course): course is AudienceCourse => course !== undefined && course.status === 'published');
  if (courses.length === 0) return { kind: 'nobody' };
  return {
    kind: 'grants',
    courseIds: courses.map((course) => course.id),
    termId: null,
    subjectIds: [...new Set(courses.map((course) => course.subjectId))],
    monthId: null,
    platform: courses.some((course) => !course.requiresGrant),
  };
}

export interface AudienceGrant extends GrantWindow {
  scope: AccessScope;
  courseId: string | null;
  subjectId: string | null;
  termId: string | null;
  monthId: string | null;
}

/** Whether one of these grants is live and one the rule counts. */
export function ruleAdmits(rule: Rule, grants: readonly AudienceGrant[], now: Date): boolean {
  if (rule.kind === 'everyone') return true;
  if (rule.kind === 'nobody') return false;
  return grants.some((grant) => {
    if (grantLiveness(grant, now) !== 'live') return false;
    switch (grant.scope) {
      case 'course':
        return grant.courseId !== null && rule.courseIds.includes(grant.courseId);
      case 'term':
        return (
          grant.courseId !== null &&
          rule.courseIds.includes(grant.courseId) &&
          (rule.termId === null || grant.termId === rule.termId)
        );
      case 'subject_teacher':
        return grant.subjectId !== null && rule.subjectIds.includes(grant.subjectId);
      case 'course_month':
        return rule.monthId !== null && grant.monthId === rule.monthId;
      case 'platform':
        return rule.platform;
      default:
        return false;
    }
  });
}

/** The live-grant query for everyone a `grants` rule admits — `ruleAdmits` as SQL. */
export function ruleGrantWhere(rule: Extract<Rule, { kind: 'grants' }>, now: Date): Prisma.AccessGrantWhereInput {
  const scopes: Prisma.AccessGrantWhereInput[] = [
    { scope: 'course', courseId: { in: rule.courseIds } },
    { scope: 'term', courseId: { in: rule.courseIds }, ...(rule.termId !== null ? { termId: rule.termId } : {}) },
  ];
  if (rule.subjectIds.length) scopes.push({ scope: 'subject_teacher', subjectId: { in: rule.subjectIds } });
  if (rule.monthId !== null) scopes.push({ scope: 'course_month', monthId: rule.monthId });
  if (rule.platform) scopes.push({ scope: 'platform' });
  return {
    revokedAt: null,
    validFrom: { lte: now },
    AND: [{ OR: scopes }, { OR: [{ validUntil: null }, { validUntil: { gt: now } }] }],
  };
}
