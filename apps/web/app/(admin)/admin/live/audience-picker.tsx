'use client';

import { useMemo } from 'react';
import { liveCopy } from '@ayman/contracts/copy/live';
import { LIVE_AUDIENCES, type LiveAdminState, type LiveAudience, type LiveSessionAdmin } from '@ayman/contracts/live';

const c = liveCopy.admin.create;

type Courses = LiveAdminState['courses'];

/** The form's side of «مين يتفرّج». `monthCourseId` is only the course whose months are listed. */
export interface AudienceValue {
  audience: LiveAudience;
  courseIds: string[];
  monthCourseId: string | null;
  audienceMonthId: string | null;
}

export const NEW_AUDIENCE: AudienceValue = { audience: 'subscribers', courseIds: [], monthCourseId: null, audienceMonthId: null };

export function audienceOfSession(session: LiveSessionAdmin): AudienceValue {
  const courseIds = session.courses.map((course) => course.id);
  return {
    audience: session.settings.audience,
    courseIds: session.settings.audience === 'subscribers' ? courseIds : [],
    monthCourseId: session.settings.audience === 'month' ? (courseIds[0] ?? null) : null,
    audienceMonthId: session.settings.audienceMonthId,
  };
}

/** Why the picked audience cannot be saved yet, or `null`. */
export function audienceProblem(value: AudienceValue): string | null {
  if (value.audience === 'subscribers' && value.courseIds.length === 0) return c.needCourse;
  if (value.audience === 'month' && !value.audienceMonthId) return c.needMonth;
  return null;
}

/** What the API is sent — only the picked mode's fields; the server clears the rest. */
export function audiencePayload(value: AudienceValue): { audience: LiveAudience; courseIds?: string[]; audienceMonthId: string | null } {
  if (value.audience === 'subscribers') return { audience: 'subscribers', courseIds: value.courseIds, audienceMonthId: null };
  if (value.audience === 'month') return { audience: 'month', audienceMonthId: value.audienceMonthId };
  return { audience: 'everyone', audienceMonthId: null };
}

export function sameAudience(left: AudienceValue, right: AudienceValue): boolean {
  if (left.audience !== right.audience) return false;
  if (left.audience === 'subscribers') {
    return left.courseIds.length === right.courseIds.length && left.courseIds.every((id) => right.courseIds.includes(id));
  }
  if (left.audience === 'month') return left.audienceMonthId === right.audienceMonthId;
  return true;
}

/**
 * Three choices, then what each needs: the courses for «مشتركين الكورس», a
 * course and one of its months for «مشتركين شهر معيّن», nothing for «كل
 * طلبة المنصة». Shared by the create card and the settings panel.
 */
export function AudiencePicker({
  name,
  courses,
  value,
  onChange,
}: {
  /** Radio group name — unique per form on the page. */
  name: string;
  courses: Courses;
  value: AudienceValue;
  onChange: (next: AudienceValue) => void;
}) {
  const byYear = useMemo(() => {
    const groups = new Map<number | null, Courses>();
    for (const course of courses) groups.set(course.year, [...(groups.get(course.year) ?? []), course]);
    return [...groups.entries()];
  }, [courses]);
  const withMonths = useMemo(() => courses.filter((course) => course.months.length > 0), [courses]);
  const monthCourse = courses.find((course) => course.id === value.monthCourseId) ?? null;

  const toggleCourse = (id: string) =>
    onChange({
      ...value,
      courseIds: value.courseIds.includes(id) ? value.courseIds.filter((item) => item !== id) : [...value.courseIds, id],
    });

  return (
    <fieldset className="live-field">
      <legend className="live-field__label">{c.audience}</legend>
      <div className="live-row">
        {LIVE_AUDIENCES.map((audience) => (
          <label key={audience} className={value.audience === audience ? 'live-chip live-chip--on' : 'live-chip'}>
            <input type="radio" name={`${name}-audience`} checked={value.audience === audience} onChange={() => onChange({ ...value, audience })} />
            {c.audiences[audience]}
          </label>
        ))}
      </div>
      <p className="live-muted live-small">{c.audienceHints[value.audience]}</p>

      {value.audience !== 'everyone' && courses.length === 0 ? <p className="live-muted">{c.audienceEmpty}</p> : null}

      {value.audience === 'subscribers' ? (
        <div className="live-courses">
          {byYear.map(([year, list]) => (
            <div key={String(year)} className="live-courses__group">
              {list.map((course) => (
                <label key={course.id} className={value.courseIds.includes(course.id) ? 'live-chip live-chip--on' : 'live-chip'}>
                  <input type="checkbox" checked={value.courseIds.includes(course.id)} onChange={() => toggleCourse(course.id)} />
                  {course.title}
                </label>
              ))}
            </div>
          ))}
        </div>
      ) : null}

      {value.audience === 'month' ? (
        <div className="live-courses">
          <span className="live-field__label">{c.monthCourse}</span>
          {withMonths.length === 0 ? <p className="live-muted">{c.noMonths}</p> : null}
          <div className="live-courses__group">
            {withMonths.map((course) => (
              <label key={course.id} className={value.monthCourseId === course.id ? 'live-chip live-chip--on' : 'live-chip'}>
                <input
                  type="radio"
                  name={`${name}-month-course`}
                  checked={value.monthCourseId === course.id}
                  onChange={() => onChange({ ...value, monthCourseId: course.id, audienceMonthId: null })}
                />
                {course.title}
              </label>
            ))}
          </div>
          {monthCourse ? (
            <>
              <span className="live-field__label">{c.month}</span>
              <div className="live-courses__group">
                {monthCourse.months.map((month) => (
                  <label key={month.id} className={value.audienceMonthId === month.id ? 'live-chip live-chip--on' : 'live-chip'}>
                    <input
                      type="radio"
                      name={`${name}-month`}
                      checked={value.audienceMonthId === month.id}
                      onChange={() => onChange({ ...value, audienceMonthId: month.id })}
                    />
                    {month.title}
                  </label>
                ))}
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </fieldset>
  );
}
