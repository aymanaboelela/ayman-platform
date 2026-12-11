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


/** YouTube refuses `<` and `>` anywhere in a title or description. */
const NO_ANGLE_BRACKETS = /^[^<>]*$/;

/** YouTube's description limit is 5,000 BYTES of UTF-8 — an Arabic letter is two. */
export const LIVE_DESCRIPTION_MAX_BYTES = 5_000;

export function utf8Bytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** A broadcast title: YouTube's 100 characters, no angle brackets. */
export const LiveTitleSchema = z.string().trim().min(3).max(100).regex(NO_ANGLE_BRACKETS, { message: 'angle brackets' });

export const LiveDescriptionSchema = z
  .string()
  .regex(NO_ANGLE_BRACKETS, { message: 'angle brackets' })
  .refine((text) => utf8Bytes(text) <= LIVE_DESCRIPTION_MAX_BYTES, { message: 'description too long' });

/**
 * «مين يتفرّج» — chosen per broadcast (owner's decision 2026-12-10):
 *   · `everyone`    — any signed-in account on the platform.
 *   · `subscribers` — a LIVE full-course or term subscription on one of
 *                     `courseIds` (a «مدرّس المادة» grant counts as full;
 *                     a month bought on its own does NOT). The default.
 *   · `month`       — a live grant on `audienceMonthId` itself, or a full /
 *                     term subscription that covers that month.
 */
export const LIVE_AUDIENCES = ['everyone', 'subscribers', 'month'] as const;
export const LiveAudienceSchema = z.enum(LIVE_AUDIENCES);
export type LiveAudience = z.infer<typeof LiveAudienceSchema>;

/* ── Phase 2: everything YouTube lets a broadcast change ────────────────── */

/** `embeddable` is NOT here on purpose: in-platform playback needs it, so it is always on. */
export const LIVE_PRIVACIES = ['unlisted', 'public', 'private'] as const;
export const LivePrivacySchema = z.enum(LIVE_PRIVACIES);
export type LivePrivacy = z.infer<typeof LivePrivacySchema>;

export const LIVE_LATENCIES = ['normal', 'low', 'ultraLow'] as const;
export const LiveLatencySchema = z.enum(LIVE_LATENCIES);
export type LiveLatency = z.infer<typeof LiveLatencySchema>;

/** YouTube's «Education» category — every new broadcast starts in it. */
export const LIVE_DEFAULT_CATEGORY = '27';

/** The YouTube video categories a teacher can reasonably pick (id → Arabic label in copy). */
export const LIVE_CATEGORIES = ['27', '28', '22', '24', '26', '25'] as const;

/** One tag ≤ 60 characters, all tags together ≤ 500 — YouTube's own ceiling. */
export const LiveTagsSchema = z
  .array(z.string().trim().min(1).max(60))
  .max(30)
  .refine((tags) => tags.join(',').length <= 500, { message: 'tags too long' });

/** `snippet.defaultLanguage` / `defaultAudioLanguage` — what the teacher speaks. */
export const LIVE_LANGUAGES = ['ar', 'en'] as const;
export const LiveLanguageSchema = z.enum(LIVE_LANGUAGES);
export type LiveLanguage = z.infer<typeof LiveLanguageSchema>;

/**
 * «الإعلانات» — `liveBroadcasts.monetizationDetails`, open to YouTube Partner
 * Program channels only (YouTube refuses it elsewhere, and says why):
 *   · `off`  — no ads on this broadcast.
 *   · `on`   — monetized; ad breaks only when the teacher presses «فاصل إعلاني».
 *   · `auto` — monetized, and YouTube places mid-rolls by itself (`ytOptimized: medium`).
 * `null` on a broadcast = never touched from here (the channel's own default).
 */
export const LIVE_ADS = ['off', 'on', 'auto'] as const;
export const LiveAdsSchema = z.enum(LIVE_ADS);
export type LiveAds = z.infer<typeof LiveAdsSchema>;

/** «فاصل إعلاني» lengths — `liveBroadcasts.cuepoint`'s `durationSecs`. */
export const LIVE_AD_BREAK_SECONDS = [30, 60, 90, 120] as const;

