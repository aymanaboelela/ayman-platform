import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { PREPAINT_SCRIPT } from './lib/security/prepaint-script';
import {
  PREPAINT_SCRIPT_HASH,
  applyBaseSecurityHeaders,
  buildAuthenticatedCsp,
  buildPublicCsp,
  courseSlugFromPath,
  enrollmentOpensCourse,
  decideRedirect,
  isAdminRoute,
  isDevOnlyRoute,
  isProtectedRoute,
  resolveMarkdownRewrite,
  type AuthState,
  isGuardianRoute,
  isEdgeCacheable,
  EDGE_CACHE_HEADER,
  SESSION_COOKIE_MAX_AGE,
  DEVICE_COOKIE,
  DEVICE_COOKIE_MAX_AGE,
  proxy,
} from './proxy';
import { NextRequest } from 'next/server';
import { HTML_PREVIEW_CSP, HTML_PREVIEW_PATH } from './lib/html-preview';
import { LIMIT_PER_MINUTE } from './lib/flood-guard';

const directive = (policy: string, name: string): string =>
  policy
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name} `) || part === name) ?? '';

/**
 * Every `(app)` page that opens with an unconditional `apiGetAuthed` must be
 * behind `PROTECTED_PREFIXES`.
 *
 * Written after `/notifications` was found missing from that array while its
 * page fetched authed on the first line. The consequence is not a 404 or a
 * redirect loop, which is why it survived: the anonymous visitor REACHES the
 * page, the fetch 401s, and they get an error screen where the sign-in form
 * should have been. The prose above the array had described exactly this
 * failure for five other routes; the array had simply fallen behind the app.
 *
 * A per-route assertion would have caught that one route. This walks the
 * directory instead, so the NEXT authed page is covered on the day it is
 * written rather than the day someone reports the error screen.
 *
 * Two deliberate exemptions, both structural rather than convenient:
 *
 *   · A path with a `[dynamic]` segment cannot be expressed here at all —
 *     `isProtectedRoute` matches with a literal `startsWith`, and `/library`
 *     protects `/library/[slug]` by prefix anyway. The player
 *     (`/courses/:slug/lessons/:lessonId`) is the one case where the prefix
 *     would over-match a public route, and `proxy.ts` documents its separate
 *     regex at length directly below the array.
 *   · The test reads the SOURCE rather than importing the pages: importing a
 *     Server Component pulls its whole data layer into the test process, and
 *     the question here is only "which files name this function".
 */
function authedAppRoutes(): string[] {
  const root = join(__dirname, 'app', '(app)');
  const found: string[] = [];

  const walk = (dir: string, route: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const next = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(next, `${route}/${entry.name}`);
      } else if (entry.name === 'page.tsx' && readFileSync(next, 'utf8').includes('apiGetAuthed')) {
        found.push(route === '' ? '/' : route);
      }
    }
  };

  walk(root, '');
  // Dynamic segments are covered by their static parent's prefix; see above.
  return found.filter((r) => !r.includes('['));
}

describe('every authed (app) page is behind the redirect', () => {
  /*
   * ⚠️ `/guardian` بوابته تانية، مش استثناء.
   *
   * `PROTECTED_PREFIXES` بتفحص جلسة **الطالب**، وولي الأمر مالوش واحدة —
   * فحطّه في القايمة كان هيرميه على صفحة الدخول للأبد وهو داخل صح.
   *
   * وهو **مش** مكشوف: `isGuardianRoute` بيتفحص في `proxy()` قبل منطق
   * الطالب كله، والزيارة من غير كوكي البوابة بتتحوّل على `/login` — نفس
   * النتيجة اللي الحارس ده موجود عشانها بالظبط، من باب تاني.
   */
  it('has a PROTECTED_PREFIXES entry for each one', () => {
    const unprotected = authedAppRoutes().filter(
      (route) => !isProtectedRoute(route) && !isGuardianRoute(route),
    );
    expect(
      unprotected,
      `these (app) pages call apiGetAuthed but are not protected — an anonymous visitor reaches the page, the fetch 401s, and they get an error screen instead of the sign-in form: ${unprotected.join(', ')}`,
    ).toEqual([]);
  });

  it('finds the pages at all, so the walk cannot pass by finding nothing', () => {
    // Without this, a rename of `app/(app)` turns the assertion above into a
    // test that always passes over an empty list.
    //
    // Anchored on routes rather than a count: the count moves whenever a page
    // is added or a segment becomes dynamic, and a threshold that has to be
    // re-tuned is one someone eventually raises to make a build go green.
    // `/dashboard` and `/notifications` both fetch authed and neither has a
    // dynamic segment, so both survive the filter by construction.
    const routes = authedAppRoutes();
    expect(routes).toContain('/dashboard');
    expect(routes).toContain('/notifications');
  });
});

describe('isProtectedRoute', () => {
  it('matches the three Plan 2 prefixes and their sub-paths', () => {
    expect(isProtectedRoute('/dashboard')).toBe(true);
    expect(isProtectedRoute('/dashboard/courses/1')).toBe(true);
    expect(isProtectedRoute('/onboarding')).toBe(true);
    expect(isProtectedRoute('/settings')).toBe(true);
    expect(isProtectedRoute('/settings/devices')).toBe(true);
  });

  it('does not match public routes, including near-miss prefixes', () => {
    expect(isProtectedRoute('/')).toBe(false);
    expect(isProtectedRoute('/login')).toBe(false);
    expect(isProtectedRoute('/register')).toBe(false);
    expect(isProtectedRoute('/courses')).toBe(false);
    expect(isProtectedRoute('/courses/python-basics')).toBe(false);
    // A route that merely starts with the same letters is not protected.
    expect(isProtectedRoute('/dashboardish')).toBe(false);
    expect(isProtectedRoute('/settingsy')).toBe(false);
  });

  it('matches Plan 5’s quiz runner, /quizzes/:lessonId and its sub-paths', () => {
    expect(isProtectedRoute('/quizzes')).toBe(true);
    expect(isProtectedRoute('/quizzes/abc-123')).toBe(true);
    expect(isProtectedRoute('/quizzes/abc-123/attempt/xyz')).toBe(true);
    expect(isProtectedRoute('/quizzesish')).toBe(false);
  });

  it('matches Plan 4’s course player, /courses/:slug/lessons/:lessonId, despite the dynamic slug', () => {
    expect(isProtectedRoute('/courses/python-basics/lessons')).toBe(true);
    expect(isProtectedRoute('/courses/python-basics/lessons/abc-123')).toBe(true);
    expect(isProtectedRoute('/courses/some-other-slug/lessons/xyz')).toBe(true);
    // A course whose slug happens to CONTAIN "lessons" must not false-match.
    expect(isProtectedRoute('/courses/lessons-101')).toBe(false);
  });
});

describe('courseSlugFromPath — which URLs the enrolled-student redirect may fire on', () => {
  it('matches the public course page and returns its slug', () => {
    expect(courseSlugFromPath('/courses/python-basics')).toBe('python-basics');
  });

  it('returns the segment still percent-encoded, because the redirect rebuilds a URL from it', () => {
    // Re-encoding this would produce `/library/%25d8%25a7…` — a 404 that looks
    // like the course was deleted.
    expect(courseSlugFromPath('/courses/%d8%b9%d9%84%d9%88%d9%85')).toBe(
      '%d8%b9%d9%84%d9%88%d9%85',
    );
  });

  it('does not match the catalog index, the player, or anything deeper', () => {
    expect(courseSlugFromPath('/courses')).toBeNull();
    expect(courseSlugFromPath('/courses/')).toBeNull();
    expect(courseSlugFromPath('/courses/python-basics/lessons')).toBeNull();
    expect(courseSlugFromPath('/courses/python-basics/lessons/abc-123')).toBeNull();
  });

  it('does not match another route that merely begins the same way', () => {
    expect(courseSlugFromPath('/coursesish/x')).toBeNull();
    expect(courseSlugFromPath('/library/python-basics')).toBeNull();
    expect(courseSlugFromPath('/')).toBeNull();
  });

  it('never fires on a route the redirect matrix already owns', () => {
    // The two rules share one branch in `proxy()`; this is what makes the
    // «they can never both fire» comment there true.
    const slugged = ['/courses/python-basics', '/courses/x'];
    for (const path of slugged) {
      expect(courseSlugFromPath(path)).not.toBeNull();
      expect(isProtectedRoute(path)).toBe(false);
    }
  });
});

describe('enrollmentOpensCourse — who gets sent to /library instead of the sales page', () => {
  const row = (over: Record<string, unknown> = {}) => ({
    courseSlug: 'python-basics',
    accessActive: true,
    ...over,
  });

  it('redirects a student whose subscription is live', () => {
    expect(enrollmentOpensCourse(row(), 'python-basics')).toBe(true);
  });

  it('LEAVES a student whose subscription lapsed on the public course page', () => {
    // The whole point. Their enrollment row stays `active` forever — nothing
    // writes `EnrollmentStatus.expired` — and /courses/:slug is the only page
    // that can sell them a renewal. Redirecting them here closed a loop they
    // could not pay their way out of.
    expect(enrollmentOpensCourse(row({ accessActive: false }), 'python-basics')).toBe(false);
  });

  it('treats a missing accessActive as no access, never as permission to redirect', () => {
    const { accessActive: _dropped, ...withoutFlag } = row();
    expect(enrollmentOpensCourse(withoutFlag, 'python-basics')).toBe(false);
  });

  it('still matches an Arabic slug across the encoded path and the decoded API value', () => {
    expect(enrollmentOpensCourse(row({ courseSlug: 'علوم' }), '%d8%b9%d9%84%d9%88%d9%85')).toBe(
      true,
    );
  });

  it('ignores another course’s enrollment, live or not', () => {
    expect(enrollmentOpensCourse(row({ courseSlug: 'other' }), 'python-basics')).toBe(false);
  });

  it('ignores junk rows rather than throwing', () => {
    expect(enrollmentOpensCourse(null, 'python-basics')).toBe(false);
    expect(enrollmentOpensCourse('nope', 'python-basics')).toBe(false);
    expect(enrollmentOpensCourse(row({ courseSlug: 42 }), 'python-basics')).toBe(false);
  });
});

describe('decideRedirect — a designer or a video editor', () => {
  it('sends them from the student dashboard straight to their own page', () => {
    const editor = { authenticated: true, onboardingCompleted: true, staffShell: '/montage' as const };
    expect(decideRedirect('/dashboard', editor)).toBe('staff-shell');
    expect(decideRedirect('/montage', editor)).toBeNull();
    expect(decideRedirect('/dashboard', { authenticated: true, onboardingCompleted: true, staffShell: null })).toBeNull();
  });
});

describe('decideRedirect — the redirect matrix, every cell', () => {
  const anonymous: AuthState = { authenticated: false, onboardingCompleted: false };
  const incomplete: AuthState = { authenticated: true, onboardingCompleted: false };
  const complete: AuthState = { authenticated: true, onboardingCompleted: true };

  it('anonymous → /dashboard, /onboarding, /settings/* ⇒ login', () => {
    expect(decideRedirect('/dashboard', anonymous)).toBe('login');
    expect(decideRedirect('/onboarding', anonymous)).toBe('login');
    expect(decideRedirect('/settings', anonymous)).toBe('login');
    expect(decideRedirect('/settings/devices', anonymous)).toBe('login');
  });

  it('anonymous → the course player ⇒ login (Plan 4)', () => {
    expect(decideRedirect('/courses/python-basics/lessons/abc-123', anonymous)).toBe('login');
  });

  it('authenticated but onboarding incomplete → any protected route except /onboarding ⇒ onboarding', () => {
    expect(decideRedirect('/dashboard', incomplete)).toBe('onboarding');
    expect(decideRedirect('/settings', incomplete)).toBe('onboarding');
    expect(decideRedirect('/settings/devices', incomplete)).toBe('onboarding');
  });

  it('authenticated but onboarding incomplete → /onboarding itself ⇒ no redirect (lets them finish)', () => {
    expect(decideRedirect('/onboarding', incomplete)).toBeNull();
  });

  it('authenticated and onboarded → /onboarding ⇒ dashboard (never stranded in a finished flow)', () => {
    expect(decideRedirect('/onboarding', complete)).toBe('dashboard');
  });

  it('authenticated and onboarded → any other protected route ⇒ no redirect', () => {
    expect(decideRedirect('/dashboard', complete)).toBeNull();
    expect(decideRedirect('/settings', complete)).toBeNull();
    expect(decideRedirect('/settings/devices', complete)).toBeNull();
  });

  it('public routes stay public for everyone, unconditionally — anonymous', () => {
    expect(decideRedirect('/', anonymous)).toBeNull();
    expect(decideRedirect('/login', anonymous)).toBeNull();
    expect(decideRedirect('/courses', anonymous)).toBeNull();
  });

  it('public routes stay public for everyone, unconditionally — onboarding incomplete', () => {
    expect(decideRedirect('/', incomplete)).toBeNull();
    expect(decideRedirect('/courses', incomplete)).toBeNull();
  });

  it('public routes stay public for everyone, unconditionally — fully onboarded', () => {
    expect(decideRedirect('/', complete)).toBeNull();
    expect(decideRedirect('/courses', complete)).toBeNull();
  });

  /**
   * The catalog is public BY DESIGN and must stay that way for all three auth
   * states — gating it would take every course page out of search results, and
   * `sitemap.ts` would then be advertising URLs that redirect. What is gated is
   * the CONTENT: `/courses/:slug/lessons/:lessonId` (covered above) and the
   * video id, which the catalog API no longer publishes at all.
   */
  it('the public catalog is never gated — the CONTENT is', () => {
    for (const auth of [anonymous, incomplete, complete]) {
      expect(decideRedirect('/courses', auth)).toBeNull();
      expect(decideRedirect('/courses/python-basics', auth)).toBeNull();
    }
    // …while the player behind it is, for anyone without a session.
    expect(decideRedirect('/courses/python-basics/lessons/abc-123', anonymous)).toBe('login');
  });

  /**
   * `/login` and `/register` are the one place where being AUTHENTICATED is
   * what triggers a redirect. They are not in `PROTECTED_PREFIXES` — adding
   * them there would lock out the only people who need them — so this is its
   * own branch, and its own set of cells.
   */
  describe('the auth routes', () => {
    it('anonymous ⇒ no redirect: these are the pages they came for', () => {
      expect(decideRedirect('/login', anonymous)).toBeNull();
      expect(decideRedirect('/register', anonymous)).toBeNull();
    });

    it('authenticated and onboarded ⇒ next (never an empty form for someone already in)', () => {
      expect(decideRedirect('/login', complete)).toBe('next');
      expect(decideRedirect('/register', complete)).toBe('next');
    });

    it('authenticated but onboarding incomplete ⇒ onboarding, which outranks next', () => {
      expect(decideRedirect('/login', incomplete)).toBe('onboarding');
      expect(decideRedirect('/register', incomplete)).toBe('onboarding');
    });

    it('matches the two paths exactly — never a prefix', () => {
      // `/login-help` or a future `/register/verify` must not inherit this
      // behaviour by accident, the way a `startsWith` check would give it to
      // them.
      expect(decideRedirect('/login-help', complete)).toBeNull();
      expect(decideRedirect('/register/verify', complete)).toBeNull();
      expect(decideRedirect('/logout', complete)).toBeNull();
    });
  });
});

describe('applyBaseSecurityHeaders', () => {
  it('sets the unconditional headers in both dev and prod', () => {
    for (const dev of [true, false]) {
      const headers = new Headers();
      applyBaseSecurityHeaders(headers, dev);
      expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
      expect(headers.get('X-DNS-Prefetch-Control')).toBe('off');
      expect(headers.get('Reporting-Endpoints')).toBe('csp-endpoint="/api/security/csp-report"');

      // Asserted per-feature rather than as one exact string: the previous
      // exact-match assertion meant every ADDITION to the policy failed the
      // test, which is backwards — the thing worth locking down is that no
      // capability is silently RE-ENABLED.
      const permissions = headers.get('Permissions-Policy') ?? '';
      for (const feature of [
        'camera',
        'microphone',
        'geolocation',
        'payment',
        'usb',
        'serial',
        'bluetooth',
        'hid',
        'midi',
        'display-capture',
        'browsing-topics',
        'interest-cohort',
      ]) {
        expect(permissions).toContain(`${feature}=()`);
      }

      // Clickjacking. `frame-ancestors 'none'` says the same thing in the CSP,
      // but that policy is REPORT-ONLY until CSP_ENFORCE flips — so during the
      // soak this header is the only one actually preventing the frame.
      expect(headers.get('X-Frame-Options')).toBe('DENY');

      expect(headers.get('Cross-Origin-Opener-Policy')).toBe('same-origin-allow-popups');

      // ⚠️ `same-site`, never `same-origin`: media is on a different ORIGIN
      // (media.aymanaboelela.com) by architectural requirement, and
      // `same-origin` would block every cover image and attachment the app
      // renders. This assertion exists to make that regression loud.
      expect(headers.get('Cross-Origin-Resource-Policy')).toBe('same-site');
    }
  });

  /**
   * The inbox recorder's one dependency outside its own component. A denied
   * feature is not a prompt the admin can decline — `getUserMedia` rejects
   * before the browser asks — so «سجّل رسالة صوتية» was dead on every
   * deployed build while every local test that skipped the proxy passed.
   */
  it('grants the microphone to the admin panel, and to nothing else', () => {
    const admin = new Headers();
    applyBaseSecurityHeaders(admin, false, { microphone: true });
    expect(admin.get('Permissions-Policy')).toContain('microphone=(self)');

    const student = new Headers();
    applyBaseSecurityHeaders(student, false, { microphone: false });
    expect(student.get('Permissions-Policy')).toContain('microphone=()');
    // Fullscreen is delegated to BOTH player hosts. The default allowlist is
    // `self`, so a host missing here is a lecture that plays as a strip across
    // the top of a phone and will not rotate — and `www.youtube.com` is the
    // fallback embed, i.e. exactly the students whose network already broke
    // the normal player.
    expect(student.get('Permissions-Policy')).toContain(
      'fullscreen=(self "https://www.youtube-nocookie.com" "https://www.youtube.com")',
    );

    // The default is the DENIAL: every call site that says nothing about a
    // microphone must keep getting one that is off.
    const bare = new Headers();
    applyBaseSecurityHeaders(bare, false);
    expect(bare.get('Permissions-Policy')).toContain('microphone=()');
  });

  /**
   * The door scanner's one dependency outside its own component — the same
   * failure the microphone had: a denied feature is refused before the browser
   * asks, so the scanner would read «مسموحش بالكاميرا» on every deployed build
   * while working in any local check that skipped the proxy.
   */
  it('grants the camera to the admin panel, and to nothing else', () => {
    const admin = new Headers();
    applyBaseSecurityHeaders(admin, false, { microphone: true, camera: true });
    expect(admin.get('Permissions-Policy')).toContain('camera=(self)');
    expect(admin.get('Permissions-Policy')).toContain('microphone=(self)');

    const student = new Headers();
    applyBaseSecurityHeaders(student, false, { microphone: false, camera: false });
    expect(student.get('Permissions-Policy')).toContain('camera=()');

    // The default is the DENIAL, and granting the microphone alone must not
    // drag the camera along with it.
    const micOnly = new Headers();
    applyBaseSecurityHeaders(micOnly, false, { microphone: true });
    expect(micOnly.get('Permissions-Policy')).toContain('camera=()');

    const bare = new Headers();
    applyBaseSecurityHeaders(bare, false);
    expect(bare.get('Permissions-Policy')).toContain('camera=()');
  });

  it('routes: only /admin and its descendants get the grant', () => {
    expect(isAdminRoute('/admin')).toBe(true);
    expect(isAdminRoute('/admin/inbox/abc')).toBe(true);
    expect(isAdminRoute('/admin/centers/scan')).toBe(true);
    expect(isAdminRoute('/administration')).toBe(false);
    expect(isAdminRoute('/dashboard')).toBe(false);
  });

  it('omits HSTS in dev (meaningless, and a no-op, over plain http://localhost)', () => {
    const headers = new Headers();
    applyBaseSecurityHeaders(headers, true);
    expect(headers.get('Strict-Transport-Security')).toBeNull();
  });

  it('sets a 2-year preloadable HSTS header in production', () => {
    const headers = new Headers();
    applyBaseSecurityHeaders(headers, false);
    expect(headers.get('Strict-Transport-Security')).toBe(
      'max-age=63072000; includeSubDomains; preload',
    );
  });
});

describe('CSP builders', () => {
  const NONCE = 'r4nd0mNONCEvalue';
  /**
   * The same default `proxy.ts` falls back to when `NEXT_PUBLIC_MEDIA_ORIGIN`
   * is unset, which is the case under vitest. Asserting against the default
   * rather than setting the env var keeps this a pure unit test — what matters
   * is that the media origin reaches the policy at all, not which one it is.
   */
  const MEDIA_ORIGIN_FOR_TEST = 'http://localhost:3300';

  it('hashes the exact bytes of the script app/layout.tsx renders', () => {
    const expected = `'sha256-${createHash('sha256').update(PREPAINT_SCRIPT, 'utf8').digest('base64')}'`;
    expect(PREPAINT_SCRIPT_HASH).toBe(expected);
  });

  it('keeps the public policy compatible with prerendering (unsafe-inline, no nonce/hash)', () => {
    const policy = buildPublicCsp(false);
    const scriptSrc = directive(policy, 'script-src');
    expect(scriptSrc).toContain("'unsafe-inline'");
    expect(scriptSrc).not.toContain('nonce-');
    // A hash next to 'unsafe-inline' would make browsers ignore
    // 'unsafe-inline' entirely and block Next's own inline bootstrap.
    expect(scriptSrc).not.toContain('sha256-');
  });

  /**
   * This test used to assert the opposite — nonce + `'strict-dynamic'`, and
   * NO `'unsafe-inline'`. That policy was switched to enforcing in production
   * and blocked every Next chunk and Next's own inline bootstrap, taking the
   * whole admin down: under `'strict-dynamic'` host allowlisting is off, so
   * only nonce-matched scripts run, and with `cacheComponents: true` the HTML
   * shell is served from cache and cannot carry a per-request nonce.
   *
   * Report-only mode hid it entirely. See `buildAuthenticatedCsp` for the full
   * account and for what has to change before a nonce can come back.
   */
  it('serves ONE policy on both public and authenticated routes', () => {
    expect(buildAuthenticatedCsp(NONCE, false)).toBe(buildPublicCsp(false));
  });

  it('ignores the nonce argument entirely — a cached shell can never match one', () => {
    expect(buildAuthenticatedCsp(NONCE, false)).not.toContain(NONCE);
    expect(buildAuthenticatedCsp('a', false)).toBe(buildAuthenticatedCsp('b', false));
  });

  it('carries no nonce and no strict-dynamic, so `unsafe-inline` is not silently voided', () => {
    // Per CSP2+, ANY nonce or hash in script-src makes browsers ignore
    // `'unsafe-inline'`. Re-adding either without removing `'unsafe-inline'`
    // would therefore not "harden" the policy — it would break every page.
    const scriptSrc = directive(buildAuthenticatedCsp(NONCE, false), 'script-src');
    expect(scriptSrc).toContain("'unsafe-inline'");
    expect(scriptSrc).not.toContain('nonce-');
    expect(scriptSrc).not.toContain("'strict-dynamic'");
    expect(scriptSrc).not.toContain(PREPAINT_SCRIPT_HASH);
  });

  it('allows the media origin in img-src and media-src', () => {
    // Uploaded assets — course covers, avatars, the admin's logo — render as
    // `<img src={mediaUrl(key)}>`, which builds
    // `${NEXT_PUBLIC_MEDIA_ORIGIN}/media/<key>`. That is a DIFFERENT ORIGIN by
    // architectural requirement, so `'self'` does not cover it and an enforced
    // policy would blank every image on the site. The catalogue was empty the
    // first time enforcement was switched on, which is the only reason this
    // did not surface as a wall of broken images.
    for (const policy of [buildPublicCsp(false), buildAuthenticatedCsp(NONCE, false)]) {
      expect(directive(policy, 'img-src')).toContain(MEDIA_ORIGIN_FOR_TEST);
      expect(directive(policy, 'media-src')).toContain(MEDIA_ORIGIN_FOR_TEST);
    }
  });

  it('allows blob: in media-src, which is where hls.js actually attaches', () => {
    /*
     * «النسخة اللي عندنا» plays through Media Source Extensions on every
     * engine except Safari: hls.js fetches the segments itself and hands the
     * `<video>` element a `blob:` URL it created. Without this token the
     * element is refused its own source — and refused SILENTLY, with no
     * `error` event and no console line a student could report, which is the
     * identical dead grey box the mirror exists to eliminate.
     *
     * The origin half of the same feature lives in `connect-src`; asserted
     * separately below, because naming one and not the other is the way this
     * ships broken.
     */
    for (const policy of [buildPublicCsp(false), buildAuthenticatedCsp(NONCE, false)]) {
      expect(directive(policy, 'media-src')).toContain('blob:');
    }
  });

  /*
   * ⚠️ The half of «الرفع المباشر» that is a header, not a feature.
   *
   * A lecture is uploaded by the ADMIN'S BROWSER, straight to the bucket's
   * S3 endpoint — a different host from the public origin students read
   * segments from. Both are XHR, so both belong in `connect-src` and neither
   * is covered by `media-src`; naming only the public one is the natural
   * mistake, because to a reader they are both "the video bucket".
   *
   * This asserts the SHAPE of the policy rather than a value, because both
   * origins are empty in a test run: whatever is configured must reach
   * `connect-src`, and this is the test that fails if a future edit drops
   * either variable from the directive.
   */
  it('carries both video origins in connect-src, not just the public one', async () => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_VIDEO_ORIGIN', 'https://video.example.test');
    vi.stubEnv('NEXT_PUBLIC_VIDEO_UPLOAD_ORIGIN', 'https://acct.r2.cloudflarestorage.test');

    // `resetModules` is what makes the re-import re-read the env: the origins
    // are module-level constants, evaluated once at import time.
    const fresh = await import('./proxy');
    const policy = fresh.buildPublicCsp(false);

    expect(directive(policy, 'connect-src')).toContain('https://video.example.test');
    expect(directive(policy, 'connect-src')).toContain('https://acct.r2.cloudflarestorage.test');
    // The read origin is a media load as well as a fetch. The upload host is
    // one too since the montage screen's «شوف» plays a presigned original.
    expect(directive(policy, 'media-src')).toContain('https://video.example.test');
    expect(directive(policy, 'media-src')).toContain('https://acct.r2.cloudflarestorage.test');
    // And an IMAGE: the encoder's `poster.jpg` is the uploaded lecture's poster
    // on the student's page. Blocked, it failed as a broken image, the player
    // dropped it, and the lecture showed a grey box where its picture belongs.
    expect(directive(policy, 'img-src')).toContain('https://video.example.test');

    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('emits no empty source when the deployment has no video origin', () => {
    /*
     * `VIDEO_ORIGIN` is the empty string on every deployment without a
     * bucket — which is this test run, local development, and the platform as
     * it stood before the mirror existed. Interpolating it directly would
     * produce `media-src 'self' blob: http://localhost:3300 ` with a trailing
     * space, and a CSP parser reading a stray empty token is entitled to
     * discard the whole directive.
     *
     * So the sources are joined through a filter, and this asserts the EFFECT
     * of that rather than its presence: no directive anywhere in the policy
     * carries a doubled or trailing space.
     */
    for (const policy of [buildPublicCsp(false), buildAuthenticatedCsp(NONCE, false)]) {
      for (const part of policy.split(';')) {
        expect(part).not.toMatch(/ {2}/);
        expect(part.trimStart()).not.toMatch(/ $/);
      }
    }
  });

  it('names the external script hosts, since strict-dynamic no longer covers them', () => {
    const scriptSrc = directive(buildPublicCsp(false), 'script-src');
    // The YouTube IFrame API: `loadYouTubeIframeApi()` injects this tag, and
    // it used to ride on `'strict-dynamic'`. Without this host every lesson
    // video breaks the moment CSP is enforced.
    expect(scriptSrc).toContain('https://www.youtube.com');
    // Cloudflare injects its Web Analytics beacon at the edge.
    expect(scriptSrc).toContain('https://static.cloudflareinsights.com');
    // Microsoft Clarity's tag, injected by `@microsoft/clarity`.
    expect(scriptSrc).toContain('https://www.clarity.ms');
    // ⚠️ AND the host the tag then loads the RECORDER from. This assertion is
    // the one that was missing, and its absence is why the previous version of
    // this test passed against a policy that blocked Clarity in production:
    // `www.clarity.ms/tag/<id>` is only a loader, and it injects
    // `scripts.clarity.ms/<version>/clarity.js`. Stage one was allowed, stage
    // two was blocked, and nothing anywhere reported it — Clarity's dashboard
    // just showed no sessions.
    //
    // `toContain('https://www.clarity.ms')` above CANNOT catch this on its own:
    // it is a substring check, and it would still pass on a policy that named
    // only the tag host. Hence a separate assertion on the separate host.
    expect(scriptSrc).toContain('https://scripts.clarity.ms');
  });

  it('lets the player probe youtube.com as an image — without it every network reads as «YouTube blocked»', () => {
    for (const policy of [buildPublicCsp(false), buildAuthenticatedCsp(NONCE, false)]) {
      const imgSrc = directive(policy, 'img-src');
      expect(imgSrc).toContain('https://www.youtube.com');
      expect(imgSrc).toContain('https://i.ytimg.com');
    }
  });

  /**
   * The third Clarity host, and the third directive. `c.clarity.ms/c.gif` is a
   * tracking pixel fetched as an <img>, so neither `script-src` (the two tag
   * hosts) nor `connect-src` (the upload collector) covers it. Measured blocked
   * in production on 2026-08-15.
   */
  it('allows BOTH of Clarity’s tracking pixels in img-src', () => {
    for (const policy of [buildPublicCsp(false), buildAuthenticatedCsp(NONCE, false)]) {
      const imgSrc = directive(policy, 'img-src');
      expect(imgSrc).toContain('https://c.clarity.ms');
      // `c.bing.com` is ALSO in `connect-src`, where it does nothing: it is an
      // <img>, not a `fetch`. Asserting it here specifically — a test that only
      // checked connect-src passed while the browser blocked it.
      expect(imgSrc).toContain('https://c.bing.com');
    }
  });

  /**
   * The half that is easy to lose, and was: Clarity's tag comes from
   * `www.clarity.ms` but it UPLOADS to a regional collector (`*.clarity.ms`)
   * and to `c.bing.com`. Naming only the script host produces a tag that
   * loads, runs, records — and delivers nothing, while the dashboard says «no
   * data» and gives no hint that the cause is a header.
   *
   * Both halves are asserted separately so removing either one fails loudly.
   */
  it('lets Clarity upload what it records, not just load its tag', () => {
    const connectSrc = directive(buildPublicCsp(false), 'connect-src');
    expect(connectSrc).toContain('https://*.clarity.ms');
    expect(connectSrc).toContain('https://c.bing.com');
  });

  it('locks down the shared directives identically on both policies', () => {
    for (const policy of [buildPublicCsp(false), buildAuthenticatedCsp(NONCE, false)]) {
      expect(directive(policy, 'object-src')).toBe("object-src 'none'");
      expect(directive(policy, 'base-uri')).toBe("base-uri 'self'");
      expect(directive(policy, 'form-action')).toBe("form-action 'self'");
      expect(directive(policy, 'frame-ancestors')).toBe("frame-ancestors 'none'");
      // 'self' is the document viewer (Plan 8). It is framed from our own
      // origin because the media origin is @Public() and cannot carry
      // enrollment-gated content; each such response ships its own
      // `default-src 'none'; sandbox`, so this does not widen what a framed
      // document may DO.
      // The Google pair is the Drive/Docs `/preview` viewer for a link
      // material. Asserted VERBATIM on purpose: `frame-src` is enforced, so a
      // host missing here renders as a blank box with a console error and no
      // visible explanation — the failure that looks like a working feature.
      // `www.youtube.com` is the player's fallback embed, used when the
      // IFrame API script does not load. It is the entry most likely to be
      // "tidied away" as a duplicate of the nocookie host, and doing that
      // would silently restore the dead-player bug for the students who need
      // the fallback in the first place.
      expect(directive(policy, 'frame-src')).toBe(
        "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://drive.google.com https://docs.google.com https://challenges.cloudflare.com",
      );
      // `toContain`, not `toBe`: the media origin is appended from an env var
      // and is asserted on its own above. Pinning the whole string here would
      // make this test fail for the wrong reason whenever that origin changes.
      expect(directive(policy, 'img-src')).toContain("img-src 'self' blob: data: https://i.ytimg.com");
      expect(policy).toContain('report-uri /api/security/csp-report');
      expect(policy).toContain('report-to csp-endpoint');
      // NOT `upgrade-insecure-requests`. It is omitted while the policy ships
      // report-only, because the browser ignores it there and says so in every
      // visitor's console on every navigation. See `buildPublicCsp`.
      expect(policy).not.toContain('upgrade-insecure-requests');
    }
  });

  it('widens frame-src without ever letting anyone frame US', () => {
    // These two are easy to conflate. frame-src says what WE may embed;
    // frame-ancestors says who may embed us. Plan 8 relaxed the first only.
    for (const policy of [buildPublicCsp(false), buildAuthenticatedCsp(NONCE, false)]) {
      expect(directive(policy, 'frame-src')).toContain("'self'");
      expect(directive(policy, 'frame-ancestors')).toBe("frame-ancestors 'none'");
      // A PDF viewer must never be the reason object-src gets loosened.
      expect(directive(policy, 'object-src')).toBe("object-src 'none'");
    }
  });

  it('never leaks dev-only relaxations into a production build', () => {
    for (const policy of [buildPublicCsp(false), buildAuthenticatedCsp(NONCE, false)]) {
      expect(policy).not.toContain("'unsafe-eval'");
      expect(policy).not.toContain('ws:');
    }
    const dev = buildPublicCsp(true);
    expect(directive(dev, 'script-src')).toContain("'unsafe-eval'");
    expect(directive(dev, 'connect-src')).toContain('ws:');
    // Absent in dev for its own reason — it would rewrite http://localhost to
    // https — as well as for the report-only reason that keeps it out of the
    // production policy today.
    expect(dev).not.toContain('upgrade-insecure-requests');
  });
});

