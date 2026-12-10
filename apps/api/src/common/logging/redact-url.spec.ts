import { redactUrlSecrets } from './redact-url';

describe('redactUrlSecrets', () => {
  it('blanks the login-link token in a request URL', () => {
    expect(redactUrlSecrets('/api/auth/login-link?token=AbC_123-xyz')).toBe('/api/auth/login-link?token=[redacted]');
  });

  it('keeps every other parameter and the order', () => {
    expect(redactUrlSecrets('/api/x?a=1&token=s3cret&b=2')).toBe('/api/x?a=1&token=[redacted]&b=2');
  });

  it('covers the other secret-shaped names, case-insensitively', () => {
    expect(redactUrlSecrets('/cb?code=abc&state=q&Access_Token=z')).toBe('/cb?code=[redacted]&state=q&Access_Token=[redacted]');
  });

  it('leaves a URL with nothing secret untouched', () => {
    expect(redactUrlSecrets('/api/catalog/courses?page=2')).toBe('/api/catalog/courses?page=2');
    expect(redactUrlSecrets(undefined)).toBeUndefined();
  });
});