/** Platform chat «وضع البطء» — seconds between two messages of one student. */
export const LIVE_CHAT_SLOW_SECONDS = [0, 10, 30, 60, 120] as const;
export const LiveChatSlowSchema = z
  .number()
  .int()
  .refine((value) => (LIVE_CHAT_SLOW_SECONDS as readonly number[]).includes(value));

/** A channel playlist id (`PL…`, or any of YouTube's other playlist prefixes). */
export const LivePlaylistIdSchema = z.string().regex(/^[A-Za-z0-9_-]{10,64}$/);

export const LiveCreateSchema = z
  .object({
    title: LiveTitleSchema,
    audience: LiveAudienceSchema.default('subscribers'),
    /** Whose subscribers may watch — at least one for `subscribers`. For
     *  `month` the server replaces it with the month's own course. */
    courseIds: z.array(z.uuid()).max(30).default([]),
    /** Required for `month`, ignored otherwise. */
    audienceMonthId: z.uuid().nullable().default(null),
    /** `null` = start now (the broadcast waits for the encoder). */
    scheduledStartAt: z.iso.datetime().nullable().default(null),
    deleteAfterHours: LiveDeleteAfterSchema.nullable().default(null),
    /** Prefilled from `LiveAdminState.descriptionTemplate`; the teacher edits it. */
    description: LiveDescriptionSchema.default(''),
    /** «قادم» on the channel needs `public`. `private` waits for the R2 copy, so it is not offered here. */
    privacy: z.enum(['unlisted', 'public']).default('unlisted'),
    categoryId: z.string().regex(/^\d{1,3}$/).default(LIVE_DEFAULT_CATEGORY),
    tags: LiveTagsSchema.default([]),
    language: LiveLanguageSchema.default('ar'),
    /** YouTube takes this on insert ONLY — it cannot change afterwards. */
    madeForKids: z.boolean().default(false),
    playlistId: LivePlaylistIdSchema.nullable().default(null),
    /** «تجربة» — staff only, no notification, no banner, never public. */
    test: z.boolean().default(false),
  })
  .strict()
  .superRefine((input, ctx) => {
    if (input.test && input.privacy === 'public') {
      ctx.addIssue({ code: 'custom', path: ['privacy'], message: 'a test broadcast is never public' });
    }
    if (input.audience === 'subscribers' && input.courseIds.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['courseIds'], message: 'pick at least one course' });
    }
    if (input.audience === 'month' && !input.audienceMonthId) {
      ctx.addIssue({ code: 'custom', path: ['audienceMonthId'], message: 'pick the month' });
    }
  });
export type LiveCreateInput = z.infer<typeof LiveCreateSchema>;

export const LiveSettingsSchema = z
  .object({
    title: LiveTitleSchema,
    description: LiveDescriptionSchema,
    scheduledStartAt: z.iso.datetime().nullable(),
    categoryId: z.string().regex(/^\d{1,3}$/),
    tags: LiveTagsSchema,
    language: LiveLanguageSchema,
    /** `null` = take it out of the playlist it is in. */
    playlistId: LivePlaylistIdSchema.nullable(),
    /** Changes only before the broadcast is on air. */
    test: z.boolean(),
    ads: LiveAdsSchema,
    chatSlowSeconds: LiveChatSlowSchema,
    chatSubscribersOnly: z.boolean(),
    privacy: LivePrivacySchema,
    enableDvr: z.boolean(),
    latency: LiveLatencySchema,
    autoStart: z.boolean(),
    autoStop: z.boolean(),
    deleteAfterHours: LiveDeleteAfterSchema.nullable(),
    /** «بعد ما يخلص خليه…» — change the recording's privacy at the end; `null` = leave it. */
    privacyAfterEnd: LivePrivacySchema.nullable(),
    /** The platform chat under the stream. */
    chatEnabled: z.boolean(),
    /** Bring the YouTube live chat in (YouTube viewers' messages). Costs quota while live. */
    youtubeChatIn: z.boolean(),
    /** Send the teacher's chat replies to YouTube too. */
    teacherToYoutube: z.boolean(),
    /** Send students' comments to YouTube too — the expensive one, off by default. */
    studentsToYoutube: z.boolean(),
    /** «مين يتفرّج» — the three travel together; the server checks the
     *  combination (a course for `subscribers`, a month for `month`). */
    audience: LiveAudienceSchema,
    courseIds: z.array(z.uuid()).max(30),
    audienceMonthId: z.uuid().nullable(),
  })
  .partial()
  .strict();
