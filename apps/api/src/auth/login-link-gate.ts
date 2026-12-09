import { LOGIN_LINK_PATH } from '@ayman/contracts/admin/login-link';
import { loginLinkCopy } from '@ayman/contracts/copy/login-link';
import { formatCopy } from '@ayman/contracts/format';

/**
 * Link-preview fetchers and scanners that GET a URL to draw a card. A one-time
 * link opened by one of them would be burnt before the student ever taps it —
 * the classic magic-link failure — so a match gets `renderLoginLinkGate`
 * instead of a sign-in.
 *
 * The generic «bot» is matched as a whole word only: a bare `bot\b` also hit
 * «CUBOT» phones (`Android 12; CUBOT X50`), whose owners got a blank page. A
 * false positive is cheap now anyway — the gate is one tap away from the same
 * sign-in — but a false negative still burns the link, so the named fetchers
 * stay listed explicitly.
 */
export const PREVIEW_AGENT =
  /whatsapp|facebookexternalhit|facebot|meta-externalagent|telegrambot|twitterbot|slackbot|discordbot|linkedinbot|skypeuripreview|googlebot|bingbot|applebot|preview|crawler|spider|\bbot\b/i;

export function isPreviewAgent(userAgent: string | null): boolean {
  return userAgent !== null && PREVIEW_AGENT.test(userAgent);
}

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

/**
 * The interstitial: a plain form that POSTs the token back to the same
 * endpoint. No script at all, so it works under any CSP and in the most
 * stripped-down in-app browser; a preview fetcher reads the title and stops.
 * Colours are literal because this page is served by the API, outside the
 * web app's token layer.
 */
export function renderLoginLinkGate(token: string, platform: string): string {
  const title = escapeHtml(formatCopy(loginLinkCopy.gate.title, { platform }));
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title}</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f7f9;color:#1c2024;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif}
main{max-width:22rem;margin:1.5rem;padding:2rem 1.5rem;background:#fff;border-radius:1rem;box-shadow:0 1px 3px rgba(0,0,0,.08);text-align:center}
h1{font-size:1.15rem;margin:0 0 .75rem}
p{margin:0 0 1.5rem;line-height:1.7;color:#60646c}
button{width:100%;padding:.9rem;font:inherit;font-size:1.1rem;font-weight:700;color:#fff;background:#0d74ce;border:0;border-radius:.75rem;cursor:pointer}
</style>
</head>
<body>
<main>
<h1>${title}</h1>
<p>${escapeHtml(loginLinkCopy.gate.body)}</p>
<form method="post" action="${LOGIN_LINK_PATH}">
<input type="hidden" name="token" value="${escapeHtml(token)}">
<button type="submit">${escapeHtml(loginLinkCopy.gate.action)}</button>
</form>
</main>
</body>
</html>`;
}

/** Served with the gate: never cached, never indexed, never framed. */
export const LOGIN_LINK_GATE_HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow',
  'content-security-policy':
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
} as const;
