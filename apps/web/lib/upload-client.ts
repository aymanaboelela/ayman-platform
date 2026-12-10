'use client';

import {
  MAX_AVATAR_BYTES,
  MAX_DOCUMENT_BYTES,
  MAX_UPLOAD_BYTES,
  MediaAssetSchema,
  type MediaAsset,
} from '@ayman/contracts/admin/media';
import {
  MessageAttachmentInputSchema,
  type MessageAttachmentInput,
} from '@ayman/contracts/assistant/conversation';
import { z } from 'zod';
import { CSRF_HEADER, readCsrfToken } from '@/lib/csrf';
import { compressImage } from '@/lib/image-compress';

/**
 * File uploads, sent from the BROWSER straight to the API.
 *
 * ## Why not a Server Action, which is what this replaced
 *
 * A Next Server Action buffers its whole payload in the server's memory before
 * the function body runs, so it is capped — `serverActions.bodySizeLimit`,
 * **1 MB by default**, and this project never set it. Every upload in the
 * admin went through one, which meant the real ceiling was 1 MB no matter what
 * the API or the screen said.
 *
 * Measured on the course cover field, 2026-08-08, same image at four sizes:
 *
 *     2 KB     → saved
 *     515 KB   → saved
 *     1,056 KB → nothing happened, no error anywhere
 *     3 MB     → nothing happened, no error anywhere
 *
 * The screen was promising 8 MB for an image and 200 MB for a deck. So a
 * course cover off a phone never saved, and «أضف مادة» — which only enables
 * once a document has uploaded — could never enable for a real lecture PDF.
 * Reported twice, as «لما بغير الصوره متعملتش» and «بيعمل لودنج وبعد مدة مش
 * بتظهر»; the earlier round of testing missed it because a small test PNG is
 * under 1 MB and passes.
 *
 * Raising `bodySizeLimit` to 95 MB was the one-line alternative and is worse:
 * Next would hold the whole file in memory, hand it to the action, which would
 * then re-send it to the API, which buffers it AGAIN for the magic-byte sniff.
 * Two copies of a 95 MB deck on a small VPS is an out-of-memory kill, and the
 * request has to cross the process boundary either way.
 *
 * Posting from the browser removes the middle hop entirely. `next.config.ts`
 * already rewrites `/api/:path*` to the API origin, so this is still a
 * same-origin request: the session cookie rides along, `__Host-` stays intact,
 * no CORS, and the CSRF convention is the same one every other client call
 * uses. The ceilings below are then the API's own, which is what the UI has
 * been claiming all along.
 *
 * ## Why XMLHttpRequest rather than fetch
 *
 * `fetch` cannot report UPLOAD progress — `ReadableStream` request bodies are
 * still not usable for this in Safari, and duplex streaming is not what a
 * progress bar needs anyway. XHR has had `upload.onprogress` forever. A 60 MB
 * deck over a phone connection is a minute of silence otherwise, and silence
 * during an upload is exactly the complaint this whole change is fixing.
 */

const DocumentUploadSchema = z.object({
  storageKey: z.string(),
  filename: z.string(),
  mime: z.string(),
  sizeBytes: z.number().int().positive(),
});

export type UploadedDocument = z.infer<typeof DocumentUploadSchema>;

/**
 * Why an upload did not happen — a closed set, so callers map it to Arabic
 * once instead of pattern-matching English server prose at each call site.
 *
 * `tooLarge` is raised HERE, before a single byte goes out, whenever the file
 * is over the endpoint's ceiling. Uploading 90 MB in order to be told it was
 * too big is a minute of someone's life and a minute of the server's.
 */
export type UploadFailure = 'tooLarge' | 'badType' | 'unreadable' | 'network' | 'failed';

export type UploadOutcome<T> = { ok: true; value: T } | { ok: false; reason: UploadFailure };

/** The API's English refusal → one of the reasons above. */
export function classify(status: number, body: string): UploadFailure {
  // 413 can come from the API, from Nest's own body parser, or from a reverse
  // proxy that never let the request through — and a proxy's 413 is an HTML
  // page with no JSON message to read, which is why the STATUS is checked
  // before the body.
  if (status === 413) return 'tooLarge';

  let message = '';
  try {
    const parsed: unknown = JSON.parse(body);
    if (parsed && typeof parsed === 'object' && 'message' in parsed) {
      message = String((parsed as { message: unknown }).message).toLowerCase();
    }
  } catch {
    // Not JSON — fall through to the generic reason rather than guessing from
    // an HTML error page.
  }

  if (message.includes('too large')) return 'tooLarge';
  // «not AN allowed image type» is the magic-byte gate's own wording — the
  // bytes are not a picture — and `'not allowed'` alone never matched it, so
  // that refusal used to fall through to the generic «couldn't upload».
  if (
    message.includes('not allowed') ||
    message.includes('not an allowed image') ||
    message.includes('unsupported')
  )
    return 'badType';
  if (message.includes('could not be processed') || message.includes('not an allowed document'))
    return 'unreadable';
  return 'failed';
}

