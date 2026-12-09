'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { copy } from '@ayman/contracts/copy';
import type { HeartbeatResponse, PlayerVideo } from '@ayman/contracts/progress';
import { posterBesidePlaylist } from '@ayman/contracts/video';
import { cn } from '@ayman/ui/lib/cn';
import { publishPlayer } from '@/lib/engagement/player-bridge';
import { formatDuration } from '@/lib/format';
import {
  FRAME_ALLOW,
  YOUTUBE_NOCOOKIE_HOST,
  YT_STATE,
  loadYouTubeIframeApi,
  type YouTubeApiPlayer,
  type YouTubePlayer,
} from '@/lib/youtube';
import { MirrorVideo } from './mirror-video';
import { FullscreenIcon, PlayIcon } from './icons';
import { useVideoHeartbeat } from './use-video-heartbeat';
import { YouTubeShield } from './youtube-shield';
import { mayPrewarm, prewarmMirror, prewarmYouTube, whenIdle } from './prewarm';
import { YouTubeBlockedCard } from './youtube-blocked-card';
import { probeYouTube, type YouTubeReach } from './youtube-reach';

/**
 * `lock`/`unlock` are the Screen Orientation API's own methods and TypeScript's
 * DOM lib does not declare them — they are gated behind fullscreen and are
 * absent on iOS Safari entirely. Declared narrowly (optional, and only the one
 * orientation this player ever asks for) rather than reaching for `any`, so a
 * typo in the argument is still a compile error.
 */
type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'landscape') => Promise<void>;
  unlock?: () => void;
};


/**
 * Why the embed did not play — the fact `onError` used to throw away.
 *
 * The handler took no argument at all, so YouTube's numeric code was read and
 * discarded on every failure: the owner switching «السماح بالتضمين» off (101,
 * 150), a deleted or private video (100), an unusable id (2, 5) and an ad
 * blocker eating the IFrame API all collapsed into one sentence, «الفيديو مش
 * متاح دلوقتي», with no console line and no telemetry. That is how «الفيديو
 * ضايفه وشغال وبابلك» and «بيقول مش متاح» could both be true at once with
 * nothing to say which end was wrong.
 *
 * Only `script` is worth retrying — the other two are properties of the video
 * on YouTube's side and will fail identically a second later.
 */
type VideoFailure = 'embedBlocked' | 'removed' | 'unknown' | 'ourCopyFailed' | 'keyRateLimited';

const FAILURE_COPY: Record<VideoFailure, string> = {
  embedBlocked: copy.player.videoEmbedBlocked,
  removed: copy.player.videoRemoved,
  unknown: copy.player.videoUnavailable,
  /*
   * The one failure with NO fallback behind it.
   *
   * An uploaded lecture exists on our origin and nowhere else — there is no
   * YouTube page to open and no embed to try, so when our copy will not play
   * this is the end of the road rather than a step on the way to one. Saying
   * «حاول تاني» is the honest advice: the causes left are transient (a
   * connection that dropped mid-segment, an origin hiccup) and a reload
   * genuinely clears them.
   */
  ourCopyFailed: copy.player.videoOurCopyFailed,
  /* The key route's hourly ceiling — a pause, not a fault; see the copy. */
  keyRateLimited: copy.player.videoKeyRateLimited,
};

/**
 * How long a constructed player may stay silent before it counts as blocked.
 *
 * Deliberately longer than the script timeout in `lib/youtube.ts`: this clock
 * starts only once the API is in hand, and the frame it builds has its own
 * handshake to complete on the same connection that was already slow enough
 * to need most of the first budget.
 */
const FRAME_READY_TIMEOUT_MS = 15_000;

/** https://developers.google.com/youtube/iframe_api_reference#onError */
function failureOfCode(code: number): VideoFailure {
  if (code === 101 || code === 150) return 'embedBlocked';
  if (code === 100) return 'removed';
  // 2 (malformed id) and 5 (HTML5 player error) are ours or the browser's, and
  // there is nothing useful to say about either beyond the generic sentence.
  return 'unknown';
}

export interface VideoLessonProps {
  lessonId: string;
  video: PlayerVideo;
  title: string;
  /**
   * The furthest second the student has reached in this video — the
   * `maxPositionSeconds` the heartbeat has been writing on every tick since
   * the player shipped, and which until now nothing ever read back.
   *
   * 0 means "start from the beginning", and the caller is expected to pass 0
   * for a lesson that is already complete.
   */
  resumeAt: number;
  onProgress: (response: HeartbeatResponse) => void;
  onError: () => void;
  /**
   * Who is watching, for the name drawn over the lecture. `null` for no
   * watermark.
   *
   * Over BOTH sources now. It used to be ours alone — YouTube's frame was the
   * student's to click, so anything drawn over it was in the way of its
   * controls. Since the shield (`youtube-shield.tsx`) the layer over the frame
   * is ours, and the name is simply one more thing drawn on it.
   */
  watermark?: string | null;
  /**
   * `false` for anything that is not a lesson — «البث المباشر» plays through
   * this same chrome, and it has no lesson row for the heartbeat to write to.
   * Off, the heartbeat never starts; nothing else changes.
   */
  trackProgress?: boolean;
}

/**
 * Take YouTube's frame out of the keyboard's reach as well as the pointer's.
 *
 * The chrome over it catches every tap, but a frame is a focus target in its
 * own right: Tab walks into it and on to YouTube's title link and copy-link
 * button, and Enter opens them. `inert` takes the frame and everything in it
 * out of focus order (and out of the accessibility tree, where our own
 * region, titled with the lesson, stands in for it); `tabIndex` is the same
 * wish spelled for an engine that predates `inert`.
 */
function sealFrame(frame: HTMLIFrameElement | null | undefined): void {
  if (!frame) return;
  frame.tabIndex = -1;
  frame.inert = true;
}

/**
 * Resume a few seconds BEFORE the furthest point, not on it.
 *
 * Whatever ended the last session — the Android OS reclaiming the tab, a
 * dropped connection, an incoming call — the last thing the student heard was
 * cut mid-sentence, and landing exactly on that second starts them mid-word
 * with no idea what the sentence was about. Five seconds is roughly one clause
 * of speech: enough to re-enter the thought, short enough that nobody
 * experiences it as being sent backwards.
 *
 * It doubles as the floor on the whole feature: anyone who watched five
 * seconds or less resumes at 0, so a student who opened the lesson, looked at
 * it and left is not greeted by «أكمل من 0:01».
 */
