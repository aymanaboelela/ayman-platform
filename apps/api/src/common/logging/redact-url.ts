// Query parameters that carry a bearer secret. A request logger prints
// `req.url` verbatim, so a one-time login link (`/api/auth/login-link?token=`)
// or an OAuth callback (`?code=`) would sit in the log as a usable credential
// until it's burned or expires. The value is replaced, the name kept, so the
// log still shows which route was hit and with what shape.
const SECRET_PARAMS = /([?&](?:token|access_token|refresh_token|code|key|secret|signature)=)[^&#]*/gi;

export function redactUrlSecrets(url: string | undefined): string | undefined {
  if (!url || !url.includes('=')) return url;
  return url.replace(SECRET_PARAMS, '$1[redacted]');
}