describe('isDevOnlyRoute', () => {
  it('matches the design-system playground and its children', () => {
    for (const path of ['/dev', '/dev/tokens', '/dev/motion', '/dev/showpiece', '/dev/taxonomy']) {
      expect(isDevOnlyRoute(path)).toBe(true);
    }
  });

  it('does not match a public route that merely starts with the same letters', () => {
    // `/devices` is a real settings route. A bare `startsWith('/dev')` would
    // 404 it in production, which is exactly the bug this test exists to stop.
    for (const path of ['/devices', '/settings/devices', '/courses/dev-basics', '/']) {
      expect(isDevOnlyRoute(path)).toBe(false);
    }
  });
});

describe('resolveMarkdownRewrite', () => {
  const BROWSER_ACCEPT =
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8';

  it('rewrites when an agent asks for markdown by Accept', () => {
    expect(resolveMarkdownRewrite('/', 'text/markdown')).toBe('/md');
    expect(resolveMarkdownRewrite('/courses', 'text/markdown')).toBe('/md/courses');
    expect(resolveMarkdownRewrite('/courses/python-basics', 'text/markdown')).toBe(
      '/md/courses/python-basics',
    );
  });

  it('rewrites a .md URL without needing any Accept header', () => {
    expect(resolveMarkdownRewrite('/index.md', null)).toBe('/md');
    expect(resolveMarkdownRewrite('/courses.md', null)).toBe('/md/courses');
    expect(resolveMarkdownRewrite('/courses/python-basics.md', BROWSER_ACCEPT)).toBe(
      '/md/courses/python-basics',
    );
  });

  /** The whole point of the q-value parsing — a student must never get plain text. */
  it('leaves a real browser request alone', () => {
    expect(resolveMarkdownRewrite('/', BROWSER_ACCEPT)).toBeNull();
    expect(resolveMarkdownRewrite('/courses', BROWSER_ACCEPT)).toBeNull();
    expect(resolveMarkdownRewrite('/', null)).toBeNull();
  });

  /**
   * A `.md` suffix must not become a way around the redirect matrix. Every one
   * of these has no markdown twin, so it falls through to a normal 404 rather
   * than to a renderer.
   */
  it('is null for protected and unknown routes, with or without .md', () => {
    for (const path of [
      '/dashboard',
      '/dashboard.md',
      '/admin/settings.md',
      '/courses/python-basics/lessons/abc',
      '/courses/python-basics/lessons/abc.md',
      '/login.md',
      '/nope.md',
    ]) {
      expect(resolveMarkdownRewrite(path, 'text/markdown')).toBeNull();
    }
  });
});