export type LiveSettingsInput = z.infer<typeof LiveSettingsSchema>;

export const LiveSettingsViewSchema = z.object({
  description: z.string(),
  categoryId: z.string(),
  tags: z.array(z.string()),
  privacy: LivePrivacySchema,
  enableDvr: z.boolean(),
  latency: LiveLatencySchema,
  autoStart: z.boolean(),
  autoStop: z.boolean(),
  privacyAfterEnd: LivePrivacySchema.nullable(),
  chatEnabled: z.boolean(),
  youtubeChatIn: z.boolean(),
  teacherToYoutube: z.boolean(),
  studentsToYoutube: z.boolean(),
  thumbnailSetAt: z.iso.datetime().nullable(),
  audience: LiveAudienceSchema,
  audienceMonthId: z.string().nullable(),
  madeForKids: z.boolean(),
  language: LiveLanguageSchema,
  playlistId: z.string().nullable(),
  test: z.boolean(),
  ads: LiveAdsSchema.nullable(),
  chatSlowSeconds: z.number().int(),
  chatSubscribersOnly: z.boolean(),
  /** The lecture the recording was saved as from this screen. */
  lessonId: z.string().nullable(),
  /** That lecture's course, for the «فتح الدرس» link. */
  lessonCourseId: z.string().nullable(),
});
export type LiveSettingsView = z.infer<typeof LiveSettingsViewSchema>;

/* ── Chat ─────────────────────────────────────────────────────────────── */

export const LIVE_CHAT_MAX = 300;
export const LIVE_CHAT_SOURCES = ['student', 'teacher', 'youtube'] as const;
export const LiveChatSourceSchema = z.enum(LIVE_CHAT_SOURCES);

/** What a student sees of one message — a short name, never an account id. */
export const LiveChatMessageSchema = z.object({
  id: z.uuid(),
  source: LiveChatSourceSchema,
  authorName: z.string(),
  body: z.string(),
  pinned: z.boolean(),
  createdAt: z.iso.datetime(),
  /** The viewer wrote it — so the page can mark it. */
  mine: z.boolean(),
});
export type LiveChatMessage = z.infer<typeof LiveChatMessageSchema>;

/** The teacher's view adds who it was, to mute them. */
export const LiveChatAdminMessageSchema = LiveChatMessageSchema.extend({
  userId: z.string().nullable(),
  muted: z.boolean(),
  sentToYoutube: z.boolean(),
});
export type LiveChatAdminMessage = z.infer<typeof LiveChatAdminMessageSchema>;

export const LiveChatHistorySchema = z.object({
  enabled: z.boolean(),
  /** The viewer is muted for this broadcast. */
  muted: z.boolean(),
  messages: z.array(LiveChatMessageSchema),
});
export type LiveChatHistory = z.infer<typeof LiveChatHistorySchema>;

export const LiveChatAdminHistorySchema = z.object({
  enabled: z.boolean(),
  messages: z.array(LiveChatAdminMessageSchema),
  mutedUserIds: z.array(z.string()),
  /** Units the live features spent from the YouTube project today, and the cap they stop at. */
  quota: z.object({ spentToday: z.number().int(), dailyCap: z.number().int() }),
});
export type LiveChatAdminHistory = z.infer<typeof LiveChatAdminHistorySchema>;

export const LiveChatPostSchema = z.object({ body: z.string().trim().min(1).max(LIVE_CHAT_MAX) }).strict();
export type LiveChatPost = z.infer<typeof LiveChatPostSchema>;

export const LiveTeacherChatPostSchema = z
  .object({
    body: z.string().trim().min(1).max(LIVE_CHAT_MAX),
    /** Ticked or unticked, it wins; left out = the broadcast's «ردودي تتبعت ليوتيوب» setting. */
    toYoutube: z.boolean().optional(),
  })
  .strict();
