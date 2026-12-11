/**
 * Google OAuth 2.0 and the YouTube Data API v3, over `fetch`, with nothing
 * else in it.
 *
 * No SDK on purpose: `googleapis` is ~80 MB of generated code for the nine
 * calls below, and the social studio's `MetaGraphClient` already set the
 * shape — a class over an injected `fetch`, so the specs script Google's
 * answers instead of mocking a module.
 *
 * ## Quota (10,000 units a day per Google Cloud project)
 *
 *   list calls (channels, playlistItems, videos)   1
 *   captions.list                                  50
 *   videos.update / thumbnails.set                 50
 *   captions.download                              200
 *
 * Every method here is one press of one button. Nothing loops over a channel.
 */

export type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke';
const API = 'https://www.googleapis.com/youtube/v3';
const UPLOAD_API = 'https://www.googleapis.com/upload/youtube/v3';

/** Manage the channel's videos (title, description, tags, thumbnails, captions). */
export const YOUTUBE_SCOPE = 'https://www.googleapis.com/auth/youtube.force-ssl';

const CALL_TIMEOUT_MS = 20_000;
const UPLOAD_TIMEOUT_MS = 60_000;

/**
 * Google refused. `message` is Google's own English sentence, which the admin
 * screen shows as is — «The authenticated user doesn't have permissions to
 * upload and set custom video thumbnails» tells the teacher to verify the
 * channel better than any translation of a status code could.
 */
export class YoutubeApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** `errors[0].reason` from the API, or the OAuth `error` code (`invalid_grant`). */
    readonly reason: string | null,
  ) {
    super(message);
    this.name = 'YoutubeApiError';
  }

  /** The project's 10,000 units for the day are spent. Google resets them at midnight Pacific. */
  get quotaExceeded(): boolean {
    return this.reason === 'quotaExceeded' || this.reason === 'dailyLimitExceeded';
  }

  /** The grant is gone — revoked from the Google account, or expired for good. Only the token endpoint says this. */
  get grantRevoked(): boolean {
    return this.reason === 'invalid_grant';
  }
}

export interface TokenGrant {
  accessToken: string;
  expiresIn: number;
  refreshToken: string | null;
  scope: string;
}

export interface RawChannel {
  id: string;
  snippet?: {
    title?: string;
    customUrl?: string;
    thumbnails?: Record<string, { url?: string }>;
  };
  statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean; videoCount?: string };
  contentDetails?: { relatedPlaylists?: { uploads?: string } };
}

export interface RawSnippet {
  title?: string;
  description?: string;
  tags?: string[];
  categoryId?: string;
  defaultLanguage?: string;
  defaultAudioLanguage?: string;
  channelId?: string;
  publishedAt?: string;
  thumbnails?: Record<string, { url?: string; width?: number; height?: number }>;
}

export interface RawVideo {
  id: string;
  snippet?: RawSnippet;
  status?: { privacyStatus?: string };
  statistics?: { viewCount?: string; likeCount?: string };
  contentDetails?: { duration?: string };
  liveStreamingDetails?: { concurrentViewers?: string; actualStartTime?: string; actualEndTime?: string };
}

/** `liveBroadcasts` — only what «البث المباشر» reads. */
export interface RawBroadcast {
  id: string;
  snippet?: {
    title?: string;
    description?: string;
    scheduledStartTime?: string;
    scheduledEndTime?: string;
    actualStartTime?: string;
    actualEndTime?: string;
    /** Output-only — the id of the broadcast's live chat. */
    liveChatId?: string;
  };
  status?: { lifeCycleStatus?: string; privacyStatus?: string; selfDeclaredMadeForKids?: boolean };
  /** Everything `liveBroadcasts.update` replaces when the part is sent — read it, merge over it, send it whole. */
  contentDetails?: {
    boundStreamId?: string;
    boundStreamLastUpdateTimeMs?: string;
    monitorStream?: { enableMonitorStream?: boolean; broadcastStreamDelayMs?: number; embedHtml?: string };
    enableEmbed?: boolean;
    enableDvr?: boolean;
    enableContentEncryption?: boolean;
    recordFromStart?: boolean;
    enableClosedCaptions?: boolean;
    closedCaptionsType?: string;
    projection?: string;
    enableLowLatency?: boolean;
    latencyPreference?: string;
    enableAutoStart?: boolean;
    enableAutoStop?: boolean;
  };
}

