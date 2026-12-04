'use client';

import { useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ALLOWED_UPLOAD_EXT } from '@ayman/contracts/admin/media';
import { copy } from '@ayman/contracts/copy/admin';
import { Button } from '@ayman/ui/components/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@ayman/ui/components/dialog';
import { Label } from '@ayman/ui/components/label';
import { cn } from '@ayman/ui/lib/cn';
import { mediaUrl } from '@ayman/ui/branding';
import { uploadImage, type UploadFailure } from '@/lib/upload-client';
import { IS_AYMAN } from '@/lib/tenant';
import { DesignPicker } from '@/components/designs/design-picker';
import { CoverCropper } from './cover-cropper';
import { useAdminCan } from './permissions-context';

const ACCEPT = ALLOWED_UPLOAD_EXT.map((ext) => `.${ext}`).join(',');

/**
 * A course cover and a lesson poster are both rendered at 16/9 by
 * `.media-key__preview` and by every reader downstream, so that is the default
 * frame the crop offers.
 *
 * It stayed a constant for a long time, deliberately: a caller free to pass
 * 4/3 was free to store an image no surface could show without cropping it
 * again at render time. `shape="round"` widens that by exactly one step rather
 * than reopening it — صورة لوحة الشرف is drawn in a CIRCLE, and a 16/9 crop
 * fed to a circle keeps the middle third of the picture and throws the face
 * away. The frame still matches a real surface; there are now two of them.
 */
const COVER_ASPECT = 16 / 9;

/**
 * A book jacket — the third real surface, and the reason `shape` is now a
 * closed map rather than a boolean.
 *
 * Every place a book is drawn (the `/books` and `/store` cards, the landing
 * strip, the dashboard's «كتبك», both presets) is a `3 / 4` box, because a
 * book is taller than it is wide. The book form was the one caller still
 * cropping at 16/9: a jacket cut to a landscape strip and then stretched over
 * a portrait card by `object-fit: cover` keeps a band across its middle and
 * loses the title printed at the top. Cropping here at the shape it will be
 * SHOWN is the same rule the round honour-board photo follows.
 */
const ASPECT: Record<MediaKeyShape, number> = {
  cover: COVER_ASPECT,
  round: 1,
  book: 3 / 4,
  /** «البانرات الترويجية» — the dashboard strip draws every banner at 3:1. */
  banner: 3,
  /** «صورة الترم» — the subscribe page's term card draws its picture at 2:1. */
  wide: 2,
};

/** How a picked picture will be shown — which is what it is cropped to. */
export type MediaKeyShape = 'cover' | 'round' | 'book' | 'banner' | 'wide';

/** The closed set of upload failures, in Arabic an instructor can act on. */
function uploadReason(reason: UploadFailure): string {
  const m = copy.admin.media;
  if (reason === 'tooLarge') return m.uploadTooLarge;
  if (reason === 'badType') return m.uploadBadType;
  if (reason === 'unreadable') return m.uploadUnreadable;
  if (reason === 'network') return m.uploadNetwork;
  return m.uploadFailed;
}

/**
 * Pick an image and carry its storage KEY into the surrounding `<form>`.
 *
 * ## Why this exists at all
 *
 * `courses.cover_key` and `lesson_videos.poster_key` have been columns since
 * their first migration, the API has always accepted both, and every reader —
 * the course card, the library grid, the dashboard, the player's `posterUrl` —
 * has always rendered them. The only thing missing was a way to SET one.
 *
 * ## The upload goes STRAIGHT to the API now
 *
 * It used to go through `uploadMediaAction`, a Server Action, and Server
 * Actions cap their payload at 1 MB by default. So this field silently
 * refused every image a phone produces while the hint underneath promised
 * 8 MB — measured at 515 KB (saved) against 1,056 KB (nothing happened, no
 * error anywhere). `lib/upload-client.ts` carries the full measurement and why
 * raising the limit was the wrong repair.
 *
 * ## The value lives in a hidden input
 *
 * Not in component state alone: everything else in these forms is uncontrolled
 * and read from `FormData` on submit, and a hidden input keeps this one on that
 * path. Clearing it submits an empty string, which `readOptionalText` turns
 * back into `null` — so «شيل الصورة» genuinely removes the cover rather than
 * leaving the old key in place.
 */