const RESUME_REWIND_SECONDS = 5;

function youtubeFrameClass(captions: boolean): string {
  return captions ? 'absolute inset-0 h-full w-full' : 'absolute inset-x-0 top-[-25%] h-[150%] w-full';
}

function resumePoint(furthestSeconds: number, durationSeconds: number): number {
  if (!Number.isFinite(furthestSeconds)) return 0;
  const point = Math.floor(furthestSeconds) - RESUME_REWIND_SECONDS;
  if (point <= 0) return 0;

  /*
   * `durationSeconds` is 0 when the length is unknown (the same condition that
   * turns `autoCompleteAvailable` off), so there is nothing to clamp against
   * and the stored position is all we have.
   *
   * When it IS known, a position at or past the end is stale rather than
   * meaningful: the instructor swapped the lesson's `youtubeId` for a shorter
   * cut and the progress row — which is keyed on the LESSON, not on the video —
   * kept a position from the old one. Asking YouTube to start past the end of
   * the new video is at best a black frame.
   */
  if (durationSeconds > 0 && point >= durationSeconds) return 0;

  return point;
}

export function VideoLesson({
  lessonId,
  video,
  title,
  resumeAt,
  onProgress,
  onError,
  watermark = null,
  trackProgress = true,
}: VideoLessonProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  /**
   * Kills the "player built, never ready" state.
   *
   * `loadYouTubeIframeApi` has its own timeout for a script that never
   * arrives, but the frame is a SECOND thing the network can swallow: the API
   * loads from `youtube.com`, the player it then builds loads from
   * `youtube-nocookie.com`, and a data bundle or filter can allow the first
   * and drop the second. YouTube reports nothing when that happens — `onError`
   * is for videos it managed to look up, not for a frame that never spoke —
   * so without this the poster is gone, no message is drawn, and the student
   * sits in front of an empty grey box.
   */
  const readyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [player, setPlayer] = useState<YouTubePlayer | null>(null);
  /**
   * The same YouTube player as `player`, typed for everything the shield's
   * bar drives. Separate because `player` is also what our own copy hands the
   * heartbeat — an adapter over a `<video>` with none of these methods.
   * `null` until `onReady`, and the shield is drawn only once it is not.
   */
  const [youtube, setYoutube] = useState<YouTubeApiPlayer | null>(null);
  /** What `onStateChange` last said — the shield's play/pause follows it. */
  const [youtubeState, setYoutubeState] = useState<number>(YT_STATE.UNSTARTED);
  /** Captions showing — the one time YouTube's frame is NOT cropped (see the mount below). */
  const [youtubeCaptions, setYoutubeCaptions] = useState(false);
  const [activated, setActivated] = useState(false);
  const [failure, setFailure] = useState<VideoFailure | null>(null);
  /**
   * The poster is the ONE image on this page with nothing behind it.
   *
   * `alt=""` is right — it is decoration, the title is already on the page —
   * but it also means a browser that fails to fetch it draws its broken-image
   * glyph in the middle of the player and nothing else. Dropping the element
   * instead leaves the scrim, the play disc and the duration exactly where
   * they were, which is what the `posterUrl == null` branch has always looked
   * like anyway.
   *
   * An index into `posterCandidates` rather than a flag, since «عاوز هنا يبقى
   * الصورة اللي أنا حاطّاها»: an uploaded lecture has a SECOND picture to
   * fall back to before it gives up on pictures altogether — see there.
   */
  const [posterAttempt, setPosterAttempt] = useState(0);
  /**
   * The last thing tried before giving up: a plain `<iframe>` embed, with no
   * IFrame API behind it.
   *
   * The API is a SEPARATE request from the video — `youtube.com/iframe_api` is
   * a script, and it is on more blocklists than YouTube itself (every ad
   * blocker and filtering DNS resolver ships a rule for it, because it is also
   * how a page tracks what you watched). A student whose network drops that
   * one file can still watch YouTube perfectly, and until now got nothing at
   * all from us.
   *
   * So instead of stopping at «مش قادرين نحمّل المشغّل», the player falls back
   * to the embed URL directly. What it costs is the API: no `getCurrentTime`,
   * so no heartbeat and no automatic completion — the fallback strip says so
   * and points at «خلاص · التالي». Playing without the progress bar beats not
   * playing.
   */
  const [plainFrame, setPlainFrame] = useState(false);
  /**
   * YouTube is unreachable from here altogether — the ministry tablet, some
   * school networks — so the lecture's place says so, with the way out (the
   * same lecture on a phone or a laptop), instead of a plain embed that would
   * only be another dark box. See `youtube-reach.ts`.
   */
  const [youtubeBlocked, setYoutubeBlocked] = useState(false);
  /**
   * What the head start learned while the poster was showing: whether the
   * IFrame API arrived, and whether YouTube's own hosts answer. `null` until
   * it is known. Refs, not state — they only ever decide what the next tap
   * does, and nothing renders from them.
   */
  const apiArrivedRef = useRef<boolean | null>(null);
  const reachRef = useRef<YouTubeReach | null>(null);
  const [nativeFullscreen, setFullscreen] = useState(false);
  /**
   * «ملء الشاشة» where the page cannot ask for it: the iPhone. Safari there
   * only fullscreens a bare <video>, through its own player — which drops
   * everything drawn over the picture, the viewer's name included. So on a
   * phone that has no `requestFullscreen`, the shell is pinned over the whole
   * viewport instead: the picture fills the screen, turning the phone sideways
   * turns it with it, and the name stays on it.
   */
  const [pseudoFullscreen, setPseudoFullscreen] = useState(false);
  const fullscreen = nativeFullscreen || pseudoFullscreen;
  /**
   * Our own copy could not play, so YouTube gets its turn after all.
   *
   * The mirror is tried FIRST — see `useMirror` — because it is the only
   * source that works on a ministry tablet. But it is newer than the YouTube
   * path and served from an origin with its own ways of failing, so a fatal
   * error here must not be a dead end for the students YouTube would have
   * served perfectly. One flag, and the component becomes what it always was.
   */
  const [mirrorFailed, setMirrorFailed] = useState(false);
  /**
   * The second the student chose to start from — their resume, or 0 from «من
   * الأول».
   *
   * State and not a ref, even though it is written exactly once. `MirrorVideo`
   * READS it while rendering, and a ref read during render is both a lint
   * error and a real hazard: it holds whatever was last written rather than
   * what this render was built from. Set in the same handler as `activated`,
   * so React batches the two and the element mounts already knowing where to
   * seek.
   */
  const [startedAt, setStartedAt] = useState(0);

  /*
   * What the poster tries, in order: the payload's `posterUrl` — the picture
   * the teacher set, or the one the API fell back to — and then, for an
   * UPLOADED lecture, the frame the encoder cut beside the ladder.
   *
   * That second entry is what stands between an uploaded lecture and a grey
   * box. The API only falls back to it when the teacher set nothing, so a
   * teacher's picture that fails to load (a deleted key, a flaky media
   * origin) used to drop straight to no picture at all, even though the
   * encoder's frame was sitting next to the playlist the whole time. Derived
   * from the playlist URL the same way the admin's preview derives it — a URL
   * the API already built, never one read out of a column.
   */
  const encoderFrame =
    video.provider === 'upload' && video.mirror !== null
      ? posterBesidePlaylist(video.mirror.hlsUrl)
      : null;
  const posterCandidates = [video.posterUrl, encoderFrame].filter(
    (url, index, all): url is string => url !== null && all.indexOf(url) === index,
  );
  const posterUrl = posterCandidates[posterAttempt] ?? null;

  // Computed once per render rather than inside `activate`, because the poster
  // has to PRINT the same second it is going to seek to. Two call sites, one
  // number: the label can never promise a resume point the player then ignores.
  const resumeSeconds = resumePoint(resumeAt, video.durationSeconds);

  /*
   * The accessible name of the poster's primary action.
   *
   * The visible label is «شغّل الفيديو» for everyone; the accessible name adds
   * the video, because a screen-reader user landing on this button out of
   * context has no poster to look at. When there is a resume it adds that too
   * — the resume line is a SIBLING of the button, not a child, so without this
   * nothing would tell a screen-reader user that pressing it lands them
   * twenty-seven minutes in, and they would meet «من الأول» next with no idea
   * what it undoes.
   *
   * Both branches keep the visible label as a literal substring (WCAG 2.5.3),
   * so «شغّل الفيديو» spoken into a speech-input device still presses it.
   */
  const playLabel =
    resumeSeconds > 0
      ? `${copy.player.play} — ${copy.player.resumeFrom} ${formatDuration(resumeSeconds)} — ${title}`
      : `${copy.player.play} — ${title}`;

  /**
   * The fallback embed URL, built the same way the API player's options are:
   * from the stored 11-char id and nothing else (spec §7 P3 — no URL ever
   * comes out of the database).
   */
  const plainEmbedSrc =
    video.youtubeId === null
      ? null
      : `https://www.youtube.com/embed/${video.youtubeId}?${new URLSearchParams({
          autoplay: '1',
          rel: '0',
          modestbranding: '1',
          playsinline: '1',
          hl: 'ar',
          cc_lang_pref: 'ar',
          start: String(resumeSeconds),
        }).toString()}`;

  useVideoHeartbeat({ lessonId, player: trackProgress ? player : null, onResponse: onProgress, onError });

  /*
   * The pinned version, made to actually cover the SCREEN.
   *
   * `fixed inset-0` pins to the viewport only when no ancestor is a
   * containing block for fixed elements — and one is: `.route-fade`, whose
   * finished page-enter animation leaves an identity `transform` behind (the
   * same trap `student-shell.tsx` documents for the assistant launcher). So
   * on the iPhone «ملء الشاشة» filled the page's content column instead: the
   * top bar and the tab bar stayed on screen over it, and on a scrolled page
   * the "fullscreen" player sat wherever the column's top happened to be —
   * «عاوز لما أكبّر الفيديو يكبّر الشاشة كلها». The attribute lets
   * `globals.css` take that transform away, and the page's scroll with it,
   * for exactly as long as the player is pinned.
   *
   * A ref beside the state because `toggleFullscreen` is a stable callback
   * the document keydown listener holds; it reads the current value rather
   * than the one it closed over.
   */
  const pseudoFullscreenRef = useRef(false);
  useEffect(() => {
    pseudoFullscreenRef.current = pseudoFullscreen;
    const root = document.documentElement;
    root.toggleAttribute('data-player-fullscreen', pseudoFullscreen);
    return () => root.removeAttribute('data-player-fullscreen');
  }, [pseudoFullscreen]);

  /**
   * `F` for fullscreen, the way YouTube does it.
   *
   * The embed used to answer `F` itself, but only while the IFRAME held focus,
   * so the page listened too. Now it is the only listener: the frame is
   * `inert` and built with `disablekb: 1`, so YouTube's own shortcuts are gone
   * — they included keys that do nothing we would want a student to find —
   * and the chrome over it answers the rest (see `player-chrome.tsx`).
   *
   * ⚠️ `event.code`, NOT `event.key`. This platform is Arabic, so on an Arabic
   * layout the F key emits "ب" and a `key === 'f'` test never fires for the
   * students most likely to be using it. `code` is the physical key and is
   * layout-independent — the same reason YouTube itself uses it.
   */
  /**
   * ## «الشاشة تقلب وتتلف كده شبه يوتيوب»
   *
   * Fullscreen alone is not what a phone user means by that. YouTube does two
   * things on one tap: it fills the screen AND it turns the picture sideways,
   * so a 16:9 video stops being a strip across the top of a portrait phone.
   * Without the rotation the button "works" and the video is still small,
   * which is the complaint.
   *
   * ⚠️ The lock has to come AFTER `requestFullscreen` resolves, not beside it:
   * every engine that implements it refuses an orientation lock from a
   * document that is not already fullscreen, and firing both at once loses the
   * race about half the time — the kind of bug that reproduces on one phone
   * and not the next one you pick up.
   *
   * ## Why every failure here is swallowed
   *
   * `screen.orientation.lock` is genuinely absent on iOS Safari, and a desktop
   * browser rejects it because there is nothing to rotate. Neither is an error
   * anybody can act on, and neither should stop the fullscreen that DID work.
   * An iPhone never gets this far anyway: it has no `requestFullscreen` on a
   * `<div>`, so it takes the pseudo-fullscreen branch at the top, and turning
   * the handset turns the pinned shell with it.
   */
  const toggleFullscreen = useCallback(() => {
    const shell = shellRef.current;
    if (!shell) return;

    if (typeof shell.requestFullscreen !== 'function') {
      setPseudoFullscreen((on) => !on);
      return;
    }

    if (document.fullscreenElement) {
      // Unlock BEFORE leaving, while the lock is still ours to release —
      // afterwards the call is a no-op and the phone can stay sideways.
      try {
        (screen.orientation as LockableOrientation | undefined)?.unlock?.();
      } catch {
        /* not supported here; nothing was locked */
      }
      void document.exitFullscreen().catch(() => {});
      return;
    }
    // Out of the pinned version first, if a refusal below had put us there.
    if (pseudoFullscreenRef.current) {
      setPseudoFullscreen(false);
      return;
    }

    shell.requestFullscreen().then(
      () => {
        void Promise.resolve((screen.orientation as LockableOrientation | undefined)?.lock?.('landscape')).catch(
          () => {
            /* no rotation here — see the note above */
          },
        );
      },
      /*
       * The browser HAS the method and still said no: the in-app browsers
       * a link from WhatsApp or Facebook opens in, a WebView that stubs it,
       * a permissions policy. Before, that was a button that did nothing at
       * all. The pinned version needs nothing from the browser, so it is
       * what «ملء الشاشة» means there too.
       */
      () => setPseudoFullscreen(true),
    );
  }, []);

  useEffect(() => {
    // The browser owns this state — Escape, the F11 key and the window chrome
    // can all leave fullscreen without going through the handler above, so it
    // is read back from the event rather than assumed on toggle.
    const syncFullscreen = () => setFullscreen(document.fullscreenElement === shellRef.current);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape') {
        setPseudoFullscreen(false);
        return;
      }
      if (event.code !== 'KeyF' || event.metaKey || event.ctrlKey || event.altKey) return;

      // Never steal the key from someone typing — a quiz answer, a search box,
      // a comment. `isContentEditable` covers rich-text fields that are not
      // inputs at all.
      const target = event.target as HTMLElement | null;
      if (target?.isContentEditable) return;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      event.preventDefault();
      toggleFullscreen();
    };

    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [toggleFullscreen]);

  /**
   * `startAt` is a parameter and not `resumeSeconds` read from the closure,
   * because the poster offers two different starts from the same handler — the
   * resume and «من الأول» — and the difference between them has to survive
   * into the `new api.Player(...)` call. There is no second chance: `start` is
   * read once, when the player is constructed, and never again.
   */
  /**
   * Which source this render is showing.
   *
   * The mirror wins when there is one, and that ORDER is the entire point of
   * the feature: YouTube first with our copy as a fallback would still leave
   * every ministry-tablet student watching the same dead frame, because the
   * fallback only ever runs after something reports a failure and a blocked
   * network reports nothing at all.
   */
  const useMirror = video.mirror !== null && !mirrorFailed;

  /**
   * An UPLOADED lecture. It exists on our origin and nowhere else.
   *
   * Everything YouTube-shaped below is gated on this being false: the API
   * player, the plain-embed fallback, the «افتحه على يوتيوب» link. Not to be
   * tidy — offering any of them here would send the student to a video that
   * does not exist, which is worse than the error it is trying to soften.
   */
  const isUpload = video.provider === 'upload';
  const youtubeId = video.youtubeId;

  /**
   * The lecture is uploaded and still being packaged.
   *
   * The row exists, the bytes are ours, and there is simply nothing to play
   * for the few minutes the encoder needs. A play button here would spin on a
   * playlist that 404s; the poster says so instead.
   */
  const stillProcessing = isUpload && video.mirror === null;

  /**
   * Bring up the YouTube player. Split out of `activate` so the mirror's
   * fatal-error path can reach it: by then `activated` is already true, and
   * the guard at the top of `activate` would refuse the very call that is
   * supposed to rescue the lesson.
   */
  /**
   * The IFrame API never came, or its frame never spoke. Two networks end up
   * here and they need opposite answers: one only drops the API script (the
   * plain embed plays), the other drops YouTube itself (nothing will). The
   * probe tells them apart — reusing the head start's answer when it has one.
   */
  const fallBack = useCallback(async () => {
    const id = video.youtubeId;
    if (id === null) return;
    const reach = reachRef.current ?? (await probeYouTube(id));
    reachRef.current = reach;
    if (reach === 'blocked') setYoutubeBlocked(true);
    else setPlainFrame(true);
  }, [video.youtubeId]);

  const startYouTube = useCallback(async (startAt: number) => {
    if (!mountRef.current) return;
    // No id means an uploaded lecture, and there is no YouTube player to
    // build. Reaching here at all would be a bug in the caller, so it fails
    // closed rather than constructing a player for `undefined`.
    if (video.youtubeId === null) return;

    try {
      const api = await loadYouTubeIframeApi();
      if (!mountRef.current) return;

      const instance = new api.Player(mountRef.current, {
        videoId: video.youtubeId,
        // The no-cookie host, reconstructed from the stored 11-char id. No
        // URL is ever read from the database (Global Constraint / spec §7 P3).
        host: YOUTUBE_NOCOOKIE_HOST,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          hl: 'ar',
          cc_lang_pref: 'ar',
          origin: window.location.origin,
          /*
           * «شيلها»: no YouTube controls at all. Its bar is where the copy-link
           * and the logo live, and it would sit UNDER the shield anyway —
           * drawn, visible, and dead to every tap, which reads as a broken
           * player. Ours is drawn on top instead (`youtube-shield.tsx`).
           *
           * `disablekb` for the same reason on the keyboard: the frame is
           * `inert` and cannot take focus, but a frame that somehow did would
           * otherwise answer YouTube's keys and not ours.
           *
           * `iv_load_policy: 3` turns video annotations off — boxes an
           * uploader can draw on the picture that link out to other YouTube
           * pages, and that the shield would leave on screen, visible and
           * dead to every tap.
           *
           * `fs` is gone with the bar it lived in: fullscreen is OUR shell now,
           * which is also what keeps the name on the picture in fullscreen.
           */
          controls: 0,
          disablekb: 1,
          iv_load_policy: 3,
          /*
           * Where to begin. 0 is exactly what the parameter means when it is
           * absent, so this is passed unconditionally rather than spread in.
           *
           * `start` applies at construction and nowhere else, which is the
           * behaviour this feature wants: one seek per visit to the page. A
           * student who then scrubs somewhere else keeps their scrub — nothing
           * here ever drags the playhead back.
           *
           * ⚠️ YouTube seeks to the nearest keyframe AT OR BEFORE this second,
           * so playback can genuinely begin several seconds earlier than the
           * number the poster printed. That is the harmless direction (a little
           * more context, never a skipped sentence) and it is why the poster
           * says «أكمل من» rather than quoting an exact timestamp as a promise.
           */
          start: startAt,
        },
        events: {
          onReady: (event) => {
            if (readyTimerRef.current) {
              clearTimeout(readyTimerRef.current);
              readyTimerRef.current = null;
            }
            playerRef.current = event.target;
            setPlayer(event.target);
            setYoutube(event.target);

            /*
             * Fullscreen has to be granted to the frame, not just enabled in
             * the player.
             *
             * The IFrame API builds this element itself, so there is no JSX
             * where `allowFullScreen` could be written — `<YouTubeEmbed>` and
             * the resource list, which DO render their own iframes, have
             * carried the attribute all along, and this player is the one that
             * never did. Combined with `Permissions-Policy` defaulting
             * `fullscreen` to `self`, a cross-origin player frame had no path
             * to fullscreen at all: on a phone the video stayed a strip at the
             * top of the page and turning the handset sideways did nothing.
             *
             * Both spellings: `allow="fullscreen"` is the Permissions-Policy
             * delegation the modern engines read, `allowfullscreen` is the
             * legacy boolean older WebKit still honours.
             */
            const frame = event.target.getIframe?.();
            if (frame) {
              frame.setAttribute('allow', FRAME_ALLOW);
              frame.setAttribute('allowfullscreen', '');
            }
            sealFrame(frame);

            /*
             * ⚠️ AND ACTUALLY PLAY IT. Constructing a player does not start one.
             *
             * `new api.Player(...)` builds the frame and leaves it CUED: the
             * poster this component drew disappears and is replaced by
             * YouTube's own poster, with YouTube's own play button in the
             * middle of it. So the student pressed «شغّل الفيديو», watched the
             * page swap one play button for another, and had to press a second
             * one — inside a cross-origin frame — before anything happened.
             * Reported as «ضغطت على علامة البلاي… بيخلينا نفتح كمان اللي هو
             * بتاع اليوتيوب».
             *
             * There was never an `autoplay: 1` in `playerVars` either, which is
             * the other way to spell this. `playVideo()` is the better one:
             * `autoplay` is read at construction and is silently ignored by the
             * autoplay policy on some engines, whereas this call inherits the
             * user activation from the tap that built the player — the whole
             * player exists because of a click, so the gesture is always there.
             *
             * `start` is unaffected: it is a construction-time parameter and
             * has already been applied to the cued position, so this plays FROM
             * the resume point rather than from zero.
             */
            event.target.playVideo();
          },
          onStateChange: (event) => setYoutubeState(event.data),
          // The `event.data` code was always there — `lib/youtube.ts` even
          // types it — and was always dropped on the floor.
          onError: (event) => setFailure(failureOfCode(event.data)),
        },
      });
      playerRef.current = instance;
      // Sealed now, not at `onReady`: the frame is on the page from this line,
      // and on a slow connection `onReady` can be seconds away.
      sealFrame(shellRef.current?.querySelector('iframe'));

      // Armed AFTER construction so it only ever measures the frame, never the
      // script fetch that `loadYouTubeIframeApi` already bounds. `onReady`
      // above disarms it; nothing else can, which is the point.
      readyTimerRef.current = setTimeout(() => {
        readyTimerRef.current = null;
        if (playerRef.current !== instance) return;
        // The frame was built on `youtube-nocookie.com` and never spoke. Take
        // it down and let the plain embed try the ordinary host instead —
        // filters routinely carry one of the two domains and not the other.
        instance.destroy();
        playerRef.current = null;
        void fallBack();
      }, FRAME_READY_TIMEOUT_MS);
    } catch {
      // `loadYouTubeIframeApi()` threw, or the constructor did: the script
      // never arrived — an ad blocker, filtered DNS, a captive network, or a
      // network with no YouTube at all. `fallBack` tells the last one apart.
      void fallBack();
    }
  }, [video.youtubeId, fallBack]);

  /*
   * A head start while the poster is still showing — see `prewarm.ts`. Once
   * the lecture is activated there is nothing left to warm, and while an
   * upload is still being prepared there is nothing to fetch.
   *
   * Our copy and YouTube are mutually exclusive on purpose: a lecture we
   * serve never touches YouTube (not even to warm it — on a blocked network
   * that request is the thing that hangs).
   */
  const mirrorHlsUrl = useMirror && video.mirror ? video.mirror.hlsUrl : null;
  useEffect(() => {
    if (activated || stillProcessing) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
      .connection;
    if (!mayPrewarm(connection)) return;
    if (mirrorHlsUrl !== null) return whenIdle(() => void prewarmMirror(mirrorHlsUrl));
    if (!useMirror && video.youtubeId !== null) {
      const id = video.youtubeId;
      return whenIdle(() => {
        void prewarmYouTube().then((arrived) => {
          apiArrivedRef.current = arrived;
        });
        void probeYouTube(id).then((reach) => {
          reachRef.current = reach;
        });
      });
    }
  }, [activated, stillProcessing, mirrorHlsUrl, useMirror, video.youtubeId]);

  const activate = useCallback(async (startAt: number) => {
    if (activated || !mountRef.current) return;
    // Nothing to play yet. The poster is already saying so; this is the guard
    // that keeps a keyboard activation from getting past it.
    if (stillProcessing) return;

    if (useMirror) {
      /*
       * «لما أضغط عليها الفيديو يشتغل على طول» — one tap, and it plays.
       *
       * The `<video>` used to be left to start itself (`autoPlay`) once it
       * mounted on the NEXT render. That render lands after the tap has been
       * handled, so the start was an autoplay, not a response to the tap —
       * and Safari refuses an autoplay with sound. The student pressed the
       * poster, got a paused player with a second play button on it, and had
       * to press again.
       *
       * So the element is rendered NOW, inside the tap (`flushSync`), and
       * asked to play while the tap is still being handled. It has no source
       * yet — hls.js attaches one a moment later — and that is fine: `play()`
       * on an empty element leaves it un-paused, so it starts the moment
       * there is a frame, and the browser has already seen the gesture it
       * wanted. `autoPlay` stays on the element as the second route.
       *
       * If the browser refuses anyway, the rejection is swallowed and the
       * element stays paused — which is the bar's big play disc, one more
       * tap. Degraded, never stuck.
       */
      flushSync(() => {
        setActivated(true);
        setStartedAt(startAt);
      });
      const element = shellRef.current?.querySelector('video');
      // `Promise.resolve` around it: an engine old enough to return nothing
      // from `play()` must not turn the tap into a TypeError.
      if (element) void Promise.resolve(element.play()).catch(() => undefined);
      return;
    }

    setActivated(true);
    setStartedAt(startAt);

    /*
     * Both facts already in, and both say no: the script never arrived AND
     * YouTube's own hosts do not answer. That is a network without YouTube,
     * and the tap gets the answer now instead of after the twelve-second
     * watchdog and a dark plain embed. Anything less certain — one signal,
     * or none yet — still tries the player first.
     */
    if (apiArrivedRef.current === false && reachRef.current === 'blocked') {
      setYoutubeBlocked(true);
      return;
    }

    await startYouTube(startAt);
  }, [activated, stillProcessing, useMirror, startYouTube]);

  /**
   * «محاولة تانية» from the blocked card. Forgets what the head start
   * concluded and tries the real player again — the card may have been a slow
   * network's false alarm, and only the player can prove it. When the frame
   * already came and went, the node it was built in is gone, and a reload is
   * the clean way to get one back.
   */
  const retryYouTube = useCallback(() => {
    if (!mountRef.current?.isConnected) {
      window.location.reload();
      return;
    }
    apiArrivedRef.current = null;
    reachRef.current = null;
    setYoutubeBlocked(false);
    setPlainFrame(false);
    void startYouTube(startedAt);
  }, [startYouTube, startedAt]);

  /*
   * «ملاحظاتي» beside the player reads the second and seeks through
   * `player-bridge` rather than through props — see there. Published only
   * while this player can actually answer: the plain embed (no API) and a
   * lecture still processing publish nothing, and the panel offers no «on
   * this minute» for them.
   *
   * Seeking a poster STARTS it at that second — the tap on the note is the
   * gesture `activate` needs. Seeking a running player moves it and plays.
   */
  useEffect(() => {
    if (plainFrame || stillProcessing) {
      publishPlayer(null);
      return;
    }
    publishPlayer({
      now: () => {
        if (!activated || !player) return null;
        const at = player.getCurrentTime();
        return Number.isFinite(at) ? Math.floor(at) : null;
      },
      seek: (seconds) => {
        if (!activated) {
          void activate(seconds);
          return;
        }
        if (youtube) {
          youtube.seekTo(seconds, true);
          youtube.playVideo();
          return;
        }
        const element = shellRef.current?.querySelector('video');
        if (element) {
          element.currentTime = seconds;
          void Promise.resolve(element.play()).catch(() => undefined);
        }
      },
    });
    return () => publishPlayer(null);
  }, [activate, activated, plainFrame, player, stillProcessing, youtube]);

  // The frame replaced the node React rendered, so React's className update
  // lands nowhere — it is written onto the frame itself.
  useEffect(() => {
    const frame = youtube?.getIframe?.();
    if (frame) frame.className = youtubeFrameClass(youtubeCaptions);
  }, [youtube, youtubeCaptions]);

  useEffect(() => {
    return () => {
      if (readyTimerRef.current) clearTimeout(readyTimerRef.current);
      readyTimerRef.current = null;
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, []);

  return (
    <>
    <div
      ref={shellRef}
      className={cn(
        // aspect-video reserves the exact box in CSS before any JS runs, and
        // the iframe is injected INTO it — CLS stays at 0 whether the API
        // loads in 200ms, in four seconds, or never.
        'relative w-full overflow-hidden bg-surface-2',
        // ⚠️ The reserved aspect box has to come OFF in fullscreen. Left on, the
        // element is still 16:9 inside a screen that is not, so the video sits
        // letterboxed in the middle of a black page instead of filling it. The
        // border and radius go too — a rounded rectangle with a hairline round
        // it is furniture for a card, not for a screen.
        fullscreen ? 'h-full' : 'aspect-video rounded-lg border border-line',
        pseudoFullscreen && 'fixed inset-0 z-[60] h-dvh w-screen bg-black',
      )}
    >
      {/*
        The IFrame API REPLACES this node and the frame keeps its class.

        Taller than the box, by a quarter above and below, and the shell's
        `overflow-hidden` crops the excess. YouTube fits the picture to the
        frame's WIDTH and centres it, so the lecture is exactly as large as
        before — but everything YouTube pins to the frame's EDGES now lands
        off screen: the title and channel bar along the top, and along the
        bottom the logo, the copy-link button and «المزيد من الفيديوهات».
        `controls: 0` does not stop those: the desktop embed draws them on
        every pause, the mobile one on every seek, and they sat under our
        bar as a second, dead player — «مش منسق ولا نظيف».

        Except while captions are on: YouTube pins THOSE to the frame's
        bottom edge too, so a cropped frame shows a student who asked for
        captions none at all. With captions on, the frame is the box again.

        The API copies this class onto the frame it swaps in; after that,
        React cannot see the frame, so an effect writes the class onto it.
      */}
      <div ref={mountRef} className={youtubeFrameClass(youtubeCaptions)} />

      {/*
        «النسخة اللي عندنا». Rendered INSTEAD of the YouTube frame, not beside
        it — the mount div above stays empty in this branch and costs nothing.

        `activated` gates it for the same reason it gates everything else: the
        poster is the page's first paint and a video element that starts
        fetching a playlist before anyone pressed play would spend a student's
        data on a lesson they were only scrolling past.
      */}
      {activated && useMirror && video.mirror ? (
        <MirrorVideo
          mirror={video.mirror}
          title={title}
          posterUrl={posterUrl}
          startAt={startedAt}
          onPlayer={setPlayer}
          fullscreen={fullscreen}
          onToggleFullscreen={toggleFullscreen}
          watermark={watermark}
          onFatal={(reason) => {
            setMirrorFailed(true);
            if (reason === 'rate-limited') {
              // Only an uploaded lecture's key can be refused, and it has no
              // YouTube behind it — say it is a pause, not a fault.
              setFailure('keyRateLimited');
              return;
            }
            if (isUpload) {
              // Nowhere to go. This lecture is ours and only ours, so the
              // panel names that instead of quietly trying a YouTube video
              // that was never uploaded.
              setFailure('ourCopyFailed');
              return;
            }
            // Straight on to YouTube, from the same second. The student sees
            // one reload of the frame rather than an error, and for everyone
            // whose network allows YouTube that is the end of it.
            void startYouTube(startedAt);
          }}
        />
      ) : null}

      {/*
        YouTube's frame, behind glass — from the moment it exists.

        Two layers for two moments. Until `onReady` the API has no methods to
        drive, so there is nothing for a bar to do: this is just the glass, and
        a spinner on it. But the frame is ALREADY on the page and already
        drawing YouTube's poster, with its title and copy-link button on it,
        and on a slow connection it sits like that for seconds. A shield that
        waited for `onReady` would leave exactly that window open.

        Neither is drawn once the plain embed has taken over — see the note on
        that frame below — nor over a failure, whose panel has a link of its
        own to offer.
      */}
      {activated && !(useMirror && video.mirror) && youtubeId !== null && !plainFrame && !failure && !youtubeBlocked ? (
        youtube === null ? (
          <div
            aria-hidden="true"
            data-player-glass=""
            className="absolute inset-0 z-[5] grid place-items-center"
            onContextMenu={(event) => event.preventDefault()}
          >
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-accent" />
          </div>
        ) : (
          <YouTubeShield
            player={youtube}
            state={youtubeState}
            title={title}
            fullscreen={fullscreen}
            onToggleFullscreen={toggleFullscreen}
            watermark={watermark}
            onCaptionsChange={setYoutubeCaptions}
          />
        )
      ) : null}

      {/*
        The fullscreen control, and the whole point of this change: `F` was the
        only way in, and a phone has no F key — so on the device where a 16:9
        strip across the top of a portrait screen hurts most, there was no
        control at all.

        Only once the player is ACTIVATED: over the poster it would sit on top
        of «شغّل الفيديو» and steal the tap that starts the lesson, to put a
        student fullscreen on a video that has not begun.

        And only while no bar of ours is drawn — our copy and the shielded
        YouTube player each carry this button in their own bar. What is left
        is the wait for the frame, and the plain embed.
      */}
      {activated && !(useMirror && video.mirror) && youtube === null && !youtubeBlocked ? (
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={fullscreen ? copy.player.exitFullscreen : copy.player.enterFullscreen}
          title={fullscreen ? copy.player.exitFullscreen : copy.player.enterFullscreen}
          className={cn(
            'absolute bottom-2 end-2 z-10 grid size-10 place-items-center rounded-full',
            'bg-[color-mix(in_oklch,black,transparent_35%)] text-white backdrop-blur-sm',
            'opacity-70 transition-opacity duration-[160ms] ease-out hover:opacity-100 focus-visible:opacity-100',
          )}
        >
          <FullscreenIcon exiting={fullscreen} />
        </button>
      ) : null}

      {/*
        The fallback embed. `youtube.com`, deliberately NOT the nocookie host
        the API player uses: when the API player is the thing that failed, the
        host it was built on is one of the two suspects, and repeating it would
        make this a retry of the same request rather than a different attempt.

        `autoplay=1` is safe here in a way it is not for the API player: this
        frame is only ever mounted because the student pressed play, so the
        gesture that permits autoplay has already happened.

        ⚠️ UNSHIELDED, and it has to be. The shield works by taking every tap
        and replaying it through the IFrame API — and this frame exists
        precisely because the API never arrived. Covered, it would be a video
        nobody can play, pause or seek, so it keeps YouTube's own controls,
        copy-link button included. It is also the rare path: the API script
        blocked while YouTube itself is not.
      */}
      {plainFrame && plainEmbedSrc !== null ? (
        <iframe
          title={title}
          src={plainEmbedSrc}
          allow={FRAME_ALLOW}
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : null}

      {/*
        The lecture is ours, and the encoder has not finished with it yet.

        Rendered INSTEAD of the poster — before this, an upload still being
        packaged showed a normal play button over a playlist URL that 404s, so
        a student who arrived in the first few minutes after the instructor
        uploaded got the same spinning grey box this whole feature exists to
        end. It self-heals on the next page load, which is exactly why it had
        to say so rather than look broken.
      */}
      {stillProcessing ? (
        <div
          role="status"
          className={cn(
            'absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface-2 px-6',
            'text-center text-fg-muted',
          )}
        >
          <span
            aria-hidden="true"
            className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-accent"
          />
          <p className="text-[length:var(--fs-text-sm)]">{copy.player.videoProcessing}</p>
        </div>
      ) : null}

      {!activated && !stillProcessing ? (
        /*
          The poster is a DIV that CONTAINS the play button; it used to BE the
          button.

          One full-bleed `<button>` with the disc and the label inside it was
          the right shape right up until «من الأول» arrived, because a button
          inside a button is invalid HTML — the parsers that do not simply drop
          the inner one give it no reliable click of its own, and the two
          starts this poster now offers would have collapsed into one.

          So: the primary action is an invisible full-bleed `<button>` sitting
          UNDER the furniture, the furniture is `pointer-events-none` so taps
          fall straight through to it, and the restart control on top is the
          one element that takes its own tap. The whole poster is still a
          single tap target for «شغّل الفيديو», exactly as it was — which
          matters most on the phone, where precision is worst.

          `group` and the hover wash moved up here with it, so the disc still
          grows on hover of anywhere in the poster.
        */
        <div
          className={cn(
            'group absolute inset-0 flex h-full w-full flex-col items-center justify-center gap-3',
            'bg-surface-2 transition-colors duration-[160ms] ease-out hover:bg-surface-3',
          )}
        >
          {posterUrl ? (
            <>
              {/*
                Full opacity now, with a scrim over it instead of 60% opacity
                on the image itself. Fading the artwork made BOTH things worse:
                a cover the instructor designed came out washed and grey, and
                the control on top of it still had no guaranteed contrast,
                because the surface behind a translucent image is whatever the
                image happens to be. A solid scrim fixes the contrast at a
                known value and leaves the picture looking like a picture.

                Absolutely positioned inside the reserved box, so its own
                intrinsic size can never move anything.
              */}
              {/* Keyed by its URL: a failed candidate is replaced by a NEW
                  element for the next one, rather than the old one being
                  re-pointed and inheriting its error state. */}
              <img
                key={posterUrl}
                src={posterUrl}
                alt=""
                onError={() => setPosterAttempt((attempt) => attempt + 1)}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <span aria-hidden="true" className="absolute inset-0 bg-black/45" />
            </>
          ) : null}

          {/*
            The tap target: the whole poster, transparent, sitting under every
            piece of furniture drawn below it. It deliberately carries no
            children — a child would be a second thing to hit-test, and the
            restart control has to be the only one. Its whole accessible name
            therefore comes from `aria-label`; see `playLabel` above.
          */}
          <button
            type="button"
            onClick={() => void activate(resumeSeconds)}
            aria-label={playLabel}
            className="absolute inset-0 h-full w-full"
          />

          {/*
            The primary action on the page, and now sized like one.

            It was a 56px ring in `bg-surface-1` with an accent glyph — a
            ghost button floating on a faded picture. «كبّرها شوية، إن هي اللي
            تلفت الانتباه، ويبقى واضح إن أشغّل الفيديو.» So: filled with the
            accent, 80px on a phone and 96px on anything wider, and it now
            carries the WORDS «شغّل الفيديو» underneath instead of repeating the
            lesson title that is already printed above the player.

            `#1A1206` on amber is the fixed near-black this product uses on
            every accent fill — a theme-following colour would vanish in light
            mode.
          */}
          <span
            className={cn(
              // `pointer-events-none` on every piece of furniture from here
              // down: they are painted above the full-bleed button and would
              // otherwise punch dead spots in the middle of the tap target —
              // the disc most of all, since it is exactly where a finger aims.
              'pointer-events-none',
              'relative flex h-20 w-20 items-center justify-center rounded-full sm:h-24 sm:w-24',
              'bg-accent text-[#1A1206] shadow-lg',
              'transition-transform duration-[160ms] ease-out group-hover:scale-105',
            )}
          >
            <PlayIcon className="h-9 w-9 sm:h-10 sm:w-10" />
          </span>
          {/* White only when a poster (and therefore the scrim) is behind it —
              on a coverless lesson the surface is `bg-surface-2`, where white
              fails contrast in light mode. */}
          <span
            className={cn(
              'pointer-events-none relative text-[length:var(--fs-title-4)] font-semibold',
              posterUrl ? 'text-white' : 'text-fg',
            )}
          >
            {copy.player.play}
          </span>

          {/*
            The resume line REPLACES the total duration; it does not join it.

            The overlay's whole height is 9/16 of the player's width — 184px
            when the player is 328px wide, which is a 360px phone minus the
            page's `px-4`. An 80px disc, «شغّل الفيديو», a duration AND a 44px
            restart control come to more than that, and the first thing to
            overflow a `justify-center` column is the thing at the bottom. The
            duration is the one of the four that is also printed against this
            lesson in the outline further down the same page, so it is the one
            that gives way — and only in the case where there is something more
            useful to say.
          */}
          {resumeSeconds > 0 ? (
            <div className="pointer-events-none relative flex items-center gap-2">
              <span
                className={cn(
                  'text-[length:var(--fs-mono-label)]',
                  posterUrl ? 'text-white/80' : 'text-fg-muted',
                )}
              >
                {copy.player.resumeFrom}
              </span>
              {/* The clock in its own span so it keeps `.mono .tabular`. A
                  `{time}` placeholder inside the Arabic string would have put
                  these digits in the body font — see `copy.player.resumeFrom`. */}
              <span
                className={cn(
                  'mono tabular text-[length:var(--fs-mono-label)]',
                  posterUrl ? 'text-white' : 'text-fg',
                )}
              >
                {formatDuration(resumeSeconds)}
              </span>
              {/*
                `pointer-events-auto` against the row's `none`: this is the one
                thing on the poster that must NOT fall through to the resume.

                `min-h-11` is the 44px target the rest of the mobile pass
                settles on. Sized by its own text and not stretched to it: a
                two-word pill that filled the poster's width would read as the
                primary action, and it is the escape hatch.
              */}
              <button
                type="button"
                onClick={() => void activate(0)}
                aria-label={`${copy.player.restart} — ${title}`}
                className={cn(
                  'pointer-events-auto inline-flex min-h-11 items-center rounded-md px-3',
                  'text-[length:var(--fs-text-sm)] transition-colors duration-[160ms] ease-out',
                  posterUrl
                    ? 'border border-white/40 text-white hover:bg-white/15'
                    : 'border border-line text-fg-muted hover:bg-surface-3 hover:text-fg',
                )}
              >
                {copy.player.restart}
              </button>
            </div>
          ) : video.durationSeconds > 0 ? (
            <span
              className={cn(
                'mono tabular pointer-events-none relative text-[length:var(--fs-mono-label)]',
                posterUrl ? 'text-white/80' : 'text-fg-muted',
              )}
            >
              {formatDuration(video.durationSeconds)}
            </span>
          ) : null}
        </div>
      ) : null}

      {/*
        The failure NAMES itself now, and offers the action that matches it.

        One sentence for four unrelated causes left the student with nothing to
        do and the instructor with nothing to check. Every branch also offers
        the video on YouTube directly — the escape hatch for the student and, at
        the same time, the diagnostic: a video that plays there and not here is
        embedding-blocked, which is the failure the admin's save-time check and
        its own preview now catch first.
      */}
      {youtubeBlocked && youtubeId !== null ? (
        <YouTubeBlockedCard youtubeId={youtubeId} title={title} onRetry={retryYouTube} />
      ) : null}

      {failure ? (
        <div
          role="status"
          className={cn(
            'absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface-2 px-6',
            'text-center text-[length:var(--fs-text-sm)] text-fg-muted',
          )}
        >
          <p>{FAILURE_COPY[failure]}</p>
          <div className="flex items-center gap-4">
            {/*
              No retry here any more. The one failure a retry could clear —
              the API script not loading — no longer reaches this panel at
              all: it falls back to the plain embed instead, which is a better
              answer than asking the student to press the same button again.
              What is left are the three YouTube REPORTED, and every one of
              them is about the video rather than the connection.

              And nothing at all for an uploaded lecture: there is no YouTube
              page behind it, so this link would be a promise of a video that
              does not exist.
            */}
            {youtubeId !== null ? (
              <a
                href={`https://www.youtube.com/watch?v=${youtubeId}`}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {copy.player.videoOpenOnYouTube}
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>

    {/*
      Sits UNDER the player, not over it: the fallback frame is YouTube's own
      chrome, and a bar across its bottom edge would land on the controls.

      Always carries the YouTube link, because the fallback is the last thing
      this component can try — if the embed is dark too, this sentence is the
      only route left to the lesson.
    */}
    {plainFrame && youtubeId !== null ? (
      <p
        role="status"
        className="mt-2 text-[length:var(--fs-text-sm)] text-fg-muted"
      >
        {copy.player.videoFallbackNote}{' '}
        <a
          href={`https://www.youtube.com/watch?v=${youtubeId}`}
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          {copy.player.videoOpenOnYouTube}
        </a>
      </p>
    ) : null}
    </>
  );
}
