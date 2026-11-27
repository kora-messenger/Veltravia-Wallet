/**
 * The bottom-left icon on Discover counts the open tabs (Ijezie, 27 Nov 2026) —
 * it used to be a hard-coded "0" — and tapping it opens the tabs screen.
 */
import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

jest.mock('../src/theme/ThemeProvider', () => ({
  useTheme: () => ({
    theme: {
      mode: 'light',
      ink: '#0F111A',
      inkMuted: '#8A8EA3',
      brand: '#6C63FF',
      border: '#E4E4EA',
      background: '#FFFFFF',
      surface: '#F5F5F7',
      surfaceAlt: '#F3F4FA',
    },
  }),
}));
jest.mock('../src/components/Toast', () => ({ showToast: jest.fn() }));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => mockNav,
}));

const mockNav = { navigate: jest.fn(), goBack: jest.fn() };

import DiscoverScreen from '../src/screens/DiscoverScreen';
import { openTab, closeAllTabs } from '../src/services/browserState';

const mount = async () => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
        <DiscoverScreen />
      </SafeAreaProvider>,
    );
  });
  return tree;
};

const counter = (tree: renderer.ReactTestRenderer) =>
  tree.root.find(
    (n: any) => typeof n.props?.accessibilityLabel === 'string'
      && n.props.accessibilityLabel.startsWith('Open tabs,')
      && typeof n.props?.onPress === 'function',
  );

beforeEach(() => {
  closeAllTabs();
  mockNav.navigate.mockClear();
});

describe('Discover tab counter', () => {
  it('reads zero when nothing is open', async () => {
    const tree = await mount();
    expect(counter(tree).props.accessibilityLabel).toBe('Open tabs, 0 open');
    await act(async () => tree.unmount());
  });

  it('counts the tabs that are actually open', async () => {
    openTab('aave.com');
    openTab('uniswap.org');
    const tree = await mount();
    expect(counter(tree).props.accessibilityLabel).toBe('Open tabs, 2 open');
    await act(async () => tree.unmount());
  });

  it('opens the tabs screen when tapped', async () => {
    openTab('aave.com');
    const tree = await mount();
    await act(async () => counter(tree).props.onPress());
    expect(mockNav.navigate).toHaveBeenCalledWith('BrowserTabs');
    await act(async () => tree.unmount());
  });
});