export function MediaKeyField({
  name,
  id,
  label,
  hint,
  defaultValue,
  shape = 'cover',
  onChange,
}: {
  /** The FormData key — `coverKey` on a course, `posterKey` on a lesson. */
  name: string;
  id: string;
  label: string;
  hint?: string;
  defaultValue: string | null;
  /**
   * How the picture will actually be SHOWN, which decides both the crop frame
   * and the preview — a round field crops square and previews as a disc, so
   * what the admin approves in the dialog is what the student sees. Defaults
   * to the 16/9 cover every earlier caller expects; `book` is the 3/4 jacket.
   */
  shape?: MediaKeyShape;
  /**
   * The autosaving editors have no submit to read `FormData` on, so they pass
   * this and write the key themselves. It fires on a successful upload and on
   * «شيل الصورة» — the two moments the stored key changes. `null` means
   * removed, which is what the column takes.
   */
  onChange?: (storageKey: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [storageKey, setStorageKey] = useState(defaultValue ?? '');
  const [progress, setProgress] = useState<number | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  /*
   * Counted, not a boolean. `dragenter`/`dragleave` fire for every child the
   * pointer crosses, so a boolean flickers off the moment the cursor moves
   * from the drop zone onto the preview inside it — the highlight strobes
   * while the file is held perfectly still over the target.
   */
  const [dragDepth, setDragDepth] = useState(0);
  /*
   * The picked file, held back from the upload while the crop dialog is open.
   *
   * The field used to upload the instant a file was chosen. It still can —
   * «من غير قص» inside the dialog does exactly that — but the default is now
   * to ask, because «أقدر أضبط المسافات بتاعتها، أقصها» is a step that has to
   * happen BEFORE the bytes leave: the crop is applied to the file, not stored
   * beside it, so there is nothing to adjust afterwards.
   */
  const [picked, setPicked] = useState<File | null>(null);
  const describedBy = useId();
  /*
   * «من التصميمات» — the designer's finished artwork, published at full
   * quality straight into this field. Ayman's stack only (the studio is), and
   * only for an account that may publish one; the route checks both.
   */
  const canUseDesigns = useAdminCan('design:publish') && IS_AYMAN;

  const pending = progress !== null;

  /**
   * Drops the staged file and resets the input.
   *
   * Both halves matter. Without clearing `<input type="file">`, choosing the
   * SAME file again fires no `change` event — so cancelling a crop and then
   * picking that picture a second time does nothing at all, and the field
   * looks broken.
   */
  function clearPick() {
    setPicked(null);
    if (inputRef.current) inputRef.current.value = '';
  }

  async function upload(file: File) {
    setProgress(0);
    setReason(null);
    try {
      const result = await uploadImage(file, setProgress);
      if (result.ok) {
        setStorageKey(result.value.storageKey);
        onChange?.(result.value.storageKey);
        toast.success(copy.admin.media.uploadSuccess);
      } else {
        // Both, and they are not redundant: the toast is the notification, the
        // inline line is the one still on screen after it fades — and an
        // instructor who has just watched a spinner end in nothing needs to be
        // able to READ why, not catch it.
        const message = uploadReason(result.reason);
        setReason(message);
        toast.error(message);
      }
    } finally {
      setProgress(null);
      // Without this, picking the SAME file twice after a failure fires no
      // change event and the button looks dead.
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <input type="hidden" name={name} value={storageKey} />
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        aria-describedby={hint ? describedBy : undefined}
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Staged, not uploaded — the crop dialog decides what actually goes.
          if (file) setPicked(file);
        }}
      />

      {reason ? (
        <p role="alert" className="mb-2 text-[length:var(--fs-text-sm)] text-[color:var(--err)]">
          {reason}
        </p>
      ) : null}

      {/*
        The whole block is the drop target, not a separate strip beside it.
        Asked for as «أقدر أعمل drag and drop عادي للصورة»; a zone that is only
        the empty state would stop working the moment a cover exists, which is
        exactly when replacing one matters.

        `onDragOver` must `preventDefault` or the browser navigates to the
        dropped file and the page is simply gone.
      */}
      <div
        className={cn('media-key', dragDepth > 0 && 'media-key--dropping')}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragDepth((depth) => depth + 1);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragDepth((depth) => Math.max(0, depth - 1))}
        onDrop={(event) => {
          event.preventDefault();
          setDragDepth(0);
          const file = event.dataTransfer.files?.[0];
          // Dropping a folder, or a link dragged off another page, yields no
          // file — silently doing nothing is right, the pointer never
          // suggested it would work.
          if (file) setPicked(file);
        }}
      >
        <div
          className={cn(
            'media-key__preview',
            shape === 'round' && 'media-key__preview--round',
            shape === 'book' && 'media-key__preview--book',
            shape === 'banner' && 'media-key__preview--banner',
            shape === 'wide' && 'media-key__preview--wide',
          )}
        >
          {storageKey ? (
            // A raw <img>: media-origin uploads are not in next.config's
            // `remotePatterns`, so the optimiser would reject them — the same
            // reason `<CourseCard>` uses one.
            <img src={mediaUrl(storageKey)} alt="" />
          ) : (
            <span className="media-key__empty">{copy.admin.media.dropHint}</span>
          )}

          {pending ? (
            <span className="media-key__progress" aria-hidden="true">
              <span className="media-key__bar" style={{ inlineSize: `${Math.round(progress * 100)}%` }} />
            </span>
          ) : null}
        </div>

        <div className="media-key__actions">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() => inputRef.current?.click()}
          >
            {pending
              ? copy.admin.media.uploading
              : storageKey
                ? copy.admin.media.replaceImage
                : copy.admin.media.chooseImage}
          </Button>
          {canUseDesigns ? (
            <DesignPicker
              /* A banner is drawn by the designer at the size it is shown, so
                 it is published as drawn — the studio has no 3:1 frame. */
              shape={shape === 'banner' || shape === 'wide' ? 'original' : shape}
              disabled={pending}
              onPicked={(asset) => {
                setReason(null);
                setStorageKey(asset.storageKey);
                onChange?.(asset.storageKey);
              }}
            />
          ) : null}
          {storageKey ? (
            <>
              {/*
                «أقدر أبص عليها» — the panel preview is a thumbnail by
                necessity, and judging a cover means seeing it at the size a
                student will. A plain link to the media origin: no lightbox to
                trap focus, and the browser's own zoom is better than anything
                built here.
              */}
              <a
                href={mediaUrl(storageKey)}
                target="_blank"
                rel="noreferrer"
                className="text-[length:var(--fs-text-sm)] text-accent-text underline"
              >
                {copy.admin.media.viewImage}
              </a>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStorageKey('');
                  onChange?.(null);
                }}
              >
                {copy.admin.media.removeImage}
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {/* The limits, BEFORE anything is picked. An instructor whose phone
          shoots 12 MB HEIC needs to know that here, not after a spinner. */}
      <p id={describedBy} className="mt-1 text-[length:var(--fs-text-sm)] text-fg-muted">
        {hint ? `${hint} · ` : ''}
        {copy.admin.media.uploadHint}
      </p>

      {/*
        The crop step. Mounted only while a file is staged, so the cropper's
        `createImageBitmap` and its object URL never exist on a page where
        nobody has picked anything.

        `onOpenChange` covers Escape and the overlay click as well as the
        dialog's own close button — all three mean "I did not want this file",
        and all three must clear the staged file AND the input, or picking the
        same file again fires no change event and the field looks dead.
      */}
      <Dialog open={picked !== null} onOpenChange={(open) => (open ? null : clearPick())}>
        {/* Narrower for a book: the frame fills the dialog's width at the
            crop's own ratio, and a 34rem-wide 3/4 frame is 45rem TALL — the
            confirm button ends up below the fold on a laptop. */}
        <DialogContent
          closeLabel={copy.admin.media.cropCancel}
          className={shape === 'book' ? 'max-w-[26rem]' : 'max-w-[34rem]'}
        >
          <DialogHeader>
            <DialogTitle>{copy.admin.media.cropTitle}</DialogTitle>
          </DialogHeader>
          {picked ? (
            <CoverCropper
              file={picked}
              aspect={ASPECT[shape]}
              onCancel={clearPick}
              onCropped={(cropped) => {
                clearPick();
                void upload(cropped);
              }}
              onUseOriginal={() => {
                const original = picked;
                clearPick();
                void upload(original);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
