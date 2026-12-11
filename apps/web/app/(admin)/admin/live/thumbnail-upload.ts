import { liveCopy } from '@ayman/contracts/copy/live';
import { LiveSessionAdminSchema, type LiveSessionAdmin } from '@ayman/contracts/live';
import { post } from '@/lib/upload-client';
import { liveErrorText } from '@/lib/live/errors';

/** YouTube's thumbnail ceiling, checked here so a 5 MB photo is refused before it is sent. */
export const THUMBNAIL_MAX_BYTES = 2 * 1024 * 1024;

/**
 * `thumbnails.set` through the API. A browser upload, not a Server Action:
 * a Server Action body stops at 1 MB, and a thumbnail may be two.
 * Shared by the create card (right after the broadcast exists) and the
 * settings panel.
 */
export async function uploadThumbnail(
  id: string,
  file: File,
): Promise<{ ok: true; session: LiveSessionAdmin | null } | { ok: false; message: string }> {
  if (file.size > THUMBNAIL_MAX_BYTES) return { ok: false, message: liveCopy.admin.settings.thumbnailHint };
  const response = await post(`/api/admin/live/${encodeURIComponent(id)}/thumbnail`, file);
  if (!response) return { ok: false, message: liveCopy.admin.errors.generic };
  let body: unknown;
  try {
    body = JSON.parse(response.body);
  } catch {
    body = undefined;
  }
  if (response.status < 200 || response.status >= 300) return { ok: false, message: liveErrorText(response.status, body) };
  const parsed = LiveSessionAdminSchema.safeParse(body);
  return { ok: true, session: parsed.success ? parsed.data : null };
}
