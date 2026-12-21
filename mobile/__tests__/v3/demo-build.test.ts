import { assertSafeConfig, DEMO_BUILD, isDemoBuild } from '@/config';

/** C01: a demo APK for testers may show sample data only when it says so with its own flag. */
describe('demo build flag', () => {
  it('is off unless it is exactly "true"', () => {
    expect(isDemoBuild(undefined, 'true')).toBe(false);
    expect(isDemoBuild('', 'true')).toBe(false);
    expect(isDemoBuild('yes', 'true')).toBe(false);
    expect(isDemoBuild('TRUE', 'true')).toBe(false);
    expect(isDemoBuild('true', 'true')).toBe(true);
    expect(typeof DEMO_BUILD).toBe('boolean');
  });

  it('needs mock mode to be asked for on purpose, so a forgotten setting still stops a store build', () => {
    // Mock mode is on when EXPO_PUBLIC_USE_MOCK is not set; the demo flag alone must not allow that.
    expect(isDemoBuild('true', undefined)).toBe(false);
    expect(isDemoBuild('true', '')).toBe(false);
    expect(isDemoBuild('true', 'false')).toBe(false);
    expect(() => assertSafeConfig(false, true, isDemoBuild('true', undefined))).toThrow(/production/);
  });

  it('lets a release build with sample data start only with the flag', () => {
    expect(() => assertSafeConfig(false, true, false)).toThrow(/production/);
    expect(() => assertSafeConfig(false, true, true)).not.toThrow();
    expect(() => assertSafeConfig(false, false, false)).not.toThrow();
    expect(() => assertSafeConfig(true, true, false)).not.toThrow();
  });
});