/** `liveStreams` — the ingest point and how healthy the signal is. */
export interface RawStream {
  id: string;
  cdn?: {
    ingestionInfo?: { ingestionAddress?: string; backupIngestionAddress?: string; streamName?: string };
  };
  status?: { streamStatus?: string; healthStatus?: { status?: string } };
}

/** `liveChatMessages.list` — one page of the chat, and how long to wait before the next. */
export interface RawChatPage {
  nextPageToken?: string;
  pollingIntervalMillis?: number;
  offlineAt?: string;
  items?: RawChatMessage[];
}

export interface RawChatMessage {
  id: string;
  snippet?: { type?: string; publishedAt?: string; displayMessage?: string; textMessageDetails?: { messageText?: string } };
  authorDetails?: { channelId?: string; displayName?: string; isChatOwner?: boolean };
}

/**
 * `liveBroadcasts.update`. Every part SENT is replaced whole: a mutable field
 * left out is reset to its default (and a Studio-side edit is wiped). So the
 * caller reads the broadcast first and sends each part complete — see
 * `LiveService.updateSettings`. `snippet.scheduledStartTime` and
 * `contentDetails.monitorStream` are required whenever their part is sent.
 */
export interface BroadcastPatch {
  id: string;
  snippet?: { title: string; description: string; scheduledStartTime: string; scheduledEndTime?: string };
  /** Only `privacyStatus` is mutable on update; `selfDeclaredMadeForKids` is insert-only. */
  status?: { privacyStatus: string };
  /**
   * YouTube Partner Program channels only. `adsMonetizationStatus` is required;
   * `cuepointSchedule` is required when it is `on` and must be absent when `off`.
   */
  monetizationDetails?: {
    adsMonetizationStatus: 'on' | 'off';
    cuepointSchedule?: { enabled: false } | { enabled: true; ytOptimizedCuepointConfig: 'low' | 'medium' | 'high' };
  };
  contentDetails?: {
    monitorStream: { enableMonitorStream: boolean; broadcastStreamDelayMs?: number };
    /** Always true — in-platform playback depends on it. */
    enableEmbed: true;
    enableDvr?: boolean;
    recordFromStart?: boolean;
    enableClosedCaptions?: boolean;
    closedCaptionsType?: string;
    projection?: string;
    enableLowLatency?: boolean;
    latencyPreference?: string;
    enableAutoStart?: boolean;
    enableAutoStop?: boolean;
    enableContentEncryption?: boolean;
  };
}

/** What `liveBroadcasts.insert` is told. Unlisted, embeddable, starts and stops with the encoder. */
export interface BroadcastDraft {
  title: string;
  scheduledStartTime: string;
  description?: string;
  /** `unlisted` unless the teacher chose `public` (an «upcoming» card on the channel). */
  privacy?: 'unlisted' | 'public';
  /** Insert-only on `liveBroadcasts` — YouTube refuses to change it later. */
  madeForKids?: boolean;
}

/** `playlists.list?mine=true` — what «قائمة التشغيل» offers. */
export interface RawPlaylist {
  id: string;
  snippet?: { title?: string };
  status?: { privacyStatus?: string };
}

export interface RawCaption {
  id: string;
  snippet?: { language?: string; trackKind?: string; name?: string; status?: string };
}

export interface SeenUpload {
  id: string;
  title: string;
  thumbnailUrl: string | null;
  publishedAt: string | null;
}

/** Exactly the writable fields of `snippet` — what `videos.update` is sent. */
export interface WritableSnippet {
  title: string;
  description: string;
  categoryId: string;
  tags?: string[];
  defaultLanguage?: string;
  defaultAudioLanguage?: string;
}

function clip(text: string, max = 400): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

