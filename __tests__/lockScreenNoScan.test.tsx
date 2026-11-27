/**
 * The lock screen is the passcode keypad and nothing else (Ijezie, 27 Nov 2026):
 * the bottom-left scanner shortcut that opened the QR scanner while the app was
 * still locked has been removed. This pins the removal so it cannot quietly come
 * back, and checks the screen still shows what it must.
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
      border: '#E4E4EA',
      background: '#FFFFFF',
    },
  }),
}));
jest.mock('../src/core/security', () => ({ setFlagSecure: jest.fn() }));
jest.mock('../src/core/storage/passcode', () => ({ verifyPasscode: jest.fn(async () => true) }));
jest.mock('../src/core/security/biometrics', () => ({
  isBiometricsSupported: jest.fn(async () => false),
  isBiometricUnlockEnabled: jest.fn(async () => false),
  getBiometryType: jest.fn(async () => 'none'),
  promptBiometrics: jest.fn(async () => false),
}));

import LockScreen from '../src/screens/LockScreen';

const mount = async () => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<LockScreen onUnlock={jest.fn()} />);
  });
  return tree;
};

const textOf = (tree: renderer.ReactTestRenderer): string =>
  tree.root
    .findAll((n: any) => n.type === 'Text')
    .map((n: any) => [].concat(n.props.children).join(''))
    .join(' | ');

describe('lock screen', () => {
  it('has no scanner shortcut any more', async () => {
    const tree = await mount();
    expect(tree.root.findAll((n: any) => n.props?.accessibilityLabel === 'Scan QR code').length).toBe(0);
    await act(async () => tree.unmount());
  });

  it('still shows the passcode entry and keypad', async () => {
    const tree = await mount();
    const text = textOf(tree);
    expect(text).toContain('Enter passcode');
    expect(text).toContain('Enter your passcode to unlock Veltravia.');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].forEach((d) => expect(text).toContain(d));
    await act(async () => tree.unmount());
  });
});