/**
 * The HTML playground's preview frame. Its whole isolation lives in these
 * response headers, so they are asserted on a real `proxy()` response rather
 * than on the constants — a branch that stopped running (a reordered `if`, a
 * renamed path) would leave the constants perfect and the frame naked.
 */
describe('proxy — the HTML preview frame', () => {
  it('serves its own enforced policy instead of the site’s', async () => {
    const response = await proxy(new NextRequest(`http://localhost${HTML_PREVIEW_PATH}`));
    expect(response.headers.get('Content-Security-Policy')).toBe(HTML_PREVIEW_CSP);
    // Not ALSO the site-wide one, whose `frame-ancestors 'none'` would blank it.
    expect(response.headers.get('Content-Security-Policy-Report-Only')).toBeNull();
    expect(response.headers.get('Content-Security-Policy')).toContain('sandbox allow-scripts');
    expect(response.headers.get('Content-Security-Policy')).not.toContain('allow-same-origin');
  });

  it('can be framed by this site only, and is never indexed', async () => {
    const response = await proxy(new NextRequest(`http://localhost${HTML_PREVIEW_PATH}`));
    expect(response.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('leaves every other page unframeable', async () => {
    const response = await proxy(new NextRequest('http://localhost/courses'));
    expect(response.headers.get('X-Frame-Options')).toBe('DENY');
  });
});

/**
 * «الحساب داخل فعلًا، بس اتوجّه لصفحة الدخول في حلقة» — صبري، أضاف مساعد
 * بصلاحيات محدودة من `/admin/roles` (شاشة `MemberPermissions`) من غير
 * `profile:read` (ومفيش سبب يحطّها — هي مش من حاجة المساعد خالص)، وحسابه كان
 * بيترمي `/login` من غير ما يدخل الشاشة أصلًا، رغم إن `admin:access` نفسها
 * اتحطّتله صح.
 *
 * السبب: `resolveAuthState` كان بيسأل `GET /api/profile/me`، وده مقفول
 * بـ`profile:read` — صلاحية طالب، مالهاش علاقة بـ«إنت داخل ولا لأ». مساعد
 * مالوش الصلاحية دي كان بياخد 403، و`resolveAuthState` بيقرا أي حاجة مش 200
 * على إنها «مش داخل خالص» (fail-closed، S12) — فجلسة صحيحة بتترفض.
 *
 * الفيكس: `/api/session` بدل `/api/profile/me` — مفيش `@RequirePermission`
 * عليها خالص، فأي حساب داخل بيعدّي بغض النظر عن صلاحياته.
 */
describe('proxy — a staff account with no profile:read still reaches /admin', () => {
  it('does not bounce to /login when /api/session answers 200 with narrow permissions', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        expect(url).toContain('/api/session');
        expect(url).not.toContain('/api/profile/me');
        return new Response(
          JSON.stringify({
            id: 'staff-1',
            role: 'owner',
            permissions: ['admin:access', 'conversation:read', 'conversation:reply'],
            onboardingCompleted: true,
          }),
          { status: 200 },
        );
      }),
    );

    const response = await proxy(
      new NextRequest('http://localhost/admin', { headers: { cookie: 'session_token=anything' } }),
    );

    expect(response.headers.get('location')).toBeNull();
    vi.unstubAllGlobals();
  });

  it('still bounces to /login when the session fetch genuinely fails (no cookie at all)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401 })),
    );

    const response = await proxy(new NextRequest('http://localhost/admin'));

    expect(response.headers.get('location')).toContain('/login');
    vi.unstubAllGlobals();
  });
});

