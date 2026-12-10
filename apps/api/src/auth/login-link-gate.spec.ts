import { isPreviewAgent, renderLoginLinkGate } from './login-link-gate';

describe('isPreviewAgent', () => {
  it.each([
    'WhatsApp/2.23.20.0 A',
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    'TelegramBot (like TwitterBot)',
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (compatible; bot; +https://example.com)',
  ])('flags the preview fetcher %s', (ua) => {
    expect(isPreviewAgent(ua)).toBe(true);
  });

  it.each([
    // CUBOT phones were caught by the old bare `bot\b` and got a blank page.
    'Mozilla/5.0 (Linux; Android 12; CUBOT X50) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0 Mobile Safari/537.36',
    'Mozilla/5.0 (Linux; Android 11; KINGKONG 7 Build/RP1A) Chrome/120.0 Mobile Safari/537.36',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1',
  ])('lets the real browser %s straight in', (ua) => {
    expect(isPreviewAgent(ua)).toBe(false);
  });

  it('treats a missing user agent as a browser', () => {
    expect(isPreviewAgent(null)).toBe(false);
  });
});

describe('renderLoginLinkGate', () => {
  it('posts the token back to the endpoint, with no script', () => {
    const html = renderLoginLinkGate('A'.repeat(43), 'المنصة');
    expect(html).toContain('<form method="post" action="/api/auth/login-link">');
    expect(html).toContain(`name="token" value="${'A'.repeat(43)}"`);
    expect(html).toContain('dir="rtl"');
    expect(html).not.toMatch(/<script/i);
  });

  it('escapes whatever arrived in the query', () => {
    const html = renderLoginLinkGate('"><script>x</script>', 'المنصة');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&#34;&#62;&#60;script&#62;');
  });
});
