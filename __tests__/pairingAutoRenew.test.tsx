/**
 * A pairing code that runs out must not turn into "That code has expired."
 * (Ijezie, 27 Nov 2026). The sheet keeps the code live by minting the next one,
 * and only falls back to an error state when minting itself fails.
 */
import React from 'react';
import renderer, { act } from 'react-test-renderer';

jest.mock('../src/theme/ThemeProvider', () => ({
  useTheme: () => ({
    theme: {
      mode: 'light',
      ink: '#0F111A',
      inkMuted: '#8A8EA3',
      brand: '#6C63FF',
      primary: '#5B4BFF',
      border: '#E4E4EA',
      background: '#FFFFFF',
      surface: '#FFFFFF',
      surfaceAlt: '#F3F3F7',
    },
  }),
}));

jest.mock('react-native-keychain', () => ({
  __esModule: true,
  ACCESSIBLE: { WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'a', WHEN_UNLOCKED: 'b' },
  setGenericPassword: jest.fn(async () => true),
  getGenericPassword: jest.fn(async () => false),
  resetGenericPassword: jest.fn(async () => true),
}));

jest.mock('../src/core/storage/secureStorage', () => ({
  __esModule: true,
  readSeed: jest.fn(async () => 'legal winner thank year wave sausage worth useful legal winner thank yellow'),
}));

jest.mock('../src/screens/ai/PasscodeConfirmSheet', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('../src/components/AppModal', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ visible, children }: any) => (visible ? React.createElement(View, null, children) : null);
});

jest.mock('../src/components/QrCode', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ value }: any) => React.createElement(View, { testID: 'qr', value });
});

jest.mock('../src/core/security/pairingAuth', () => ({
  authenticateForPairing: jest.fn(async () => ({ ok: true, method: 'biometric' })),
  pairingAuthOptions: jest.fn(async () => ({ biometric: true, passcode: true })),
  pairingAuthAvailable: jest.fn(async () => true),
}));

// The session module is the clock here: the first code expires, the second one
// stays open, so exactly one rotation should happen.
const counters = { wait: 0, mint: 0 };
jest.mock('../src/core/security/pairingSession', () => ({
  startPairingSession: jest.fn(async () => {
    counters.mint += 1;
    return { uri: `veltravia://pair?v=${counters.mint}`, code: '123456', expiresAt: Date.now() + 60000 };
  }),
  currentPairingSession: jest.fn(() => ({ uri: 'veltravia://pair?v=1', expiresAt: Date.now() + 60000 })),
  waitForJoiner: jest.fn(async () => {
    counters.wait += 1;
    if (counters.wait === 1) return { status: 'expired' };
    return new Promise(() => {}); // the second code is still live
  }),
  cancelPairingSession: jest.fn(async () => {}),
  approveJoiner: jest.fn(async () => true),
}));

jest.mock('../src/core/security/walletGroup', () => ({
  ensureGroup: jest.fn(async () => ({ groupId: 'g1', key: 'k', epoch: 0 })),
  getGroup: jest.fn(async () => ({ groupId: 'g1', key: 'k', epoch: 0 })),
  deriveSeedGroup: jest.fn(),
}));

import PairingCodeSheet from '../src/components/PairingCodeSheet';
import { startPairingSession } from '../src/core/security/pairingSession';

const texts = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAll((n: any) => n.type === 'Text')
    .map((n: any) => [].concat(n.props.children).join(''))
    .join(' | ');

describe('a pairing code that expires', () => {
  it('mints a new one instead of showing an expired message', async () => {
    counters.wait = 0;
    counters.mint = 0;
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<PairingCodeSheet visible onClose={jest.fn()} />);
    });
    // unlock → mint
    const unlock = tree.root.find(
      (n: any) => n.props?.accessibilityLabel === 'Show QR Code' && typeof n.props?.onPress === 'function',
    );
    await act(async () => { unlock.props.onPress(); });
    await act(async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); });

    expect(startPairingSession).toHaveBeenCalledTimes(2); // expired → rotated once
    const text = texts(tree);
    expect(text).not.toContain('That code has expired');
    expect(tree.root.findAll((n: any) => n.props?.testID === 'qr').length).toBeGreaterThan(0);
    await act(async () => { tree.unmount(); });
  });
});