/**
 * «The site logged me out» — when it had not.
 *
 * The session check used to read every failure — a 429 from a student
 * reloading an exam page, the seconds a deploy restarts the API, its own 3s
 * timeout — as "signed out", and redirect a perfectly valid session to the
 * login form. Many students do not know their password. An inconclusive
 * answer for a visitor who CARRIES a session now lets the page answer for
 * itself; only a definitive 401/403, or no session cookie at all, is
 * "signed out".
 */
describe('proxy — an inconclusive session check never invents a sign-out', () => {
  const studentWithSession = (path: string) =>
    new NextRequest(`http://localhost${path}`, { headers: { cookie: '__Host-session_token=valid' } });

  for (const [label, answer] of [
    ['a throttle (429)', () => new Response('{}', { status: 429 })],
    ['an API mid-restart (503)', () => new Response('Service Unavailable', { status: 503 })],
    ['a 500', () => new Response('{}', { status: 500 })],
  ] as const) {
    it(`lets a signed-in student through on ${label}`, async () => {
      vi.stubGlobal('fetch', vi.fn(async () => answer()));
      const response = await proxy(studentWithSession('/quizzes/01a12fb3/attempt/x'));
      expect(response.headers.get('location')).toBeNull();
      vi.unstubAllGlobals();
    });
  }

  it('lets a signed-in student through when the API does not answer at all', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    const response = await proxy(studentWithSession('/dashboard'));
    expect(response.headers.get('location')).toBeNull();
    vi.unstubAllGlobals();
  });

  it('still signs out a session the API definitively refused', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
    const response = await proxy(studentWithSession('/dashboard'));
    expect(response.headers.get('location')).toContain('/login');
    vi.unstubAllGlobals();
  });

  it('still sends a visitor with no session to /login when the API is down', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 })));
    const response = await proxy(new NextRequest('http://localhost/dashboard'));
    expect(response.headers.get('location')).toContain('/login');
    vi.unstubAllGlobals();
  });

  it('shows /login as it is, rather than guessing, when the check is inconclusive there', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 429 })));
    const response = await proxy(studentWithSession('/login'));
    expect(response.headers.get('location')).toBeNull();
    vi.unstubAllGlobals();
  });

  /*
   * Under /admin this redirect is the only gate some pages have (the RSC
   * request skips the layout's role check), and the 429 can be caused on
   * purpose. A cookie the API could not vouch for must not get through there.
   */
  describe('but /admin stays fail-closed', () => {
    for (const [label, answer] of [
      ['a throttle (429)', () => Promise.resolve(new Response('{}', { status: 429 }))],
      ['an API mid-restart (503)', () => Promise.resolve(new Response('', { status: 503 }))],
      ['a 500', () => Promise.resolve(new Response('{}', { status: 500 }))],
      ['no answer at all', () => Promise.reject(new TypeError('fetch failed'))],
    ] as const) {
      it(`sends a session cookie to /login on ${label}`, async () => {
        vi.stubGlobal('fetch', vi.fn(answer));
        for (const path of ['/admin', '/admin/platforms']) {
          const response = await proxy(studentWithSession(path));
          expect(response.headers.get('location')).toContain('/login');
        }
        vi.unstubAllGlobals();
      });
    }

    it('still lets a session the API vouched for in', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response(JSON.stringify({ onboardingCompleted: true }), { status: 200 })),
      );
      const response = await proxy(studentWithSession('/admin/platforms'));
      expect(response.headers.get('location')).toBeNull();
      vi.unstubAllGlobals();
    });
  });
});