export function post(
  path: string,
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<{ status: number; body: string } | null> {
  return new Promise((resolve) => {
    const request = new XMLHttpRequest();
    request.open('POST', path);
    // Same-origin through the `/api/:path*` rewrite, so the session cookie is
    // sent by default; this is belt-and-braces for the day someone points
    // NEXT_PUBLIC_MEDIA_ORIGIN somewhere else.
    request.withCredentials = true;
    /*
     * The presence of a custom header IS the CSRF control — a cross-site HTML
     * form cannot add one, and a cross-origin fetch that tries triggers a
     * preflight the API never answers. `CsrfGuard` also checks Origin and
     * Sec-Fetch-Site. The cookie value is echoed so the server could tighten
     * this into a real double-submit check later with no client change.
     */
    request.setRequestHeader(CSRF_HEADER, readCsrfToken() || 'browser-upload');

    if (onProgress) {
      request.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(event.loaded / event.total);
      };
    }

    // `null` means the request never completed — offline, DNS, a dropped
    // connection mid-upload. Distinct from a refusal, because the file may be
    // perfectly fine and worth retrying unchanged.
    request.onerror = () => resolve(null);
    request.onabort = () => resolve(null);
    request.ontimeout = () => resolve(null);
    request.onload = () => resolve({ status: request.status, body: request.responseText });

    const body = new FormData();
    body.set('file', file, file.name);
    request.send(body);
  });
}

/**
 * Fire-and-forget telemetry for an upload that did NOT succeed.
 *
 * Until this existed a failed upload set a generic message on screen and left
 * NO trace anywhere — so a student reporting «الصورة مش بترفع» could not be
 * matched to a `tooLarge`, a `badType` or a dropped connection, and a
 * device-specific failure (a locked tablet WebView, an odd HEIC) was invisible.
 * It posts to the same `/api/errors` log the error boundary uses: `@Public()`,
 * grouped server-side on a fingerprint, so a flood collapses into one counted
 * row. `route` is the PAGE the student is on — a pathname, as the schema
 * demands; the API path, the file's size/type and the reason ride in `stack`,
 * and the browser's User-Agent is read server-side off the request header.
 *
 * Wrapped so that a telemetry failure can never become the student's SECOND
 * error, on the one screen where they are trying to send money.
 */
function reportUploadFailure(
  apiPath: string,
  reason: UploadFailure,
  original: File,
  sentBytes: number,
  status?: number,
): void {
  try {
    const route =
      typeof location !== 'undefined' && location.pathname.startsWith('/') ? location.pathname : '/';
    void fetch('/api/errors', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        kind: 'client',
        route,
        message: `upload failed (${reason})${status ? ` http ${status}` : ''} → ${apiPath}`.slice(0, 1000),
        // A stable per-reason digest, so every `tooLarge` groups into one row
        // apart from every `badType` — the shape of the problem at a glance.
        digest: `upload-${reason}`,
        stack: JSON.stringify({
          reason,
          status: status ?? null,
          apiPath,
          fileType: original.type || null,
          fileName: original.name,
          originalBytes: original.size,
          sentBytes,
        }).slice(0, 4000),
      }),
    }).catch(() => {});
  } catch {
    /* telemetry must never break an upload */
  }
}

