import { describe, expect, it } from 'vitest';
import { LiveCreateSchema, LiveSettingsSchema, utf8Bytes } from '@ayman/contracts/live';

describe('live title and description, as YouTube counts them', () => {
  it('measures the description in UTF-8 bytes — an Arabic letter is two', () => {
    expect(utf8Bytes('ب')).toBe(2);
    expect(LiveSettingsSchema.safeParse({ description: 'ب'.repeat(2_500) }).success).toBe(true);
    expect(LiveSettingsSchema.safeParse({ description: 'ب'.repeat(2_501) }).success).toBe(false);
    expect(LiveSettingsSchema.safeParse({ description: 'a'.repeat(5_000) }).success).toBe(true);
  });

  it('refuses < and > in a title or description', () => {
    expect(LiveSettingsSchema.safeParse({ description: 'شرح <b>' }).success).toBe(false);
    expect(LiveSettingsSchema.safeParse({ title: 'حصة <مراجعة>' }).success).toBe(false);
    expect(LiveSettingsSchema.safeParse({ title: 'حصة مراجعة' }).success).toBe(true);
  });

  it('holds a new broadcast’s title to the same rule', () => {
    const base = { courseIds: ['00000000-0000-4000-8000-000000000001'], scheduledStartAt: null, deleteAfterHours: 24 };
    expect(LiveCreateSchema.safeParse({ ...base, title: 'حصة <1>' }).success).toBe(false);
  });
});

describe('«مين يتفرّج» on create', () => {
  const COURSE = '11111111-1111-4111-8111-111111111111';
  const MONTH = '55555555-5555-4555-8555-555555555551';

  it('defaults to course subscribers with no month', () => {
    expect(LiveCreateSchema.parse({ title: 'حصة مراجعة', courseIds: [COURSE] })).toMatchObject({
      audience: 'subscribers',
      audienceMonthId: null,
    });
  });

  it('needs a course for subscribers, a month for month, neither for everyone', () => {
    expect(LiveCreateSchema.safeParse({ title: 'حصة مراجعة', courseIds: [] }).success).toBe(false);
    expect(LiveCreateSchema.safeParse({ title: 'حصة مراجعة', audience: 'month' }).success).toBe(false);
    expect(LiveCreateSchema.safeParse({ title: 'حصة مراجعة', audience: 'month', audienceMonthId: MONTH }).success).toBe(true);
    expect(LiveCreateSchema.safeParse({ title: 'حصة مراجعة', audience: 'everyone' }).success).toBe(true);
    expect(LiveCreateSchema.safeParse({ title: 'حصة مراجعة', audience: 'all', courseIds: [COURSE] }).success).toBe(false);
  });

  it('lets the settings change the audience', () => {
    expect(LiveSettingsSchema.safeParse({ audience: 'month', audienceMonthId: MONTH }).success).toBe(true);
    expect(LiveSettingsSchema.safeParse({ audience: 'subscribers', courseIds: [COURSE] }).success).toBe(true);
    expect(LiveSettingsSchema.safeParse({ audienceMonthId: 'not-a-uuid' }).success).toBe(false);
  });
});