async function failure(response: Response): Promise<YoutubeApiError> {
  const text = await response.text().catch(() => '');
  let message = `youtube responded ${response.status}`;
  let reason: string | null = null;
  try {
    const body = JSON.parse(text) as {
      error?: string | { message?: string; errors?: { reason?: string; message?: string }[] };
      error_description?: string;
    };
    if (typeof body.error === 'string') {
      // The OAuth endpoints: `{ error: 'invalid_grant', error_description }`.
      reason = body.error;
      message = body.error_description ?? body.error;
    } else if (body.error) {
      reason = body.error.errors?.[0]?.reason ?? null;
      message = body.error.message ?? body.error.errors?.[0]?.message ?? message;
    }
  } catch {
    // Not JSON (a proxy's HTML page) — the status line is all there is.
  }
  return new YoutubeApiError(clip(message), response.status, reason);
}

export class YoutubeApiClient {
  constructor(private readonly fetchFn: FetchFn) {}

  authUrl(input: { clientId: string; redirectUri: string; state: string }): string {
    const url = new URL(AUTH_URL);
    url.searchParams.set('client_id', input.clientId);
    url.searchParams.set('redirect_uri', input.redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', YOUTUBE_SCOPE);
    // A REFRESH token, and a fresh one every time: without `prompt=consent`
    // Google hands a refresh token only on the very first consent, and a
    // reconnect after «فك الربط» would come back with none.
    url.searchParams.set('access_type', 'offline');
    url.searchParams.set('prompt', 'consent');
    url.searchParams.set('include_granted_scopes', 'true');
    url.searchParams.set('state', input.state);
    return url.toString();
  }

  private async form(url: string, body: Record<string, string>): Promise<Response> {
    return this.fetchFn(url, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      body: new URLSearchParams(body).toString(),
      signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
    });
  }