/**
 * 2026-10-04: two addresses rendered a tenant's pages ~16 times a second for
 * two days, and the shared VPS was capped to 20% CPU for it. The guard must
 * answer them before the render — and must never touch a signed-in student.
 */
describe('proxy — an anonymous address rendering pages like a bot', () => {
  it('is refused with 429 past the per-minute limit, before any render', async () => {
    const headers = { 'cf-connecting-ip': '203.0.113.77' };
    let last: Response | undefined;
    for (let i = 0; i <= LIMIT_PER_MINUTE; i += 1) {
      last = await proxy(new NextRequest('http://localhost/', { headers }));
    }
    expect(last?.status).toBe(429);
    expect(last?.headers.get('retry-after')).toBe('60');
  });

  it('never refuses the same address when it carries a session', async () => {
    const fetchMock = vi.fn(async () => new Response('{}', { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);
    const headers = { 'cf-connecting-ip': '203.0.113.78', cookie: 'session_token=x' };
    let last: Response | undefined;
    for (let i = 0; i <= LIMIT_PER_MINUTE; i += 1) {
      last = await proxy(new NextRequest('http://localhost/', { headers }));
    }
    expect(last?.status).not.toBe(429);
    vi.unstubAllGlobals();
  });
});

describe('isEdgeCacheable — what Cloudflare may serve from its own cache', () => {
  const req = (path: string, init?: ConstructorParameters<typeof NextRequest>[1]) =>
    new NextRequest(`http://localhost${path}`, init);

  it('marks the anonymous landing page and the public catalogue', () => {
    for (const path of ['/', '/courses', '/courses/some-course', '/books', '/news/x', '/years/y2']) {
      expect(isEdgeCacheable(req(path)), path).toBe(true);
    }
  });

  it('never marks a request carrying a session cookie, in either spelling', () => {
    expect(isEdgeCacheable(req('/', { headers: { cookie: '__Host-session_token=a' } }))).toBe(false);
    expect(isEdgeCacheable(req('/courses', { headers: { cookie: 'x=1; session_token=a' } }))).toBe(false);
  });

  it('never marks an RSC request — same URL, different body', () => {
    expect(isEdgeCacheable(req('/courses?_rsc=abc'))).toBe(false);
    expect(isEdgeCacheable(req('/courses', { headers: { rsc: '1' } }))).toBe(false);
  });

  it('never marks a write, a money flow, a protected page or the player', () => {
    expect(isEdgeCacheable(req('/', { method: 'POST' }))).toBe(false);
    expect(isEdgeCacheable(req('/subscribe'))).toBe(false);
    expect(isEdgeCacheable(req('/dashboard'))).toBe(false);
    expect(isEdgeCacheable(req('/courses/c/lessons/l'))).toBe(false);
    expect(isEdgeCacheable(req('/login'))).toBe(false);
  });
});

describe('proxy — an edge-cacheable page sets no cookie', () => {
  it('marks the page and skips the CSRF mint, which would stop Cloudflare caching it', async () => {
    const response = await proxy(new NextRequest('http://localhost/courses'));
    expect(response.headers.get(EDGE_CACHE_HEADER)).toMatch(/max-age=60/);
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it('still mints the CSRF cookie everywhere else', async () => {
    const response = await proxy(new NextRequest('http://localhost/subscribe'));
    expect(response.headers.get(EDGE_CACHE_HEADER)).toBeNull();
    expect(response.headers.get('set-cookie')).toContain('__Host-csrf=');
  });
});

/**
 * «الموقع طلّعني» after exactly 90 days: the session row rolled on the server,
 * the browser's cookie never did. See `refreshSessionCookie` in `proxy.ts`.
 */
describe('proxy — a confirmed session gets its cookie re-issued for the full session lifetime', () => {
  const ok = () =>
    new Response(JSON.stringify({ id: 's', role: 'student', permissions: [], onboardingCompleted: true }), {
      status: 200,
    });
  const sessionSetCookie = (response: Response) =>
    response.headers.getSetCookie().find((line) => line.includes('session_token='));

  it('re-issues the same value with a fresh Max-Age and the __Host- attributes', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ok()));
    const response = await proxy(
      new NextRequest('https://localhost/dashboard', {
        headers: { cookie: '__Host-session_token=tok.sig%2B%3D' },
      }),
    );
    const line = sessionSetCookie(response) ?? '';
    expect(line).toContain('__Host-session_token=tok.sig%2B%3D');
    expect(line).toContain(`Max-Age=${SESSION_COOKIE_MAX_AGE}`);
    expect(line).toMatch(/HttpOnly/i);
    expect(line).toMatch(/Secure/i);
    expect(line).toMatch(/SameSite=lax/i);
    expect(line).toContain('Path=/');
    expect(line).not.toMatch(/Domain=/i);
    vi.unstubAllGlobals();
  });

  it('re-issues it on the /login → next redirect too', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ok()));
    const response = await proxy(
      new NextRequest('http://localhost/login', { headers: { cookie: 'session_token=v' } }),
    );
    expect(response.headers.get('location')).not.toBeNull();
    expect(sessionSetCookie(response)).toContain(`Max-Age=${SESSION_COOKIE_MAX_AGE}`);
    vi.unstubAllGlobals();
  });

  for (const [label, answer] of [
    ['refused (401)', () => new Response('{}', { status: 401 })],
    ['inconclusive (503)', () => new Response('{}', { status: 503 })],
  ] as const) {
    it(`never extends a cookie the API ${label}`, async () => {
      vi.stubGlobal('fetch', vi.fn(async () => answer()));
      const response = await proxy(
        new NextRequest('http://localhost/dashboard', { headers: { cookie: 'session_token=v' } }),
      );
      expect(sessionSetCookie(response)).toBeUndefined();
      vi.unstubAllGlobals();
    });
  }
});

