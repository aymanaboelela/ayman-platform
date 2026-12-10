import type Redis from 'ioredis';
import type { MediaUrlResolver } from '../../common/media/media-url';
import type { PrismaService } from '../../prisma/prisma.service';
import { hashLoginLinkToken, LOGIN_LINK_LIVE, loginLinkRowId } from '../../auth/login-link';
import { CampaignRunner } from './campaign-runner.service';
import type { WhatsappDeviceService } from './whatsapp-device.service';

/**
 * «رابط دخول» bulk — a campaign with `loginLink: true` sends every recipient
 * their OWN one-time link, minted at send time, through the same paced runner
 * as any campaign.
 */
for (const [key, value] of Object.entries({
  API_PORT: '3999',
  APP_URL: 'https://platform.example',
  MEDIA_ORIGIN: 'https://media.platform.example',
  DATABASE_URL: 'postgresql://u:p@127.0.0.1:1/d?schema=app',
  DIRECT_DATABASE_URL: 'postgresql://u:p@127.0.0.1:1/d?schema=app',
  REDIS_URL: 'redis://127.0.0.1:1',
  BETTER_AUTH_SECRET: 'campaign-runner-login-link-spec-0123456789',
  BETTER_AUTH_URL: 'https://platform.example',
})) {
  process.env[key] ??= value;
}

const NOW = new Date('2026-12-10T12:00:00.000Z');

const campaign = {
  id: 'campaign-ll',
  status: 'running' as const,
  channel: 'whatsapp' as const,
  loginLink: true,
  createdById: 'admin-1',
  nextSendAt: new Date(NOW.getTime() - 60_000),
  minDelaySeconds: 45,
  maxDelaySeconds: 120,
  batchSize: 20,
  batchPauseMinutes: 15,
  dailyCap: 100,
  windowStartHour: 0,
  windowEndHour: 24,
  sentInBatch: 0,
  sentToday: 0,
  dayKey: '2026-12-10',
  body: 'template only',
  imageAssetId: null,
  linkUrl: null,
  audience: {},
  dailyCoupon: null,
};

function harness(opts: { recentLinkAt?: Date | null; sendFails?: boolean; optedOut?: string[] } = {}) {
  const verifications = new Map<string, { id: string; identifier: string; value: string }>();
  const recipientUpdate = jest.fn().mockResolvedValue(undefined);
  const send = opts.sendFails
    ? jest.fn().mockRejectedValue(new Error('socket closed'))
    : jest.fn().mockResolvedValue({ messageId: 'M1' });

  const prisma: Record<string, unknown> = {
    marketingCampaign: { findFirst: jest.fn().mockResolvedValue(campaign), update: jest.fn().mockResolvedValue(campaign) },
    marketingRecipient: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue({ id: 'r1', phone: '+201000000000', name: 'طالب', userId: 'u1', attempts: 0 }),
      update: recipientUpdate,
    },
    marketingOptOut: {
      findUnique: jest.fn(async ({ where }: { where: { phone: string } }) =>
        (opts.optedOut ?? []).includes(where.phone) ? { phone: where.phone } : null,
      ),
    },
    mediaAsset: { findUnique: jest.fn().mockResolvedValue(null) },
    // The account's CURRENT number differs from the queued one on purpose.
    user: { findUnique: jest.fn().mockResolvedValue({ id: 'u1', role: 'student', bannedAt: null, phoneNumber: '+201111111111' }) },
    $executeRaw: jest.fn().mockResolvedValue(1),
    verification: {
      findFirst: jest.fn().mockResolvedValue(opts.recentLinkAt ? { createdAt: opts.recentLinkAt } : null),
      create: jest.fn(async ({ data }: { data: { id: string; identifier: string; value: string } }) => {
        verifications.set(data.id, { ...data });
        return data;
      }),
      updateMany: jest.fn(async ({ where, data }: { where: { id: string; identifier: string }; data: Record<string, string> }) => {
        const row = verifications.get(where.id);
        if (!row || row.identifier !== where.identifier) return { count: 0 };
        Object.assign(row, data);
        return { count: 1 };
      }),
    },
  };
  prisma.$transaction = jest.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn(prisma));

  const device = {
    enabled: true,
    send,
    assertWithinCeiling: jest.fn().mockResolvedValue(undefined),
    status: jest.fn().mockResolvedValue({ state: 'connected' }),
  } as unknown as WhatsappDeviceService;
  const redis = { set: jest.fn().mockResolvedValue('OK'), del: jest.fn().mockResolvedValue(1) } as unknown as Redis;
  const mediaUrl = { resolve: (key: string) => `https://media/${key}` } as MediaUrlResolver;
  const audit = { record: jest.fn().mockResolvedValue({}) };

  const runner = new CampaignRunner(
    prisma as unknown as PrismaService,
    device,
    redis,
    mediaUrl,
    undefined as never,
    undefined as never,
    audit as never,
  );
  return { runner, send, recipientUpdate, verifications, audit };
}

describe('CampaignRunner — login-link campaigns', () => {
  beforeAll(() => jest.useFakeTimers().setSystemTime(NOW));
  afterAll(() => jest.useRealTimers());

  it("sends the recipient their own one-time link, to the account's current number", async () => {
    const { runner, send, verifications, recipientUpdate, audit } = harness();
    await runner.tick();

    expect(send).toHaveBeenCalledTimes(1);
    const { phone, text } = send.mock.calls[0][0] as { phone: string; text: string };
    expect(phone).toBe('+201111111111');
    const token = /token=([A-Za-z0-9_-]{43})/.exec(text)?.[1];
    expect(token).toBeDefined();
    // On the stack's own origin — whatever APP_URL this run has: the block
    // above only fills it when unset (`??=`), and CI sets it to localhost.
    expect(text).toContain(new URL('/api/auth/login-link?token=', process.env.APP_URL).toString());
    // Stored hashed and live, bound to the recipient's account.
    expect(verifications.get(loginLinkRowId(hashLoginLinkToken(token!)))).toMatchObject({ identifier: LOGIN_LINK_LIVE, value: 'u1' });
    expect(recipientUpdate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'sent' }) }));
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'student:login-link-issue', resourceId: 'u1' }));
  });

  it('skips a student who got a link in the last 24 hours, and sends nothing', async () => {
    const { runner, send, recipientUpdate } = harness({ recentLinkAt: new Date(NOW.getTime() - 3_600_000) });
    await runner.tick();

    expect(send).not.toHaveBeenCalled();
    expect(recipientUpdate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'skipped' }) }));
  });

  it('revokes the minted link when WhatsApp refuses the send, so the retry is not blocked by the gap', async () => {
    const { runner, verifications } = harness({ sendFails: true });
    await runner.tick();

    const rows = [...verifications.values()];
    expect(rows).toHaveLength(1);
    expect(rows[0].identifier).not.toBe(LOGIN_LINK_LIVE);
  });
  it('checks «قف» on the number the link would go to, not the queued one', async () => {
    // Current number opted out → skipped, nothing minted, nothing sent.
    const stopped = harness({ optedOut: ['+201111111111'] });
    await stopped.runner.tick();
    expect(stopped.send).not.toHaveBeenCalled();
    expect(stopped.verifications.size).toBe(0);
    expect(stopped.recipientUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'skipped', error: 'طلب إيقاف' }) }),
    );

    // Only the OLD queued number opted out → the current one still gets its link.
    const moved = harness({ optedOut: ['+201000000000'] });
    await moved.runner.tick();
    expect(moved.send).toHaveBeenCalledTimes(1);
    expect((moved.send.mock.calls[0][0] as { phone: string }).phone).toBe('+201111111111');
  });
});