async function upload<T>(
  path: string,
  file: File,
  maxBytes: number,
  parse: (json: unknown) => T,
  onProgress?: (fraction: number) => void,
  /**
   * Shrink the image in the browser first — see `compressImage`.
   *
   * Opt-IN, and the split is by who is holding the device. A student uploading
   * a transfer screenshot, a homework page or an avatar is on a phone, on
   * mobile data, sending a file the camera wrote; the picture only has to stay
   * READABLE. An admin uploading a course cover or replacing a library asset is
   * publishing artwork that gets rendered large, and re-encoding it down to
   * 1600px would quietly degrade every cover on the platform.
   *
   * ⚠️ Compression runs BEFORE the size check on purpose. Checking first would
   * refuse a 9 MB phone photo that compresses to 400 KB — a refusal the student
   * cannot act on, on the last step of an order they have already paid for.
   */
  compress = false,
): Promise<UploadOutcome<T>> {
  const payload = compress ? await compressImage(file) : file;
  if (payload.size > maxBytes) {
    reportUploadFailure(path, 'tooLarge', file, payload.size);
    return { ok: false, reason: 'tooLarge' };
  }

  const response = await post(path, payload, onProgress);
  if (!response) {
    reportUploadFailure(path, 'network', file, payload.size);
    return { ok: false, reason: 'network' };
  }
  if (response.status < 200 || response.status >= 300) {
    const reason = classify(response.status, response.body);
    reportUploadFailure(path, reason, file, payload.size, response.status);
    return { ok: false, reason };
  }

  try {
    return { ok: true, value: parse(JSON.parse(response.body)) };
  } catch {
    // A 2xx whose body is not the shape the contract promises is a real
    // failure, not a success to paper over — the caller would otherwise store
    // an undefined storage key.
    reportUploadFailure(path, 'failed', file, payload.size, response.status);
    return { ok: false, reason: 'failed' };
  }
}

/**
 * An image for a cover, a poster or the media library. Re-encoded to WebP by
 * the API.
 *
 * Resolves the WHOLE asset, not just its storage key. `MediaKeyField` stores
 * the key (a course cover column holds one), but every settings slot stores
 * the asset ID — and a picker that has just uploaded an image needs to select
 * it without a second round trip to find out what it was called.
 */
