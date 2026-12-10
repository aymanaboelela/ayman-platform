import { z } from 'zod';

// Both DB URLs are Postgres connections (one runtime, one migration-only with DDL
// rights) — reject anything else (e.g. a stray mysql:// or sqlite: string) before
// Prisma gets a chance to fail with a much less obvious error.
const postgresUrl = z
  .string()
  .url()
  .refine((value) => value.startsWith('postgresql://') || value.startsWith('postgres://'), {
    message: 'must be a postgresql:// connection string',
  });

// Same trap as APP_URL below: WHATWG URL parsing treats an unrecognized
// scheme as opaque, so a bare `.url()` happily accepts `localhost:3300` or
// `ftp://...`. Better Auth uses this as its own baseURL for callback/cookie
// construction, so a scheme typo here must crash at boot too.
const httpUrl = z
  .string()
  .url()
  .refine((value) => value.startsWith('http://') || value.startsWith('https://'), {
    message: 'must be an http:// or https:// URL',
  });

// An optional credential that treats an empty string exactly like an unset
// variable. Deployment tooling (compose's `${VAR:-}` substitution, Dokploy's
// env editor, a `.env` line left as `VAR=""`) supplies "not configured" as an
// empty string far more often than by omitting the key, and there is no
// meaningful difference between the two for a credential. Without this,
// leaving an optional provider blank crashes the entire API at boot.
const optionalSecret = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.string().min(1).optional(),
);

// The same rule for a setting that has a FALLBACK rather than being optional.
//
// ⚠️ `.default()` does not cover this on its own. Zod applies a default to
// `undefined` and to nothing else, so `z.string().min(1).default('x')` reads an
// empty string as "present but invalid" and throws.
//
// That is not hypothetical. `GROQ_MODEL` shipped as exactly that line,
// `docker-compose.yml` substituted the unset variable as `''`, and the API
// refused to boot — which took the WHOLE PLATFORM down, because `web` waits on
// `api`'s healthcheck and Traefik has no backend to route to without it. Every
// public page answered `404 page not found` for an hour, over a variable whose
// only job is choosing which model writes a chat reply.
//
// So: a variable that configures an optional feature must never be able to
// stop the API from starting. Empty means "not set", here as above.
// The same normalisation for an optional URL — see `optionalSecret` above for
// why an empty string has to mean "unset" rather than "present and invalid".
const optionalHttpUrl = z.preprocess((value) => (value === '' ? undefined : value), httpUrl.optional());

