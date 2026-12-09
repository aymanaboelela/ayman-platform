import { createHash, randomBytes } from 'node:crypto';
import {
  LOGIN_LINK_RESEND_GAP_HOURS,
  LOGIN_LINK_TTL_SECONDS,
  type LoginLinkRefusal,
} from '@ayman/contracts/admin/login-link';
import { normalizeEgyptianPhone } from '@ayman/contracts/phone';
import type { Prisma, PrismaClient } from '../generated/prisma/client';

/**
 * The pure half of «رابط دخول» (`@ayman/contracts/admin/login-link`). The
 * endpoint that opens a link is a Better Auth plugin (`login-link.plugin.ts`),
 * and `better-auth/api` is ESM-only and unreachable from Jest — the same split
 * as `owner-sign-in.ts` — so every decision about a token lives here.
 *
 * ## Storage
 *
 * One `verifications` row per link:
 *
 *   id          `login-link:<sha256(token)>` — the primary key, so a hash
 *               collision or a double insert cannot make two live rows
 *   identifier  `login-link` while it can be opened, `login-link:used` after
 *   value       the user id it opens — the token is bound to it
 *   expiresAt   issue time + `LOGIN_LINK_TTL_SECONDS`
 *
 * Only the hash is stored. A plain SHA-256 is enough — not a slow KDF and not
 * an HMAC — because the input is 256 random bits, not a password: there is no
 * dictionary to walk. A database dump therefore holds no working link.
 *
 * Burning is a single conditional `UPDATE` (`identifier: live → used`), so two
 * opens racing on one token cannot both see `count = 1`. Used rows are kept,
 * not deleted, because they are also what the 24-hour resend gap counts.
 */

export const LOGIN_LINK_LIVE = 'login-link';
export const LOGIN_LINK_USED = 'login-link:used';

/** 32 bytes of base64url, no padding. */
const TOKEN_SHAPE = /^[A-Za-z0-9_-]{43}$/;

export function generateLoginLinkToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashLoginLinkToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

export function loginLinkRowId(hash: string): string {
  return `${LOGIN_LINK_LIVE}:${hash}`;
}

/**
 * What both halves need from Prisma — the client or a transaction client.
 * Narrow on purpose: the specs implement exactly this.
 */
export type LoginLinkStore = Pick<PrismaClient, 'user' | 'verification' | 'marketingOptOut' | '$executeRaw'> & {
  $transaction<T>(fn: (tx: LoginLinkStore) => Promise<T>): Promise<T>;
};

export type IssueResult =
  | { status: 'issued'; token: string; rowId: string; phone: string; expiresAt: Date }
  | { status: 'recent'; lastSentAt: Date }
  | { status: 'banned' | 'not_student' | 'no_phone' | 'opted_out' };

/**
 * Mints one link for a student, or says why not. The caller sends it; nothing
 * here talks to WhatsApp, so a link is never minted for a send that the
 * caller then decides not to make — the order is check, mint, send.
 *
 * Serialised per user with an advisory lock: the single «ابعت رابط دخول»
 * button and the bulk campaign can reach the same student in the same second,
 * and the resend gap must hold across both.
 */
export async function issueLoginLink(prisma: LoginLinkStore, userId: string, now = new Date()): Promise<IssueResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, bannedAt: true, phoneNumber: true },
  });
  // A missing account reads as «not a student»: nothing to send to either way.
  if (!user || user.role !== 'student') return { status: 'not_student' };
  if (user.bannedAt) return { status: 'banned' };
  // The number the link is SENT to — the account's current one, normalised the
  // way `marketing_opt_outs` stores it — is the number the opt-out is checked
  // against. Checking a queued or remembered number instead lets a «قف» on the
  // current number through.
  const phone = normalizeEgyptianPhone(user.phoneNumber ?? '');
  if (!phone) return { status: 'no_phone' };
  const optedOut = await prisma.marketingOptOut.findUnique({ where: { phone }, select: { phone: true } });
  if (optedOut) return { status: 'opted_out' };

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`login-link:${userId}`}))`;

    const last = await tx.verification.findFirst({
      where: {
        identifier: { in: [LOGIN_LINK_LIVE, LOGIN_LINK_USED] },
        value: userId,
        createdAt: { gt: new Date(now.getTime() - LOGIN_LINK_RESEND_GAP_HOURS * 3600_000) },
      },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    if (last) return { status: 'recent' as const, lastSentAt: last.createdAt };

    const token = generateLoginLinkToken();
    const rowId = loginLinkRowId(hashLoginLinkToken(token));
    const expiresAt = new Date(now.getTime() + LOGIN_LINK_TTL_SECONDS * 1000);
    await tx.verification.create({
      data: { id: rowId, identifier: LOGIN_LINK_LIVE, value: userId, expiresAt, createdAt: now },
    });
    return { status: 'issued' as const, token, rowId, phone, expiresAt };
  });
}

export type ConsumeResult =
  | { ok: true; userId: string }
  | { ok: false; reason: Exclude<LoginLinkRefusal, 'invalid'>; userId: string }
  | { ok: false; reason: 'invalid' };

/**
 * Burns a token and says whose account it opens.
 *
 * An expired token is NOT burned into `used`: the refusal reason is what the
 * login page shows, and «اتفتح قبل كده» on a link nobody opened would send a
 * student hunting for who used their account.
 *
 * A student banned after the link went out is refused even though the token
 * is burnt — the ban is the newer decision.
 */
export async function consumeLoginLink(prisma: LoginLinkStore, token: string, now = new Date()): Promise<ConsumeResult> {
  if (!TOKEN_SHAPE.test(token)) return { ok: false, reason: 'invalid' };
  const id = loginLinkRowId(hashLoginLinkToken(token));

  const burnt = await prisma.verification.updateMany({
    where: { id, identifier: LOGIN_LINK_LIVE, expiresAt: { gt: now } },
    data: { identifier: LOGIN_LINK_USED },
  });

  const row = await prisma.verification.findUnique({ where: { id }, select: { identifier: true, value: true } });
  if (!row) return { ok: false, reason: 'invalid' };
  const userId = row.value;
  if (burnt.count !== 1) {
    return { ok: false, reason: row.identifier === LOGIN_LINK_USED ? 'used' : 'expired', userId };
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, bannedAt: true } });
  if (!user || user.role !== 'student' || user.bannedAt) return { ok: false, reason: 'blocked', userId };
  return { ok: true, userId };
}

/** Narrowing helper for callers holding the generated client. */
export const asLoginLinkStore = (prisma: PrismaClient | Prisma.TransactionClient): LoginLinkStore =>
  prisma as unknown as LoginLinkStore;
