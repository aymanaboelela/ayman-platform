'use server';

import {
  LoginLinkBulkResultSchema,
  LoginLinkBulkSchema,
  LoginLinkSendResultSchema,
  type LoginLinkBulkResult,
  type LoginLinkSendResult,
} from '@ayman/contracts/admin/login-link';
import { adminSend } from '@/lib/admin-api';

/**
 * «رابط دخول» — the two sends. Neither ever sees a token: the API mints it and
 * hands it straight to WhatsApp, and answers only with what happened.
 */
export async function sendLoginLinkAction(userId: string): Promise<LoginLinkSendResult | { status: 'failed' }> {
  try {
    return await adminSend('POST', `/api/admin/students/${encodeURIComponent(userId)}/login-link`, {}, LoginLinkSendResultSchema);
  } catch {
    return { status: 'failed' };
  }
}

export async function startLoginLinkBulkAction(withinDays: number): Promise<LoginLinkBulkResult | null> {
  try {
    const body = LoginLinkBulkSchema.parse({ withinDays });
    return await adminSend('POST', '/api/admin/login-links/bulk', body, LoginLinkBulkResultSchema);
  } catch {
    return null;
  }
}
