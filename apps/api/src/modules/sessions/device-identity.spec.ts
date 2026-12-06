import { deviceKey, readDeviceId } from './device-identity';

describe('readDeviceId', () => {
  const ID = '0b9d1c3e-6f1a-4b8e-9c2d-1a2b3c4d5e6f';

  it('reads the id among other cookies', () => {
    expect(readDeviceId(`__Host-csrf=x; __Host-device=${ID}; __Host-session_token=abc`)).toBe(ID);
  });

  it('normalises case, so one browser is one key', () => {
    expect(readDeviceId(`__Host-device=${ID.toUpperCase()}`)).toBe(ID);
  });

  it('ignores anything that is not a uuid — the value is client-controlled', () => {
    expect(readDeviceId('__Host-device=not-a-uuid')).toBeNull();
    expect(readDeviceId(`__Host-device=${ID}${'x'.repeat(500)}`)).toBeNull();
  });

  it('is null without the cookie, and never matches a look-alike name', () => {
    expect(readDeviceId(null)).toBeNull();
    expect(readDeviceId('')).toBeNull();
    expect(readDeviceId(`device=${ID}; x__Host-device=${ID}`)).toBeNull();
  });
});

describe('deviceKey', () => {
  it('keys a name-only row by its name and an id row by id AND name', () => {
    expect(deviceKey({ deviceId: null, deviceName: 'Chrome على Android' })).toBe('name:Chrome على Android');
    expect(deviceKey({ deviceId: 'a', deviceName: 'Chrome على Android' })).toBe('id:a|Chrome على Android');
  });
});