  async exchangeCode(input: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    code: string;
  }): Promise<TokenGrant> {
    const response = await this.form(TOKEN_URL, {
      code: input.code,
      client_id: input.clientId,
      client_secret: input.clientSecret,
      redirect_uri: input.redirectUri,
      grant_type: 'authorization_code',
    });
    if (!response.ok) throw await failure(response);
    const body = (await response.json()) as {
      access_token?: string;
      expires_in?: number;
      refresh_token?: string;
      scope?: string;
    };
    if (!body.access_token) throw new YoutubeApiError('no access token in the response', 502, null);
    return {
      accessToken: body.access_token,
      expiresIn: body.expires_in ?? 3600,
      refreshToken: body.refresh_token ?? null,
      scope: body.scope ?? '',
    };
  }

  async refresh(input: { clientId: string; clientSecret: string; refreshToken: string }): Promise<TokenGrant> {
    const response = await this.form(TOKEN_URL, {
      client_id: input.clientId,
      client_secret: input.clientSecret,
      refresh_token: input.refreshToken,
      grant_type: 'refresh_token',
    });
    if (!response.ok) throw await failure(response);
    const body = (await response.json()) as { access_token?: string; expires_in?: number; scope?: string };
    if (!body.access_token) throw new YoutubeApiError('no access token in the response', 502, null);
    return { accessToken: body.access_token, expiresIn: body.expires_in ?? 3600, refreshToken: null, scope: body.scope ?? '' };
  }

  /** `true` when Google confirmed. A token Google no longer knows is as good as revoked. */
  async revoke(token: string): Promise<boolean> {
    try {
      const response = await this.form(REVOKE_URL, { token });
      return response.ok || response.status === 400;
    } catch {
      return false;
    }
  }

  private async get<T>(path: string, params: Record<string, string>, accessToken: string): Promise<T> {
    const url = new URL(`${API}/${path}`);
    for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
    const response = await this.fetchFn(url.toString(), {
      headers: { authorization: `Bearer ${accessToken}`, accept: 'application/json' },
      signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
    });
    if (!response.ok) throw await failure(response);
    return (await response.json()) as T;
  }

  async myChannel(accessToken: string): Promise<RawChannel | null> {
    const body = await this.get<{ items?: RawChannel[] }>(
      'channels',
      { part: 'snippet,statistics,contentDetails', mine: 'true' },
      accessToken,
    );
    return body.items?.[0] ?? null;
  }

  async uploads(
    accessToken: string,
    playlistId: string,
    pageToken: string | null,
    maxResults: number,
  ): Promise<{ videoIds: string[]; nextPageToken: string | null; totalResults: number | null }> {
    const body = await this.get<{
      items?: { contentDetails?: { videoId?: string } }[];
      nextPageToken?: string;
      pageInfo?: { totalResults?: number };
    }>(
      'playlistItems',
      {
        part: 'contentDetails',
        playlistId,
        maxResults: String(maxResults),
        ...(pageToken ? { pageToken } : {}),
      },
      accessToken,
    );
    return {
      videoIds: (body.items ?? []).map((item) => item.contentDetails?.videoId).filter((id): id is string => Boolean(id)),
      nextPageToken: body.nextPageToken ?? null,
      totalResults: body.pageInfo?.totalResults ?? null,
    };
  }

  /**
   * The newest uploads with their titles — ONE call, 1 unit, whatever the
   * parts. What the watcher spends per run; nothing else is read.
   */
  async recentUploads(accessToken: string, playlistId: string, maxResults: number): Promise<SeenUpload[]> {
    const body = await this.get<{
      items?: {
        snippet?: { title?: string; thumbnails?: Record<string, { url?: string }>; resourceId?: { videoId?: string } };
        contentDetails?: { videoId?: string; videoPublishedAt?: string };
      }[];
    }>('playlistItems', { part: 'snippet,contentDetails', playlistId, maxResults: String(maxResults) }, accessToken);
    return (body.items ?? []).flatMap((item) => {
      const id = item.contentDetails?.videoId ?? item.snippet?.resourceId?.videoId;
      if (!id) return [];
      const thumbs = item.snippet?.thumbnails ?? {};
      return [{
        id,
        title: item.snippet?.title ?? '',
        thumbnailUrl: thumbs['medium']?.url ?? thumbs['high']?.url ?? thumbs['default']?.url ?? null,
        publishedAt: item.contentDetails?.videoPublishedAt ?? null,
      }];
    });
  }

  async videos(accessToken: string, ids: readonly string[], parts: string): Promise<RawVideo[]> {
    if (ids.length === 0) return [];
    const body = await this.get<{ items?: RawVideo[] }>('videos', { part: parts, id: ids.join(',') }, accessToken);
    return body.items ?? [];
  }

  /**
   * ⚠️ `videos.update` REPLACES the snippet: a writable field missing from the
   * body is DELETED on YouTube (tags, description, default language…). The
   * caller sends the whole `WritableSnippet`, read-modify-write.
   */
  async updateSnippet(accessToken: string, id: string, snippet: WritableSnippet): Promise<RawVideo> {
    const response = await this.fetchFn(`${API}/videos?part=snippet`, {
      method: 'PUT',
      headers: {
        authorization: `Bearer ${accessToken}`,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({ id, snippet }),
      signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
    });
    if (!response.ok) throw await failure(response);
    return (await response.json()) as RawVideo;
  }

  async setThumbnail(accessToken: string, videoId: string, bytes: Buffer, mime: string): Promise<void> {
    const url = new URL(`${UPLOAD_API}/thumbnails/set`);
    url.searchParams.set('videoId', videoId);
    url.searchParams.set('uploadType', 'media');
    const response = await this.fetchFn(url.toString(), {
      method: 'POST',
      headers: { authorization: `Bearer ${accessToken}`, 'content-type': mime, accept: 'application/json' },
      body: new Uint8Array(bytes),
      signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
    });
    if (!response.ok) throw await failure(response);
  }

  async captions(accessToken: string, videoId: string): Promise<RawCaption[]> {
    const body = await this.get<{ items?: RawCaption[] }>('captions', { part: 'snippet', videoId }, accessToken);
    return body.items ?? [];
  }

  async downloadCaption(accessToken: string, captionId: string): Promise<string> {
    const url = new URL(`${API}/captions/${encodeURIComponent(captionId)}`);
    url.searchParams.set('tfmt', 'srt');
    const response = await this.fetchFn(url.toString(), {
      headers: { authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
    });
    if (!response.ok) throw await failure(response);
    return response.text();
  }

  /* ── «البث المباشر» ────────────────────────────────────────────────────
   *
   * Quota (developers.google.com/youtube/v3/determine_quota_cost, 2026-12):
   * liveBroadcasts/liveStreams insert, bind, transition, update, list,
   * delete — 1 each; videos.list 1; videos.update and thumbnails.set 50;
   * liveChatMessages.list 5, insert/delete 20; liveChatBans 200. The
   * project's default is 10,000 a day, shared by every stack on it.
   */

  private async send<T>(method: 'POST' | 'PUT' | 'DELETE', path: string, params: Record<string, string>, accessToken: string, body?: unknown): Promise<T | null> {
    const url = new URL(`${API}/${path}`);
    for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
    const response = await this.fetchFn(url.toString(), {
      method,
      headers: {
        authorization: `Bearer ${accessToken}`,
        accept: 'application/json',
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
    });
    if (!response.ok) throw await failure(response);
    if (response.status === 204) return null;
    const text = await response.text();
    return text ? (JSON.parse(text) as T) : null;
  }

  /**
   * The broadcast. `unlisted` + `enableEmbed`: only our player, which plays it
   * behind the subscription check, ever has the id. Auto start/stop so the
   * encoder alone drives it; no monitor stream, so «ابدأ» can go straight
   * from `ready` to `live`. YouTube's API has no switch for the live chat —
   * our player never shows YouTube's own chrome, so students never reach it.
   */
  async insertBroadcast(accessToken: string, draft: BroadcastDraft): Promise<RawBroadcast> {
    const created = await this.send<RawBroadcast>(
      'POST',
      'liveBroadcasts',
      { part: 'snippet,status,contentDetails' },
      accessToken,
      {
        snippet: {
          title: draft.title,
          scheduledStartTime: draft.scheduledStartTime,
          ...(draft.description ? { description: draft.description } : {}),
        },
        status: { privacyStatus: draft.privacy ?? 'unlisted', selfDeclaredMadeForKids: draft.madeForKids ?? false },
        contentDetails: {
          enableAutoStart: true,
          enableAutoStop: true,
          enableEmbed: true,
          enableDvr: true,
          recordFromStart: true,
          latencyPreference: 'ultraLow',
          monitorStream: { enableMonitorStream: false },
        },
      },
    );
    if (!created) throw new YoutubeApiError('youtube returned no broadcast', 502, null);
    return created;
  }

  /** An RTMP ingest point with a variable resolution — the encoder decides. */
  async insertStream(accessToken: string, title: string): Promise<RawStream> {
    const created = await this.send<RawStream>(
      'POST',
      'liveStreams',
      { part: 'snippet,cdn,contentDetails,status' },
      accessToken,
      {
        snippet: { title },
        cdn: { ingestionType: 'rtmp', resolution: 'variable', frameRate: 'variable' },
        contentDetails: { isReusable: false },
      },
    );
    if (!created) throw new YoutubeApiError('youtube returned no stream', 502, null);
    return created;
  }

  async bindBroadcast(accessToken: string, broadcastId: string, streamId: string): Promise<void> {
    await this.send('POST', 'liveBroadcasts/bind', { id: broadcastId, streamId, part: 'id,contentDetails' }, accessToken);
  }

  async transitionBroadcast(accessToken: string, broadcastId: string, to: 'live' | 'complete'): Promise<RawBroadcast | null> {
    return this.send<RawBroadcast>(
      'POST',
      'liveBroadcasts/transition',
      { broadcastStatus: to, id: broadcastId, part: 'status' },
      accessToken,
    );
  }

  async broadcasts(accessToken: string, ids: readonly string[]): Promise<RawBroadcast[]> {
    if (ids.length === 0) return [];
    const body = await this.get<{ items?: RawBroadcast[] }>('liveBroadcasts', { part: 'snippet,status,contentDetails', id: ids.join(',') }, accessToken);
    return body.items ?? [];
  }

  async streams(accessToken: string, ids: readonly string[]): Promise<RawStream[]> {
    if (ids.length === 0) return [];
    const body = await this.get<{ items?: RawStream[] }>('liveStreams', { part: 'cdn,status', id: ids.join(',') }, accessToken);
    return body.items ?? [];
  }

  /** The recording (or a broadcast that never aired) off the channel. 404 = already gone. */
  async deleteVideo(accessToken: string, videoId: string): Promise<void> {
    await this.send('DELETE', 'videos', { id: videoId }, accessToken);
  }

  async deleteBroadcast(accessToken: string, broadcastId: string): Promise<void> {
    await this.send('DELETE', 'liveBroadcasts', { id: broadcastId }, accessToken);
  }

  async deleteStream(accessToken: string, streamId: string): Promise<void> {
    await this.send('DELETE', 'liveStreams', { id: streamId }, accessToken);
  }

  /** 1 unit. Only the parts present in `patch` are sent. */
  async updateBroadcast(accessToken: string, patch: BroadcastPatch): Promise<RawBroadcast | null> {
    const parts = (['snippet', 'status', 'contentDetails', 'monetizationDetails'] as const).filter((part) => patch[part] !== undefined);
    if (parts.length === 0) return null;
    return this.send<RawBroadcast>('PUT', 'liveBroadcasts', { part: parts.join(',') }, accessToken, patch);
  }

  /**
   * «فاصل إعلاني» now. Neither `insertionOffsetTimeMs` nor `walltimeMs`, so it
   * is inserted immediately and needs no monitor stream (ours has none).
   */
  async insertCuepoint(accessToken: string, broadcastId: string, durationSecs: number): Promise<void> {
    await this.send('POST', 'liveBroadcasts/cuepoint', { id: broadcastId }, accessToken, { cueType: 'cueTypeAd', durationSecs });
  }

  /** The channel's own playlists (1 unit a page; the first 50 are plenty for a picker). */
  async myPlaylists(accessToken: string): Promise<RawPlaylist[]> {
    const body = await this.get<{ items?: RawPlaylist[] }>('playlists', { part: 'snippet,status', mine: 'true', maxResults: '50' }, accessToken);
    return body.items ?? [];
  }

  /** 50 units. Answers with the new item's id, to take it back out later. */
  async insertPlaylistItem(accessToken: string, playlistId: string, videoId: string): Promise<string | null> {
    const item = await this.send<{ id?: string }>('POST', 'playlistItems', { part: 'snippet' }, accessToken, {
      snippet: { playlistId, resourceId: { kind: 'youtube#video', videoId } },
    });
    return item?.id ?? null;
  }

  /** 50 units. 404 = already gone. */
  async deletePlaylistItem(accessToken: string, itemId: string): Promise<void> {
    await this.send('DELETE', 'playlistItems', { id: itemId }, accessToken);
  }

  /** 5 units a page. */
  async chatMessages(accessToken: string, liveChatId: string, pageToken: string | null): Promise<RawChatPage> {
    const params: Record<string, string> = { liveChatId, part: 'id,snippet,authorDetails', maxResults: '200' };
    if (pageToken) params.pageToken = pageToken;
    return this.get<RawChatPage>('liveChat/messages', params, accessToken);
  }

  /** 20 units. */
  async insertChatMessage(accessToken: string, liveChatId: string, text: string): Promise<RawChatMessage | null> {
    return this.send<RawChatMessage>('POST', 'liveChat/messages', { part: 'snippet' }, accessToken, {
      snippet: { liveChatId, type: 'textMessageEvent', textMessageDetails: { messageText: text } },
    });
  }

  /** 20 units. */
  async deleteChatMessage(accessToken: string, messageId: string): Promise<void> {
    await this.send('DELETE', 'liveChat/messages', { id: messageId }, accessToken);
  }

  /** 200 units — a temporary ban (≤ 24 h) of a YouTube viewer from this chat. */
  async banFromChat(accessToken: string, liveChatId: string, channelId: string, seconds: number): Promise<void> {
    await this.send('POST', 'liveChat/bans', { part: 'snippet' }, accessToken, {
      snippet: {
        liveChatId,
        type: 'temporary',
        banDurationSeconds: String(Math.min(86_400, Math.max(60, seconds))),
        bannedUserDetails: { channelId },
      },
    });
  }
}
