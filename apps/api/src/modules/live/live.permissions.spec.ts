const ENV = { APP_URL: 'https://teacher.example', BETTER_AUTH_SECRET: 's'.repeat(40) } as Record<string, string | undefined>;
jest.mock('../../config/env', () => ({ loadEnv: () => ENV }));

import { ForbiddenException } from '@nestjs/common';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator';
import { roleHasPermission, runWithAgentScope, setUserPermissionOverrides } from '../../auth/permissions';
import { LiveAdminChatController } from './live-chat.controller';
import { LiveAdminController } from './live.controller';
import { LiveService } from './live.service';

/**
 * Every permission «البث المباشر» decides INSIDE a handler — past the guard —
 * must be decided the way the guard decides: per ACCOUNT. Assistants are role
 * `owner` and are limited by a per-account «اقفل»; an agent key is narrower
 * than the account that made it. A role check sees neither, so it would let
 * a locked assistant publish a lecture, read the stream key, or watch a
 * subscribers-only broadcast as staff.
 */
const LIVE_ID = '00000001-0000-4000-8000-000000000000';
const SECTION = '77777777-7777-4777-8777-777777777777';
const user = (id: string, role: string) => ({ id, role, name: 'x', email: 'x@t.test' }) as AuthenticatedUser;
const overrides = (entries: Record<string, { allow?: string[]; deny?: string[] }>) =>
  setUserPermissionOverrides(
    new Map(Object.entries(entries).map(([id, e]) => [id, { allow: new Set(e.allow ?? []), deny: new Set(e.deny ?? []) }])),
  );
/** An agent key made by `userId`, holding only `permissions`. */
const asKey = <T>(userId: string, permissions: string[], fn: () => T): T => runWithAgentScope({ userId, permissions: new Set(permissions) }, fn);

beforeEach(() => overrides({}));
afterAll(() => overrides({}));

it('the owner role holds these by default — so each refusal below is the account’s lock, not the role', () => {
  for (const permission of ['lesson:write', 'social:publish', 'social:read']) expect(roleHasPermission('owner', permission)).toBe(true);
});

describe('«حفظ التسجيل كدرس» — lesson:write, per account', () => {
  const saveAsLesson = jest.fn(async () => ({ id: LIVE_ID }));
  const controller = new LiveAdminChatController({} as never, { saveAsLesson } as unknown as LiveService, {} as never);
  const body = { sectionId: SECTION, title: 'مراجعة', publish: true };
  beforeEach(() => saveAsLesson.mockClear());

  it('refuses an assistant whose «المحاضرات» is locked, before anything is created', () => {
    overrides({ a1: { deny: ['lesson:write'] } });
    expect(() => controller.saveLesson(user('a1', 'owner'), LIVE_ID, body)).toThrow(ForbiddenException);
    expect(saveAsLesson).not.toHaveBeenCalled();
  });

  it('refuses an agent key that may publish on the channel but not write lessons — even the teacher’s own', () => {
    expect(() => asKey('t1', ['social:publish'], () => controller.saveLesson(user('t1', 'admin'), LIVE_ID, body))).toThrow(ForbiddenException);
    expect(saveAsLesson).not.toHaveBeenCalled();
  });

  it('lets an unlocked assistant through, and a key that holds lesson:write', async () => {
    await controller.saveLesson(user('a2', 'owner'), LIVE_ID, body);
    await asKey('t1', ['social:publish', 'lesson:write'], () => controller.saveLesson(user('t1', 'admin'), LIVE_ID, body));
    expect(saveAsLesson).toHaveBeenCalledTimes(2);
  });
});

describe('the stream key — social:publish, per account', () => {
  const state = jest.fn(async (revealKey: boolean) => ({ revealKey }));
  const one = jest.fn(async (_id: string, revealKey: boolean) => ({ revealKey }));
  const controller = new LiveAdminController({ state, one } as unknown as LiveService);

  it('is withheld from an assistant whose «النشر» is locked', async () => {
    overrides({ a1: { deny: ['social:publish'] } });
    await expect(controller.state(user('a1', 'owner'))).resolves.toEqual({ revealKey: false });
    await expect(controller.one(user('a1', 'owner'), LIVE_ID)).resolves.toEqual({ revealKey: false });
  });

  it('is withheld from a read-only agent key, even the teacher’s', async () => {
    await expect(asKey('t1', ['social:read'], () => controller.state(user('t1', 'admin')))).resolves.toEqual({ revealKey: false });
    await expect(asKey('t1', ['social:read'], () => controller.one(user('t1', 'admin'), LIVE_ID))).resolves.toEqual({ revealKey: false });
  });

  it('is shown to an unlocked assistant', async () => {
    await expect(controller.state(user('a2', 'owner'))).resolves.toEqual({ revealKey: true });
  });
});

describe('staff entry to a broadcast — social:read, per account', () => {
  // `everyone` + a rehearsal admits no student, and reads nothing to say so.
  const row = { audience: 'everyone', courseIds: [], audienceMonthId: null, test: true };
  const service = new LiveService(
    {} as never, {} as never, {} as never, {} as never, {} as never, {} as never, {} as never, {} as never, {} as never, {} as never,
  );

  it('turns away an assistant whose social:read is locked — they are just a viewer then', async () => {
    overrides({ a1: { deny: ['social:read'] } });
    await expect(service.assertCanWatch({ id: 'a1', role: 'owner' }, row)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('turns away an agent key without social:read', async () => {
    await expect(asKey('t1', ['homework:review'], () => service.assertCanWatch({ id: 't1', role: 'admin' }, row))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('lets unlocked staff look', async () => {
    await expect(service.assertCanWatch({ id: 'a2', role: 'owner' }, row)).resolves.toBeUndefined();
  });
});