export function uploadImage(
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<UploadOutcome<MediaAsset>> {
  return upload('/api/media', file, MAX_UPLOAD_BYTES, (json) => MediaAssetSchema.parse(json), onProgress);
}

/**
 * Re-crop: new bytes for an asset that is already in the library.
 *
 * The asset ID survives, so every reference to it — a branding slot, the OG
 * image, a home block — follows the new crop with nothing to re-point. The
 * STORAGE KEY does not survive, which is why the parsed asset is handed back:
 * a caller rendering the old key would show the old crop from cache for as
 * long as `immutable` says it may.
 */
export function replaceImage(
  assetId: string,
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<UploadOutcome<MediaAsset>> {
  return upload(
    `/api/admin/media/${encodeURIComponent(assetId)}/replace`,
    file,
    MAX_UPLOAD_BYTES,
    (json) => MediaAssetSchema.parse(json),
    onProgress,
  );
}

/**
 * The signed-in student's own profile photo.
 *
 * Its ceiling is `MAX_AVATAR_BYTES` (2 MB) — deliberately below the general
 * one, because this is the only upload path open to every account rather than
 * to the handful with `media:write`. That made the Server Action bug worse
 * here than anywhere: the window between 1 MB and 2 MB was photos the product
 * explicitly allows, refused with nothing on screen at all. A phone camera
 * lands in that window constantly.
 */
export function uploadAvatar(
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<UploadOutcome<{ image: string }>> {
  return upload(
    '/api/profile/avatar',
    file,
    MAX_AVATAR_BYTES,
    (json) => z.object({ image: z.string() }).parse(json),
    onProgress,
    /* The tightest ceiling on the platform (2 MB) meeting the widest audience
       — every student, straight off a phone camera. Compressing first turns a
       refusal they cannot act on into an upload that just works. */
    true,
  );
}

/** A lesson material: PDF, PowerPoint, Word or Excel. */
export function uploadDocument(
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<UploadOutcome<UploadedDocument>> {
  return upload(
    '/api/media/documents',
    file,
    MAX_DOCUMENT_BYTES,
    (json) => DocumentUploadSchema.parse(json),
    onProgress,
  );
}

/**
 * A file the instructor is attaching to a reply — a picture OR a document.
 *
 * ## One endpoint for both kinds, unlike everything above
 *
 * Every other function here maps to one pipeline because the caller already
 * knows which it wants: a course cover is an image, a lesson material is a
 * document. A message is neither — «يبعت PDF أو صورة عادي» is one button on
 * one composer — and making the browser choose the endpoint would put that
 * routing decision on the least trustworthy side of the wire. The API picks
 * the pipeline from the extension and then re-derives the truth from the
 * bytes, so a `.pdf` that is really a PNG is refused rather than mis-filed.
 *
 * The client-side ceiling is therefore the LARGER of the two. The 8 MiB image
 * cap still exists and is applied by the API; what is given up is the
 * before-a-byte-goes-out rejection for an oversized image, which would need
 * this function to sniff the extension — the exact split-brain the paragraph
 * above is avoiding. A 9 MB photo makes one wasted round trip and comes back
 * `tooLarge`; a 200 MB video is still stopped here.
 *
 * `MessageAttachmentInputSchema` rather than a local shape: what comes back is
 * posted STRAIGHT into the reply body, and parsing it against the contract the
 * API will re-validate is what stops a 2xx of the wrong shape from becoming an
 * `undefined` storage key on a student's screen.
 */
/**
 * Step one of the Vodafone Cash subscribe flow — the screenshot of the
 * transfer. Same ceiling as `uploadImage`: it goes through the identical
 * `MediaService.uploadPrivateImage` gates (extension allowlist, magic-byte
 * sniff, sharp re-encode), just to a prefix the public `/media/:prefix/:name`
 * route cannot address. See the model note on
 * `PaymentSubmission.screenshotKey`.
 */
export function uploadPaymentScreenshot(
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<UploadOutcome<{ screenshotKey: string }>> {
  return upload(
    '/api/payments/screenshot',
    file,
    MAX_UPLOAD_BYTES,
    (json) => z.object({ screenshotKey: z.string() }).parse(json),
    onProgress,
    // A phone screenshot of an InstaPay receipt, sent on mobile data right
    // after the money left the student's account — see `compressImage`.
    true,
  );
}

/**
 * Step two of the الكتاب الورقي order flow — the screenshot of the Vodafone
 * Cash transfer. Same pipeline as `uploadPaymentScreenshot`, just to a
 * prefix `PaymentSubmission`'s own screenshot route cannot address. See the
 * model note on `BookOrder.screenshotKey`.
 */
export function uploadBookOrderScreenshot(
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<UploadOutcome<{ screenshotKey: string }>> {
  return upload(
    '/api/book-orders/screenshot',
    file,
    MAX_UPLOAD_BYTES,
    (json) => z.object({ screenshotKey: z.string() }).parse(json),
    onProgress,
    // A phone screenshot of an InstaPay receipt, sent on mobile data right
    // after the money left the student's account — see `compressImage`.
    true,
  );
}

/** «حجز السناتر» — the deposit's transfer screenshot, from a phone on mobile data. */
export function uploadReservationScreenshot(
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<UploadOutcome<{ screenshotKey: string }>> {
  return upload(
    '/api/center-reservations/screenshot',
    file,
    MAX_UPLOAD_BYTES,
    (json) => z.object({ screenshotKey: z.string() }).parse(json),
    onProgress,
    true,
  );
}

/**
 * الواجب — one page of a student's answer.
 *
 * Same `MediaService.uploadPrivateImage` gates as every image on this platform
 * (extension allowlist, magic-byte sniff, sharp re-encode that also strips the
 * GPS block off a phone photo), to a prefix the public `/media/:prefix/:name`
 * route cannot address — and encoded smaller than the platform default,
 * because these are read once and then deleted. See `HOMEWORK_ENCODE` in the
 * API.
 *
 * Per PAGE, not per submission: the student picks four photographs and this
 * runs four times, so one that fails can be retried on its own rather than
 * costing the other three. `lessonId` is in the path because the enrolment is
 * checked HERE too — an upload endpoint that only checks it on the next
 * request is a free image host.
 */
export function uploadHomeworkImage(
  lessonId: string,
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<UploadOutcome<{ storageKey: string; sizeBytes: number }>> {
  return upload(
    `/api/homework/lessons/${encodeURIComponent(lessonId)}/images`,
    file,
    MAX_UPLOAD_BYTES,
    (json) => z.object({ storageKey: z.string(), sizeBytes: z.number().int() }).parse(json),
    onProgress,
    // Four phone photographs of a handwritten page, uploaded one by one.
    true,
  );
}

/**
 * One page of a daily-essay answer — the same pipeline, limits and outcome
 * shape as `uploadHomeworkImage` above, against the essay's own gate.
 */
export function uploadEssayImage(
  essayId: string,
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<UploadOutcome<{ storageKey: string; sizeBytes: number }>> {
  return upload(
    `/api/me/essay/${encodeURIComponent(essayId)}/images`,
    file,
    MAX_UPLOAD_BYTES,
    (json) => z.object({ storageKey: z.string(), sizeBytes: z.number().int() }).parse(json),
    onProgress,
    true,
  );
}

export function uploadConversationAttachment(
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<UploadOutcome<MessageAttachmentInput>> {
  return upload(
    '/api/admin/conversations/attachments',
    file,
    MAX_DOCUMENT_BYTES,
    (json) => MessageAttachmentInputSchema.parse(json),
    onProgress,
  );
}