const optionalWithDefault = (fallback: string) =>
  z.preprocess((value) => (value === '' ? undefined : value), z.string().min(1).default(fallback));

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_PORT: z.coerce.number({ message: 'must be a number' }).int().min(1).max(65535),
    // WHATWG URL parsing treats an unrecognized scheme as opaque, so a bare
    // `.url()` happily accepts `localhost:3200` (parsed as scheme "localhost")
    // or `ftp://...`. Better Auth reads this for trusted-origin/cookie config in
    // Plan 2, so a scheme typo here must crash at boot, not silently misconfigure
    // auth — require http(s) explicitly.
    APP_URL: httpUrl,
    DATABASE_URL: postgresUrl,
    DIRECT_DATABASE_URL: postgresUrl,
    REDIS_URL: z
      .string()
      .url()
      .refine((value) => value.startsWith('redis://') || value.startsWith('rediss://'), {
        message: 'must be a redis:// connection string',
      }),

    // ── Better Auth ────────────────────────────────────────────────────
    // Signs session tokens and CSRF-related state — Better Auth itself
    // requires at least 32 characters.
    BETTER_AUTH_SECRET: z.string().min(32, 'must be at least 32 characters'),
    // Better Auth's own baseURL: drives callback URLs and cookie domain
    // inference. Same scheme trap as APP_URL, so the same explicit check.
    BETTER_AUTH_URL: httpUrl,

    // OAuth providers are optional so local development can boot before the
    // provider apps exist in Google/Apple's consoles — but a client id
    // without its matching secret (or vice versa) is a half-configured
    // provider that would fail at request time instead of at boot, so the
    // pairing is enforced below with `.refine()`.
    //
    // `optionalSecret`, not a bare `.optional()`: these arrive through
    // `docker-compose.yml`'s `${GOOGLE_CLIENT_ID:-}` substitution, which sets
    // the variable to the EMPTY STRING rather than leaving it unset whenever
    // the operator hasn't filled it in yet. A bare `.min(1).optional()` reads
    // that as "present but invalid" and refuses to boot the whole API over an
    // optional provider — so an empty value is normalised to "absent" first.
    GOOGLE_CLIENT_ID: optionalSecret,
    GOOGLE_CLIENT_SECRET: optionalSecret,
    /**
     * «يوتيوب» — the OAuth client the admin's «ربط قناة اليوتيوب» goes through
     * (`modules/youtube-studio`). A SEPARATE client from `GOOGLE_CLIENT_*`:
     * that one signs students in with the `openid email` scopes, and asking it
     * for `youtube.force-ssl` would put a scary consent screen in front of
     * every student. Its redirect URI is `<APP_URL>/api/admin/youtube/oauth/callback`.
     *
     * Both optional and deliberately NOT paired with a boot-time refine: half a
     * pair only makes the screen say «الربط مش متاح», and an API that refuses
     * to boot takes the whole domain down (CLAUDE.md §5).
     */
    YOUTUBE_OAUTH_CLIENT_ID: optionalSecret,
    YOUTUBE_OAUTH_CLIENT_SECRET: optionalSecret,

    /**
     * «البث المباشر»'s own daily share of the Google Cloud project's 10,000
     * YouTube units (chat bridge, posting to YouTube, mutes, status looks).
     * Optional; 6,000 by default on every stack — each stack has its OWN
     * Google Cloud project, and the rest of it is left to «يوتيوب» (the
     * studio) and the video mirror. Past it the platform chat
     * keeps working and only the YouTube side stops until midnight Pacific.
     * An empty value means the default (an empty string must not crash boot).
     */
    LIVE_YOUTUBE_DAILY_UNITS: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.coerce.number().int().min(0).max(10_000).optional(),
    ),
    APPLE_CLIENT_ID: optionalSecret,
    APPLE_TEAM_ID: optionalSecret,
    APPLE_KEY_ID: optionalSecret,
    APPLE_PRIVATE_KEY: optionalSecret,

    /**
     * Origin that serves uploaded media. Deliberately not the app origin —
     * spec §7 P6: a same-origin HTML upload is same-origin XSS regardless of
     * CSP. Plan 6 Task 13 owns the actual upload pipeline; this plan only
     * resolves storage keys already in the database into URLs.
     *
     * In this deployment media is served by THIS SAME NestJS process
     * (`GET /media/:prefix/:name`, excluded from the `/api` prefix) on
     * `API_PORT` — so the default here must point at that port, not a
     * separate one nothing listens on.
     */
    MEDIA_BASE_URL: httpUrl.default('http://localhost:3300/media'),

    /**
     * التسويق — the WhatsApp sender sidecar (`services/wa`), reachable only on
     * the compose network.
     *
     * OPTIONAL, and the whole marketing feature reports `disabled` without it.
     * That is not a convenience: this variable is what decides whether the
     * platform can speak from somebody's personal phone at all, and a
     * deployment that has not deliberately set it must not be one keystroke
     * away from doing so. Local development sets nothing and the admin screen
     * says so plainly.
     *
     * `optionalHttpUrl` and not a bare `.optional()` for the reason every
     * other optional variable here carries a preprocess: compose substitutes
     * an unset `${WA_SERVICE_URL:-}` as the EMPTY STRING, and an empty string
     * that fails `.url()` takes the entire API down at boot over a feature
     * nobody switched on.
     */
    WA_SERVICE_URL: optionalHttpUrl,
    /**
     * Shared secret for that sidecar, sent as `x-wa-token`.
     *
     * The sidecar has no other authentication and needs none — it is not
     * routed by Traefik and only exists on the internal compose network — but
     * an endpoint that can send WhatsApp messages as the instructor should not
     * be reachable by anything that merely lands on the network, so it checks
     * this header on every request. Enforced together with the URL below.
     */
    WA_SERVICE_TOKEN: optionalSecret,

    /**
     * The shared secret the Android handset sends with «التحويلات الواردة» —
     * `POST /api/ingest/transfers`.
     *
     * Same shape and same reasoning as `WA_SERVICE_TOKEN` above: the caller is
     * a device, not a browser, so a session cookie is the wrong question to
     * ask and a header token is the right one. Unlike that one this endpoint
     * IS reachable from the internet — the handset is on wifi, not on the
     * compose network — which makes the token the only thing standing between
     * a stranger and a request that can open a paid course.
     *
     * Unset disables ingest entirely (the route rejects every call), which is
     * the correct default: a deployment that has not been given a token has
     * not been configured for this feature.
     */
    INSTAPAY_INGEST_TOKEN: optionalSecret,

    /**
     * «شركة الشحن» — the account Torod issued for its `addorders` API, and the
     * secret its status webhook must carry back.
     *
     * The courier push runs only when LOGIN and PASSWORD are both present AND
     * the stack holds the `books.courier` entitlement; anything less leaves
     * «اتشحن» doing exactly what it did before. Deliberately NOT a paired
     * `.refine` like `WA_SERVICE_URL`: a half-filled courier account must
     * never be able to stop the API from booting — see `optionalSecret` for
     * the hour that cost once.
     *
     * The webhook token is separate because the courier sends it, not us: it
     * is the path segment their dashboard posts to, and unset means the
     * webhook route refuses everything.
     */
    TOROD_LOGIN: optionalSecret,
    TOROD_PASSWORD: optionalSecret,
    TOROD_WEBHOOK_TOKEN: optionalSecret,

    /**
     * Cloudflare Turnstile's SECRET — the server half of the «مش روبوت» check on
     * `/sign-up/email` (`auth/human-check.ts`). The site key is the web's
     * (`TURNSTILE_SITE_KEY`), and the two go in together or not at all:
     * a secret with no site key means the server demands a token no browser
     * was asked for, and every registration fails. `check-tenant-env.mjs`
     * refuses that half.
     *
     * Unset means no check, which is where every stack starts.
     */
    /**
     * صوت «من سيربح المليون» — Azure Speech، الصوت المصري «شاكر»
     * (`ar-EG-ShakirNeural`). الاتنين اختياريين: من غيرهم اللعبة بتقرا
     * بصوت المتصفح. `optionalSecret` للسبب اللي فوق: `${VAR:-}` في
     * docker-compose بيبعت سترينج فاضية.
     */
    AZURE_SPEECH_KEY: optionalSecret,
    /** `westeurope`، `uaenorth`… — الريجن اللي الـSpeech resource اتعمل فيه. */
    AZURE_SPEECH_REGION: optionalSecret,
    TURNSTILE_SECRET_KEY: optionalSecret,

    /** Where uploaded, re-encoded bytes live on disk (Task 13). */
    MEDIA_ROOT: z.string().min(1).default('./.media'),

    /** Mirrors `MAX_UPLOAD_BYTES` in `@ayman/contracts/admin/media` — kept as
     *  its own env var so an operator can lower it without a code change. */
    MEDIA_MAX_BYTES: z.coerce.number().int().positive().default(8 * 1024 * 1024),

    /* ── «النسخة اللي عندنا» — the video mirror ─────────────────────────
     *
     * Object storage for the HLS copies, and the public origin they are
     * served from. R2 in production; anything S3-compatible works.
     *
     * ALL OPTIONAL, and the platform is whole with none of them. Unset — the
     * case locally, in CI, and on any deployment that has not been given a
     * bucket — the worker never runs, `mirrorStatus` stays `pending` on every
     * row, and the player falls back to YouTube exactly as it does today.
     * That is the entire degradation path, and it is why nothing below is
     * required: a deployment must not fail to boot over a mirror.
     *
     * Every one of them is `optional*` and not a bare `.optional()` for the
     * reason the WhatsApp block above documents — compose substitutes an
     * unset `${VAR:-}` as the EMPTY STRING, and an empty string that fails
     * `.url()` takes the whole API down at boot over a feature nobody
     * switched on.
     */
    VIDEO_MIRROR_ENDPOINT: optionalHttpUrl,
    VIDEO_MIRROR_BUCKET: optionalSecret,
    VIDEO_MIRROR_ACCESS_KEY_ID: optionalSecret,
    VIDEO_MIRROR_SECRET_ACCESS_KEY: optionalSecret,

    /**
     * Where students fetch the playlist — `https://video.aymanaboelela.com`,
     * the bucket's public custom domain.
     *
     * A SEPARATE variable from the endpoint, never derived from it. The S3
     * endpoint is credentialed and internal; this one is public, cached at
     * the edge, and is the string that ends up in the CSP and in every
     * student's network log. Deriving one from the other would mean a
     * misconfiguration on the private side silently changing what the public
     * side hands out.
     */
    VIDEO_MIRROR_PUBLIC_URL: optionalHttpUrl,

    /**
     * How many videos the worker mirrors at once. One, and the default is not
     * a placeholder: the expensive step is pulling a gigabyte from YouTube,
     * two of those saturate the VPS's uplink, and a saturated uplink is the
     * API not answering. Raise it only on a box with bandwidth to spare.
     */
    VIDEO_MIRROR_CONCURRENCY: z.coerce.number().int().positive().max(4).default(1),

    /**
     * محتوى ملف كوكيز يوتيوب (صيغة Netscape)، أو مش موجود خالص.
     *
     * من ٢٣ سبتمبر ٢٠٢٦ يوتيوب بيرد «Sign in to confirm you're not a bot» على
     * **كل** عملاء `YT_CLIENTS` الخمسة من IP السيرفر ده — يعني سلسلة تبديل
     * العميل مابقاش تحتها حاجة تقع عليها، والبوكِت فضل فاضي و١٤ صف في
     * `lesson_videos` كلهم `failed`. ده اللي `yt-dlp` نفسه بيسمّيه في رسالة
     * الخطأ، وهو الرافعة الوحيدة اللي في إيدينا: الرفض بتاع **العنوان** اللي
     * بنكلّم منه، وإحنا مش قادرين نغيّره.
     *
     * ⚠️ **مش** واحد من الخمسة بتوع «كلهم أو ولا واحد». الخمسة دول كده لأن
     * نصّهم = بوكِت محدش يقدر يقراه؛ ده تحسين صافي لما يبقى موجود ومابيكلّفش
     * حاجة لما يغيب — من غيره المرآة بتشتغل بالظبط زي ما كانت، وعلى جهاز
     * يوتيوب مش زعلان منه (لابتوب، CI، خط منزلي) لسه بتنجح.
     *
     * ⚠️ الكوكيز بتنتهي، وحساب بيتقرا من داتاسنتر ممكن يتعلّم عليه. استخدم
     * حساب مخصّص للغرض ده، مش حساب القناة.
     */
    VIDEO_MIRROR_COOKIES: optionalSecret,

    /**
     * هل ناخد نسخة من اليوتيوب تلقائيًا؟
     *
     * النسخ ده معمول عشان تابلت الوزارة بيحجب يوتيوب، فالمحاضرة بتتسحب وتتحط
     * عندنا. المشكلة إنه **وقف يشتغل**: يوتيوب بقى بيرد
     * «Sign in to confirm you're not a bot» على طلبات السيرفرات، فالمهمة
     * بتحاول كل دقيقة وبتفشل وبتسيب قطع ناقصة في الباكت — ٧٬٤٩٢ ملف يتيم
     * اتمسحوا يوم ٢٠٢٦-٠٩-٢٠، و١٣ محاولة كلها `failed` وصفر `ready`.
     *
     * ⚠️ ده **مش** بيقفل رفع الفيديو المباشر. الاتنين بيشاركوا نفس التخزين
     * (`VIDEO_MIRROR_*`)، فتفضية المتغيرات كانت هتقفل الاتنين — والرفع المباشر
     * شغّال وهو الطريق اللي صاحب المنصة بيستخدمه. المفتاح ده بيقفل السحب من
     * يوتيوب بس.
     *
     * ## الافتراضي بقى `false` — ٢٣ سبتمبر ٢٠٢٦
     *
     * كان `true` عشان «السلوك ما يتغيّرش على أي ستاك من غير قرار». القرار
     * اتاخد: صاحب المنصة طلب الرفع المباشر وقال إنه مش عايز السحب من يوتيوب.
     *
     * والواقع بيقول نفس الحاجة. جرّبنا الخمسة كلهم من السيرفر في نفس اليوم —
     * `visionos`، `android_vr`، `tv_simply`، `mweb`، `default` — وكلهم ردوا
     * «Sign in to confirm you're not a bot». يعني الافتراضي `true` مكانش
     * بيشغّل ميزة، كان بيشغّل **مهمة بتفشل كل دقيقة** وبتسيب قطع ناقصة في
     * الباكت. الافتراضي لازم يبقى السلوك اللي بيشتغل، مش اللي المفروض يشتغل.
     *
     * ودي حالة الستاكات التلاتة سوا — هما على **نفس السيرفر** ونفس الـIP
     * المرفوض، فمفيش ستاك كان السحب شغّال عنده وهيتكسر بالتغيير ده.
     *
     * `VIDEO_MIRROR_FROM_YOUTUBE=true` لسه بيرجّعه لأي حد عايزه، و
     * `VIDEO_MIRROR_COOKIES` هو اللي بيخلّيه ينجح ساعتها.
     */
    VIDEO_MIRROR_FROM_YOUTUBE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),

    /* ── المساعد's open chat — `POST /api/assistant/ask` ────────────────
     *
     * ⚠️ ALL THREE ARE OPTIONAL, and the product has to be whole with none of
     * them. Unset — which is the case locally, in CI, and on a fresh
     * deployment — the route still answers, out of the same written paragraphs
     * the guided tree shows; see `AssistantAiService`. A boot that refused to
     * start over a missing support-chat key would take the whole platform down
     * for a widget.
     *
     * `optionalSecret` rather than a bare `.optional()` for the reason the
     * OAuth pair below records: `docker-compose.yml` substitutes an unfilled
     * variable as the EMPTY STRING, and "present but invalid" is the one
     * reading that must not crash the API.
     *
     * Deliberately NOT `.refine()`d into "exactly one of these": two keys is a
     * legitimate state (a migration in progress), and the service resolves it
     * by preferring the free one rather than by refusing to boot.
     */

    /**
     * The free one. A key from AI Studio — no card, no subscription. Behind
     * `ANTHROPIC_API_KEY` when both are set (see `selectAnswerProvider`).
     */
    GEMINI_API_KEY: optionalSecret,

    /**
     * Which Gemini models answer, in order, comma-separated.
     *
     * ⚠️ A LIST, not one name, and the reason is a measurement: the free daily
     * quota is per project **per model** — Google's own quota id is
     * `GenerateRequestsPerDayPerProjectPerModel`. So a model that has run out
     * for the day says nothing about the next one, and walking down a short
     * list turns one key into several daily allowances at no extra setup cost.
     * See `GeminiProvider`, which only ever moves on from a response that
     * failed before a single byte reached the student.
     *
     * Its own variable because free-tier availability is Google's decision and
     * changes without warning: a model that is free today and gated tomorrow
     * must be swappable by editing `.env` and restarting, not by editing this
     * repo and waiting for a build. `assistant-chat.md` lists the current
     * alternatives.
     *
     * The default puts the best Arabic first and the cheapest last, which is
     * also roughly smallest-quota first — so an ordinary day is answered by the
     * best model available and a heavy one degrades in quality rather than
     * stopping.
     */
    GEMINI_MODEL: optionalWithDefault(
      'gemini-2.5-flash,gemini-2.5-flash-lite,gemini-3.5-flash-lite',
    ),

    /**
     * The VOLUME one. 14,400 requests a day on the free tier, no card.
     *
     * Set it ALONGSIDE `GEMINI_API_KEY` rather than instead of it: the two are
     * chained, so Gemini spends its twenty better-worded answers first and this
     * carries the rest of the day. See `ChainProvider`.
     */
    GROQ_API_KEY: optionalSecret,

    /**
     * Which Groq models answer, in order, comma-separated — same shape and
     * same reason as `GEMINI_MODEL`.
     *
     * ⚠️ These two were CHOSEN BY TESTING THE PROMPT, not from a leaderboard,
     * and two obvious-looking candidates were rejected for concrete reasons:
     *
     *   `qwen/qwen3.6-27b`  — writes its chain of thought into `content`. The
     *                          student would have received «1. Identify Core
     *                          Concept… 4. Check Constraints» above the answer.
     *   `allam-2-7b`        — an Arabic-native model, and returned an empty
     *                          completion on this prompt.
     *
     * `gpt-oss` keeps reasoning in a SEPARATE `delta.reasoning` field that the
     * provider never reads, so nothing leaks — verified against the live
     * streaming endpoint, not assumed.
     */
    GROQ_MODEL: optionalWithDefault('openai/gpt-oss-120b,openai/gpt-oss-20b'),

    /**
     * The paid upgrade, and — when it is set — the FIRST model asked, with the
     * free ones behind it as fallbacks. See `selectAnswerProvider`.
     *
     * It goes first because the free models measurably failed the two rules
     * this assistant exists to keep: Gemini Flash addressed students in the
     * masculine and invented how courses are sold, on the website and on
     * WhatsApp, in the same week (2026-11).
     */
    ANTHROPIC_API_KEY: optionalSecret,

    /** Which Claude model answers when `ANTHROPIC_API_KEY` is set. */
    ANTHROPIC_MODEL: optionalWithDefault('claude-opus-5-5'),

    /**
     * «عدد السوشيال ميديا» — a YouTube Data API v3 key (Google Cloud console,
     * "API key", restricted to the YouTube Data API). With it, and with the
     * `socialCounts` feature open, `SocialCountsSyncService` refreshes the
     * YouTube subscriber figure once a day from the channel in
     * `contact.youtube`. Without it the figure is typed in like the others.
     *
     * `optionalSecret`, never a bare `.optional()`: an unfilled compose
     * variable arrives as `""`, and `""` must mean "off", not a boot crash.
     */
    YOUTUBE_API_KEY: optionalSecret,

    /**
     * «عدد السوشيال ميديا» — a never-expiring Facebook PAGE access token (a
     * Page token issued from a long-lived user token carries no expiry). With
     * it, and with the `socialCounts` feature open, `SocialCountsSyncService`
     * refreshes the Facebook Page's follower figure, and the linked Instagram
     * business account's, once a day from the Graph API. A user token will
     * not do: its `me` is a person, who has no `followers_count`.
     *
     * Revoked or lapsed (password change, data-access expiry) it fails with
     * Graph code 190; the job then logs that the token needs re-authorizing
     * and the figures fall back to typed after `AUTO_SYNC_FRESH_MS`.
     */
    META_PAGE_TOKEN: optionalSecret,

    /**
     * Web Push — the leg of the notification system that reaches a browser
     * with no tab open. ALL THREE OPTIONAL, same discipline as the assistant
     * chat keys above: the platform is whole without them, `PushService`
     * answers `publicKey()` with `null`, the admin toggle stays quiet instead
     * of subscribing a browser nothing could ever send to, and every write
     * (`notifyUser`) is a silent no-op rather than a boot-time crash.
     *
     * `optionalSecret` for the two keys, for the usual reason: compose
     * substitutes an unset variable as the EMPTY STRING, and "present but
     * invalid" is the one reading of that which must not take the API down.
     */
    VAPID_PUBLIC_KEY: optionalSecret,
    VAPID_PRIVATE_KEY: optionalSecret,
    /**
     * The contact the browser vendor's push service may reach if this
     * deployment is misbehaving — required by the Web Push protocol itself
     * (RFC 8292), as a `mailto:` address or an `https://` URL. Not a plain
     * string: `web-push`'s own `setVapidDetails` throws on one, and a typo
     * here (as opposed to a typo in `VAPID_PUBLIC_KEY`, opaque either way)
     * should be caught before the first push send rather than by watching
     * every send fail with the same generic error.
     */
    VAPID_SUBJECT: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string()
        .refine((value) => value.startsWith('mailto:') || value.startsWith('https://'), {
          message: 'must be a mailto: address or an https:// URL (RFC 8292)',
        })
        .optional(),
    ),
    /**
     * مستند الصلاحيات الموقّع — إيه الفيتشرز اللي الستاك ده مسموح له
     * يشغّلها. compact JWS، بيتوقّع EdDSA من شاشة التحكّم عند صاحب
     * السوفتوير، وبيتقرا هنا بمفتاح عام مكمپايل في الصورة.
     *
     * ⚠️ **`optionalSecret` وبس — ومحدش بيتحقّق منه هنا، عن قصد.**
     *
     * `loadEnv` بترمي على أول مشكلة، و`main.ts` بينده عليها قبل
     * `NestFactory.create`. يعني لو التوقيع اتفحص من هنا، مستند منتهي
     * الصلاحية = حاوية API ماقامتش = Traefik بيرد 404 على الدومين كله.
     * ده حرفيًا نفس شكل حادثة `GROQ_MODEL` المكتوبة فوق، بس بسبب تاريخ
     * انتهاء بدل سترنج فاضية.
     *
     * فاللي بيحصل هنا هو «دي سترنج، ولو فاضية يبقى مش موجودة» وخلاص.
     * التحقّق الحقيقي في `apps/api/src/common/entitlements.ts`، وهو عمره
     * ما بيرمي: أي فشل بيرجّع الستاك للافتراضي المعلن و`logger.error`.
     *
     * وموجود في السكيما دي أصلًا عشان القاعدة في CLAUDE.md §٥: متغيّر
     * بيعرف نفسه هنا لازم يبقى في `deploy/tenant.env.example` وفي
     * `scripts/check-tenant-env.mjs` كمان، وده اللي بيخلّي التلاتة يتحركوا
     * مع بعض. ⚠️ `TENANT_KEY` نفسه مش هنا — بيتقرا خام في
     * `common/tenant.ts` — فمتقلّدش ده.
     */
    TENANT_ENTITLEMENTS: optionalSecret,
  })
  .refine((data) => !(data.GOOGLE_CLIENT_ID && !data.GOOGLE_CLIENT_SECRET), {
    message: 'GOOGLE_CLIENT_SECRET is required when GOOGLE_CLIENT_ID is set',
    path: ['GOOGLE_CLIENT_SECRET'],
  })
  .refine((data) => !(data.GOOGLE_CLIENT_SECRET && !data.GOOGLE_CLIENT_ID), {
    message: 'GOOGLE_CLIENT_ID is required when GOOGLE_CLIENT_SECRET is set',
    path: ['GOOGLE_CLIENT_ID'],
  })
  .refine(
    (data) => {
      const present = [
        data.APPLE_CLIENT_ID,
        data.APPLE_TEAM_ID,
        data.APPLE_KEY_ID,
        data.APPLE_PRIVATE_KEY,
      ].filter((value) => value !== undefined).length;
      return present === 0 || present === 4;
    },
    {
      message:
        'APPLE_CLIENT_ID, APPLE_TEAM_ID, APPLE_KEY_ID, and APPLE_PRIVATE_KEY must all be set together, or all omitted',
      path: ['APPLE_CLIENT_ID'],
    },
  )
  /**
   * A10 / Global Constraint 16, enforced at boot rather than only in a code
   * comment: media MUST be a different origin than the app. A same-origin
   * HTML upload is same-origin XSS regardless of CSP, so a silent same-origin
   * misconfiguration is exactly the failure this exists to catch before the
   * server ever accepts a request.
   *
   * This process cannot see `apps/web`'s `NEXT_PUBLIC_MEDIA_ORIGIN` directly —
   * they are two independently deployed Node processes (this API and the
   * Next.js app), so a literal cross-process equality check would either be
   * fragile (reading the other app's .env file by relative path) or simply
   * wrong once they deploy to different hosts. What IS both checkable from
   * inside this one process and load-bearing is that `MEDIA_BASE_URL` never
   * collapses onto `APP_URL`'s origin — the operator is still responsible for
   * pointing `NEXT_PUBLIC_MEDIA_ORIGIN` (web) at this same `MEDIA_BASE_URL`
   * origin, which `.env.example` documents on both sides.
   */
  /**
   * The sender sidecar is configured as a pair or not at all. A URL without
   * its token is a service that answers 401 to every send — i.e. a campaign
   * that starts, fails on the first recipient, and looks like a bug in the
   * campaign rather than a missing variable.
   */
  .refine((data) => (data.WA_SERVICE_URL === undefined) === (data.WA_SERVICE_TOKEN === undefined), {
    message: 'WA_SERVICE_URL and WA_SERVICE_TOKEN must both be set, or both omitted',
    path: ['WA_SERVICE_URL'],
  })
  /**
   * Same all-or-nothing shape as the Apple credential set above: a public key
   * with no private key (or no subject) is a deployment that would `setVapidDetails`
   * with `undefined` and fail every send with the same opaque error, rather
   * than at boot where the message names exactly what is missing.
   */
  .refine(
    (data) => {
      const present = [data.VAPID_PUBLIC_KEY, data.VAPID_PRIVATE_KEY, data.VAPID_SUBJECT].filter(
        (value) => value !== undefined,
      ).length;
      return present === 0 || present === 3;
    },
    {
      message: 'VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and VAPID_SUBJECT must all be set together, or all omitted',
      path: ['VAPID_PUBLIC_KEY'],
    },
  )
  .refine((data) => new URL(data.MEDIA_BASE_URL).origin !== new URL(data.APP_URL).origin, {
    message:
      'MEDIA_BASE_URL must be a DIFFERENT origin than APP_URL (spec §7 P6) — ' +
      'a same-origin upload is same-origin XSS regardless of CSP',
    path: ['MEDIA_BASE_URL'],
  });

export type Env = z.infer<typeof schema>;

/**
 * Validates and coerces `process.env` (or any env-shaped record) into a typed
 * `Env`. Every invalid/missing key is reported in a single thrown error —
 * fixing one at a time via repeated crash-restart cycles is not the point.
 */
export function loadEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }

  return result.data;
}