/**
 * `__Host-device` — the browser's own id the device limit counts
 * (`apps/api/src/modules/sessions/device-identity.ts`). It has to exist before
 * any sign-in form can be submitted, and it must not change while the device
 * is in use, or the limit sees a new device.
 */
describe('device cookie', () => {
  const ID = '0b9d1c3e-6f1a-4b8e-9c2d-1a2b3c4d5e6f';

  it('is minted on the login page, httpOnly and Lax so the Google callback still carries it', async () => {
    const response = await proxy(new NextRequest('http://localhost/login'));
    const cookie = response.cookies.get(DEVICE_COOKIE);
    expect(cookie?.value).toMatch(/^[0-9a-f-]{36}$/);
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.secure).toBe(true);
    expect(cookie?.sameSite).toBe('lax');
    expect(cookie?.maxAge).toBe(DEVICE_COOKIE_MAX_AGE);
  });

  it('is not re-minted on a public page when the browser already has one', async () => {
    const response = await proxy(new NextRequest('http://localhost/login', { headers: { cookie: `${DEVICE_COOKIE}=${ID}` } }));
    expect(response.cookies.get(DEVICE_COOKIE)).toBeUndefined();
  });

  it('replaces a value that is not a uuid', async () => {
    const response = await proxy(new NextRequest('http://localhost/login', { headers: { cookie: `${DEVICE_COOKIE}=junk` } }));
    expect(response.cookies.get(DEVICE_COOKIE)?.value).not.toBe('junk');
  });

  it('is never set on an edge-cacheable page — Cloudflare would stop caching it', async () => {
    const response = await proxy(new NextRequest('http://localhost/courses'));
    expect(response.cookies.get(DEVICE_COOKIE)).toBeUndefined();
  });
});