export type LiveTeacherChatPost = z.infer<typeof LiveTeacherChatPostSchema>;

export const LiveChatMuteSchema = z.object({ userId: z.string().min(1).max(64) }).strict();

/**
 * One frame on the chat stream. A student's stream gets `message` without
 * account ids; the teacher's stream gets the admin shape. `hello` is the
 * state at connect, so a reconnect repairs the screen by itself.
 */
export type LiveChatFrame<M = LiveChatMessage> =
  | { type: 'hello'; enabled: boolean; muted: boolean; messages: M[] }
  | { type: 'message'; message: M }
  | { type: 'delete'; id: string }
  | { type: 'pin'; id: string; pinned: boolean }
  | { type: 'clear' }
  | { type: 'enabled'; enabled: boolean }
  /**
   * Someone muted or unmuted. The teacher's stream carries `userId`; a
   * student's stream gets it ONLY for its own account, without the id, so
   * nobody learns who else was muted.
   */
  | { type: 'muted'; muted: boolean; userId?: string }
  | { type: 'ping'; at: number };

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
  /** The month of a `month` broadcast, for the card's line — `null` otherwise (or deleted). */
  audienceMonth: z.object({ id: z.string(), title: z.string() }).nullable(),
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
  settings: LiveSettingsViewSchema,
  /** The public watch link on YouTube — only while the broadcast is public. */
  shareUrl: z.string().nullable(),
});
export type LiveSessionAdmin = z.infer<typeof LiveSessionAdminSchema>;

export const LiveAdminStateSchema = z.object({
  /** `null` = no channel linked (or the grant no longer opens). */
  channel: z.object({ id: z.string(), title: z.string() }).nullable(),
  /** The stack has a Google OAuth client — without it the connect button cannot work. */
  connectConfigured: z.boolean(),
  /** The full «يوتيوب» studio is open here, so connecting happens there. */
  studioEnabled: z.boolean(),
  courses: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      year: z.number().int().nullable(),
      /** For «مشتركين شهر معيّن», in the course's own month order. */
      months: z.array(z.object({ id: z.string(), title: z.string(), monthIndex: z.number().int() })),
      /** For «حفظ التسجيل كدرس» — the course's units, in order. */
      sections: z.array(z.object({ id: z.string(), title: z.string() })),
    }),
  ),
  sessions: z.array(LiveSessionAdminSchema),
  /** What a new broadcast's description starts as: the last one written here, or the house template. */
  descriptionTemplate: z.string(),
  /** The house template itself, for «رجوع للقالب». */
  defaultDescription: z.string(),
  /** The stack keeps an R2 copy of recordings (needed for «حفظ التسجيل كدرس» to play on the tablet). */
  mirrorEnabled: z.boolean(),
});

/** The channel's own playlists, for «قائمة التشغيل». */
export const LivePlaylistsSchema = z.object({
  items: z.array(z.object({ id: z.string(), title: z.string(), privacy: z.string().nullable() })),
});
export type LivePlaylists = z.infer<typeof LivePlaylistsSchema>;

/** «فاصل إعلاني» now — `liveBroadcasts.cuepoint`, while on air. */
export const LiveAdBreakSchema = z
  .object({
    durationSecs: z
      .number()
      .int()
      .refine((value) => (LIVE_AD_BREAK_SECONDS as readonly number[]).includes(value)),
  })
  .strict();
export type LiveAdBreakInput = z.infer<typeof LiveAdBreakSchema>;

/**
 * «حفظ التسجيل كدرس» — a new video lecture at the end of `sectionId`, playing
 * the recording (and its R2 copy once ready). Saving it keeps the recording:
 * the timer stops deleting it.
 */
export const LiveSaveLessonSchema = z
  .object({
    sectionId: z.uuid(),
    title: z.string().trim().min(2).max(200),
    publish: z.boolean().default(false),
  })
  .strict();
export type LiveSaveLessonInput = z.infer<typeof LiveSaveLessonSchema>;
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
