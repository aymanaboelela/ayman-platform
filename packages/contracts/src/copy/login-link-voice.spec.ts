import { describe, expect, it } from 'vitest';
import { loginLinkCopy } from '@ayman/contracts/copy/login-link';

/**
 * «رابط دخول» — the student-facing half (the WhatsApp message and the login
 * page's notices) must work for every reader: the platform never asks boy or
 * girl (CLAUDE.md §7). The admin half talks to staff — any of them — and
 * about a student, so it is held to the same rule, plus the «sent to him»
 * forms an admin screen reaches for. Whole tokens, the same tripwire
 * `password-reset-voice.spec.ts` uses.
 */
// Bare «غير» is left out on purpose: the message says «من غير باسورد»
// ("without"), the owner's own wording; the imperative is caught as «غيّر».
const MASCULINE_ONLY = new Set([
  'اكتب', 'ادخل', 'اضغط', 'دوس', 'تجاهل', 'غيّر', 'ابعت', 'استنى', 'جرّب',
  'راجع', 'افتح', 'خد', 'شوف', 'كلّم', 'كلم', 'تواصل', 'متقلقش', 'تقدر', 'هتلاقي',
  'طلبت', 'دخلت', 'متأكد', 'فاكر', 'عارف', 'ليك', 'معاك', 'بيك', 'فيك',
  'ابدأ', 'ابعتوا', 'اتبعتله', 'اتبعتلهم', 'هنبعتله', 'بيوصله', 'يدخل',
]);

function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

const tokens = (text: string) =>
  text
    // «…» is a quoted label, the student's own words — not the platform speaking.
    .replace(/«[^»]*»/g, ' ')
    .split(/[\s،.:؟!—\-\n]+/)
    .filter(Boolean);

describe('login link copy', () => {
  const studentFacing = [loginLinkCopy.message, ...strings(loginLinkCopy.gate), ...strings(loginLinkCopy.login)];
  const adminFacing = strings(loginLinkCopy.admin);

  it('never addresses the student in the masculine', () => {
    for (const line of studentFacing) {
      expect(tokens(line).filter((t) => MASCULINE_ONLY.has(t)), line).toEqual([]);
    }
  });

  it('never genders the admin reading it, or the student it is about', () => {
    for (const line of adminFacing) {
      expect(tokens(line).filter((t) => MASCULINE_ONLY.has(t)), line).toEqual([]);
    }
  });

  it('carries no password and no teacher name — only placeholders the server fills', () => {
    expect(loginLinkCopy.message).toContain('{platform}');
    expect(loginLinkCopy.message).toContain('{link}');
    expect(loginLinkCopy.message).not.toMatch(/كلمة السر|باسورد:/);
  });
});
