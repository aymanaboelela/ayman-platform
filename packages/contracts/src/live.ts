import { z } from '@ayman/contracts/zod';
import { PlayerVideoSchema } from '@ayman/contracts/progress';

/**
 * «البث المباشر» — a YouTube Live broadcast on the teacher's OWN connected
 * channel, created, started, stopped and deleted from the platform.
 *
 * The stream never touches our servers: the teacher's encoder (OBS, a phone
 * app) pushes RTMP straight to YouTube, which ingests, transcodes and serves
 * it. The platform holds the state, decides who may watch, and plays the
 * unlisted broadcast through the same player chrome the lectures use.
 */

/** «امسح التسجيل بعد» — hours after the broadcast ends. `null` keeps it. */
export const LIVE_DELETE_AFTER_HOURS = [4, 8, 12, 24] as const;
export type LiveDeleteAfterHours = (typeof LIVE_DELETE_AFTER_HOURS)[number];

/**
 *   · `scheduled` — created for a later time; the RTMP details already work.
 *   · `waiting`   — due now, no signal from the encoder yet.
 *   · `live`      — on air.
 *   · `ended`     — over; the recording is still there (YouTube, and our copy).
 *   · `deleted`   — the recording was removed (by hand or by the timer).
 */
export const LIVE_STATUSES = ['scheduled', 'waiting', 'live', 'ended', 'deleted'] as const;
export const LiveStatusSchema = z.enum(LIVE_STATUSES);
export type LiveStatus = z.infer<typeof LiveStatusSchema>;

export const LiveDeleteAfterSchema = z
  .number()
  .int()
  .refine((value): value is LiveDeleteAfterHours => (LIVE_DELETE_AFTER_HOURS as readonly number[]).includes(value));

export const LiveCreateSchema = z
  .object({
    title: z.string().trim().min(3).max(100),
    /** Which courses' subscribers may watch — at least one. */
    courseIds: z.array(z.uuid()).min(1).max(30),
    /** `null` = start now (the broadcast waits for the encoder). */
    scheduledStartAt: z.iso.datetime().nullable().default(null),
    deleteAfterHours: LiveDeleteAfterSchema.nullable().default(null),
  })
  .strict();
export type LiveCreateInput = z.infer<typeof LiveCreateSchema>;

/** «ابدأ» / «اقفل البث». */
export const LiveTransitionSchema = z.object({ to: z.enum(['live', 'ended']) }).strict();
export type LiveTransitionInput = z.infer<typeof LiveTransitionSchema>;

/** The encoder's half: where to push, and the key. Shown only while it can still be used. */
export const LiveIngestSchema = z.object({
  rtmpUrl: z.string(),
  backupRtmpUrl: z.string().nullable(),
  streamKey: z.string(),
});

export const LiveMirrorStateSchema = z.enum(['none', 'waiting', 'working', 'ready', 'failed']);
export type LiveMirrorState = z.infer<typeof LiveMirrorStateSchema>;

export const LiveSessionAdminSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  courses: z.array(z.object({ id: z.string(), title: z.string() })),
  status: LiveStatusSchema,
  /** «الإشارة» — `good` / `ok` / `bad` / `noData`, or `null` before YouTube says anything. */
  signal: z.string().nullable(),
  concurrentViewers: z.number().int().nullable(),
  scheduledStartAt: z.iso.datetime().nullable(),
  startedAt: z.iso.datetime().nullable(),
  endedAt: z.iso.datetime().nullable(),
  deleteAfterHours: z.number().int().nullable(),
  scheduledDeleteAt: z.iso.datetime().nullable(),
  mirror: LiveMirrorStateSchema,
  ingest: LiveIngestSchema.nullable(),
  lastError: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export type LiveSessionAdmin = z.infer<typeof LiveSessionAdminSchema>;

export const LiveAdminStateSchema = z.object({
  /** `null` = no channel linked (or the grant no longer opens). */
  channel: z.object({ id: z.string(), title: z.string() }).nullable(),
  /** The stack has a Google OAuth client — without it the connect button cannot work. */
  connectConfigured: z.boolean(),
  /** The full «يوتيوب» studio is open here, so connecting happens there. */
  studioEnabled: z.boolean(),
  courses: z.array(z.object({ id: z.string(), title: z.string(), year: z.number().int().nullable() })),
  sessions: z.array(LiveSessionAdminSchema),
});
export type LiveAdminState = z.infer<typeof LiveAdminStateSchema>;

/** «لايف دلوقتي» — the banner's whole input. Only sessions THIS student may watch. */
export const LiveNowItemSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  status: z.enum(['scheduled', 'waiting', 'live']),
  scheduledStartAt: z.iso.datetime().nullable(),
  startedAt: z.iso.datetime().nullable(),
});
export const LiveNowSchema = z.object({ items: z.array(LiveNowItemSchema) });
export type LiveNow = z.infer<typeof LiveNowSchema>;

export const LiveWatchSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  status: LiveStatusSchema,
  scheduledStartAt: z.iso.datetime().nullable(),
  startedAt: z.iso.datetime().nullable(),
  endedAt: z.iso.datetime().nullable(),
  scheduledDeleteAt: z.iso.datetime().nullable(),
  /** `null` until there is something to play, and after the recording is gone. */
  video: PlayerVideoSchema.nullable(),
});
export type LiveWatch = z.infer<typeof LiveWatchSchema>;

/** When a broadcast with this end time and setting is deleted, or `null` to keep it. */
export function liveDeleteAt(endedAt: Date, deleteAfterHours: number | null): Date | null {
  if (deleteAfterHours === null) return null;
  return new Date(endedAt.getTime() + deleteAfterHours * 3_600_000);
}
