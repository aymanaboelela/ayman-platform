import { isFeatureEnabled } from '../../common/entitlements';
import { courseBookHidden } from './course-book';

jest.mock('../../common/entitlements', () => ({ isFeatureEnabled: jest.fn(() => true) }));

const featureOn = isFeatureEnabled as jest.MockedFunction<typeof isFeatureEnabled>;

/**
 * `courseBookHidden` — the dashboard's term-book picker stays away only when
 * the admin took the book off the course, NOT merely because the course never
 * had a book of its own (three of his four live courses).
 */
describe('courseBookHidden', () => {
  afterEach(() => featureOn.mockReturnValue(true));

  it('is not hidden for a course with no linked book', () => {
    expect(courseBookHidden({ book: null })).toBe(false);
  });

  it('is not hidden for a live linked book placed on the course', () => {
    expect(courseBookHidden({ book: { isActive: true, showOnCourse: true } })).toBe(false);
  });

  it('is hidden when the linked book is «قسم الكتب بس»', () => {
    expect(courseBookHidden({ book: { isActive: true, showOnCourse: false } })).toBe(true);
  });

  it('is hidden when the linked book is switched off', () => {
    expect(courseBookHidden({ book: { isActive: false, showOnCourse: true } })).toBe(true);
  });

  it('is hidden on a stack with the books feature off', () => {
    featureOn.mockReturnValue(false);
    expect(courseBookHidden({ book: null })).toBe(true);
  });
});
