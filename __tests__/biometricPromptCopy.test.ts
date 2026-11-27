/**
 * The system biometric sheet must carry ONE body line (Ijezie, 27 Nov 2026):
 * it was showing "Unlock your wallet" twice, because the prompt handed Android
 * the same string as both `subtitle` and `description`, and the OS renders those
 * as two separate rows under the title.
 */
const calls: any[] = [];

jest.mock('react-native-keychain', () => ({
  ACCESSIBLE: { WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'whenUnlocked' },
  ACCESS_CONTROL: { BIOMETRY_CURRENT_SET: 'bio' },
  setGenericPassword: jest.fn(async (user: string, pass: string, o: any) => {
    calls.push(o);
    return { service: o.service, storage: 'mock' };
  }),
  getGenericPassword: jest.fn(async (o: any) => {
    calls.push(o);
    return { username: 'x', password: 'marker', service: o.service };
  }),
}));

import { promptBiometrics } from '../src/core/security/biometrics';

beforeEach(() => {
  calls.length = 0;
});

describe('biometric prompt copy', () => {
  it('sends the subtitle once, never as description as well', async () => {
    await promptBiometrics('Veltravia Wallet', 'Unlock your wallet');
    const prompts = calls.map((c) => c.authenticationPrompt).filter(Boolean);
    expect(prompts.length).toBeGreaterThan(0);
    prompts.forEach((p: any) => {
      expect(p.title).toBe('Veltravia Wallet');
      expect(p.subtitle).toBe('Unlock your wallet');
      expect(p.description).toBeUndefined();
      expect(p.cancel).toBe('Use passcode');
    });
  });

  it('keeps the same single body line for other callers', async () => {
    await promptBiometrics('Confirm transfer', 'Send 10 USDT');
    const p = calls.map((c) => c.authenticationPrompt).filter(Boolean)[0];
    expect(p.subtitle).toBe('Send 10 USDT');
    expect(p.description).toBeUndefined();
  });
});
