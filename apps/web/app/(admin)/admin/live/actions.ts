'use server';

import {
  LiveSessionAdminSchema,
  type LiveCreateInput,
  type LiveSettingsInput,
  type LiveSessionAdmin,
} from '@ayman/contracts/live';
import { YoutubeConnectStartSchema, type YoutubeConnectStart } from '@ayman/contracts/youtube/studio';
import { liveCopy } from '@ayman/contracts/copy/live';
import { AdminApiError, adminGet, adminSend, adminSendVoid } from '@/lib/admin-api';
import { liveErrorText } from '@/lib/live/errors';
import { revalidatePath } from '@/lib/revalidate-screen';

/**
 * Every call behind «البث المباشر», as Server Actions returning a plain
 * result — the shape `admin/youtube/actions.ts` uses, so a refusal is a
 * sentence on the screen and never a thrown error page.
 */

export type ActionResult<T> = { ok: true; data: T } | { ok: false; message: string; status: number | null };

const PATH = '/admin/live';
const one = (id: string, tail = '') => `/api/admin/live/${encodeURIComponent(id)}${tail}`;

async function attempt<T>(work: () => Promise<T>, revalidate = false): Promise<ActionResult<T>> {
  try {
    const data = await work();
    if (revalidate) revalidatePath(PATH);
    return { ok: true, data };
  } catch (error) {
    if (error instanceof AdminApiError) {
      return { ok: false, message: liveErrorText(error.status, error.payload), status: error.status };
    }
    return { ok: false, message: liveCopy.admin.errors.generic, status: null };
  }
}

/** Linking the channel — the studio's own route, open to `live` too. */
export async function startConnectAction(): Promise<ActionResult<YoutubeConnectStart>> {
  return attempt(() => adminSend('POST', '/api/admin/youtube/oauth/start', undefined, YoutubeConnectStartSchema));
}

export async function createLiveAction(input: LiveCreateInput): Promise<ActionResult<LiveSessionAdmin>> {
  return attempt(() => adminSend('POST', '/api/admin/live', input, LiveSessionAdminSchema), true);
}

export async function refreshLiveAction(id: string): Promise<ActionResult<LiveSessionAdmin>> {
  return attempt(() => adminGet(one(id), LiveSessionAdminSchema));
}

export async function transitionLiveAction(id: string, to: 'live' | 'ended'): Promise<ActionResult<LiveSessionAdmin>> {
  return attempt(() => adminSend('POST', one(id, '/transition'), { to }, LiveSessionAdminSchema), true);
}

export async function deleteLiveAction(id: string): Promise<ActionResult<null>> {
  return attempt(async () => {
    await adminSendVoid('DELETE', one(id));
    return null;
  }, true);
}

/** «إعدادات البث» — only the fields that changed; the API makes one YouTube call for them. */
export async function updateLiveSettingsAction(id: string, input: LiveSettingsInput): Promise<ActionResult<LiveSessionAdmin>> {
  return attempt(() => adminSend('POST', one(id, '/settings'), input, LiveSessionAdminSchema), true);
}
