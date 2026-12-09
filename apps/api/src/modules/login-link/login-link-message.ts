import { LOGIN_LINK_PATH, LOGIN_LINK_TTL_SECONDS } from '@ayman/contracts/admin/login-link';
import { copy } from '@ayman/contracts/copy';
import { loginLinkCopy } from '@ayman/contracts/copy/login-link';
import { formatCopy } from '@ayman/contracts/format';
import type { AuditService } from '../../audit/audit.service';
import { issueLoginLink, LOGIN_LINK_LIVE, type IssueResult, type LoginLinkStore } from '../../auth/login-link';
import { tenantName } from '../../common/tenant';

/** The link itself — `APP_URL` + the Better Auth path, the token as `?token=`. */
export function loginLinkUrl(appUrl: string, token: string): string {
  const url = new URL(LOGIN_LINK_PATH, appUrl);
  url.searchParams.set('token', token);
  return url.toString();
}

/** The WhatsApp text. Signed with THIS stack's name, never a literal one. */
export function renderLoginLinkMessage(appUrl: string, token: string): string {
  return formatCopy(loginLinkCopy.message, {
    platform: tenantName(copy.site.platformName),
    link: loginLinkUrl(appUrl, token),
    days: LOGIN_LINK_TTL_SECONDS / 86_400,
  });
}

export type MintResult =
  | { ok: true; text: string; phone: string; rowId: string }
  | { ok: false; result: Exclude<IssueResult, { status: 'issued' }> };

/**
 * Mint one link and its message, and write the `issue` audit row. Shared by
 * the single «ابعت رابط دخول» button and the bulk campaign so both obey the
 * same resend gap and leave the same trail. The audit row names the link by
 * an 8-character prefix of its hash — enough to match it to a `use`, useless
 * as a credential.
 */
export async function mintLoginLinkMessage(input: {
  prisma: LoginLinkStore;
  audit: Pick<AuditService, 'record'> | undefined;
  appUrl: string;
  userId: string;
  actorUserId: string | null;
  via: 'single' | 'bulk';
  campaignId?: string;
  now?: Date;
}): Promise<MintResult> {
  const issued = await issueLoginLink(input.prisma, input.userId, input.now);
  if (issued.status !== 'issued') return { ok: false, result: issued };

  if (input.audit) {
    try {
      await input.audit.record({
        action: 'student:login-link-issue',
        resourceType: 'user',
        resourceId: input.userId,
        outcome: 'success',
        actorUserId: input.actorUserId,
        metadata: {
          via: input.via,
          link: issued.rowId.slice(LOGIN_LINK_LIVE.length + 1, LOGIN_LINK_LIVE.length + 9),
          expiresAt: issued.expiresAt.toISOString(),
          ...(input.campaignId ? { campaignId: input.campaignId } : {}),
        },
      });
    } catch {
      // The audit chain serialises on a lock; a missing row must not cost the student their way back in.
    }
  }

  return { ok: true, text: renderLoginLinkMessage(input.appUrl, issued.token), phone: issued.phone, rowId: issued.rowId };
}

/**
 * Undo a mint whose message never left. Without this, a failed send would
 * hold the 24-hour resend gap shut over a link nobody received.
 */
export async function revokeUnsentLoginLink(prisma: LoginLinkStore, rowId: string): Promise<void> {
  await prisma.verification.updateMany({
    where: { id: rowId, identifier: LOGIN_LINK_LIVE },
    data: { identifier: 'login-link:unsent', value: '' },
  });
}
