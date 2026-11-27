/**
 * The tabs screen (Ijezie, 27 Nov 2026):
 *   - opens from the bottom-left counter, which shows the real number of tabs
 *   - its empty state is the Activity robot, not a flying saucer
 *   - the 3-dot is disabled while no tab is open and enabled once one exists
 */
import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Image } from 'react-native';

jest.mock('../src/theme/ThemeProvider', () => ({
  useTheme: () => ({
    theme: {
      mode: 'light',
      ink: '#0F111A',
      inkMuted: '#8A8EA3',
      brand: '#6C63FF',
      border: '#E4E4EA',
      background: '#FFFFFF',
      surface: '#FFFFFF',
      surfaceAlt: '#F3F4FA',
    },
  }),
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children, ...p }: any) => {
    const { View } = require('react-native');
    return <View {...p}>{children}</View>;
  },
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => mockNav,
}));
jest.mock('../src/components/AppModal', () => ({ children }: any) => <>{children}</>);

const mockNav = { navigate: jest.fn(), goBack: jest.fn() };

import BrowserTabsScreen from '../src/screens/BrowserTabsScreen';
import { openTab, closeAllTabs } from '../src/services/browserState';

const mount = async () => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<BrowserTabsScreen />);
  });
  return tree;
};

const textOf = (tree: renderer.ReactTestRenderer): string =>
  tree.root
    .findAll((n: any) => n.type === 'Text')
    .map((n: any) => [].concat(n.props.children).join(''))
    .join(' | ');

const dots = (tree: renderer.ReactTestRenderer) =>
  tree.root.find(
    (n: any) => n.props?.accessibilityLabel === 'Tab options' && typeof n.props?.onPress === 'function',
  );

beforeEach(() => {
  closeAllTabs();
  mockNav.navigate.mockClear();
  mockNav.goBack.mockClear();
});

describe('tabs screen, nothing open', () => {
  it('uses the Activity robot with the no-tabs copy', async () => {
    const tree = await mount();
    const art = tree.root.findAllByType(Image);
    expect(art.length).toBeGreaterThan(0);
    // Same asset the Activity empty state draws.
    expect(art[0].props.source).toBe(require('../src/assets/no-activity-robot.png'));
    const text = textOf(tree);
    expect(text).toContain('No tabs');
    expect(text).toContain('Your open tabs will appear here');
    await act(async () => tree.unmount());
  });

  it('disables the 3-dot menu and says so', async () => {
    const tree = await mount();
    const btn = dots(tree);
    expect(btn.props.disabled).toBe(true);
    expect(btn.props.accessibilityState).toMatchObject({ disabled: true });
    await act(async () => tree.unmount());
  });
});

describe('tabs screen, one tab open', () => {
  it('enables the 3-dot and lists the tab', async () => {
    openTab('aave.com');
    const tree = await mount();
    const btn = dots(tree);
    expect(btn.props.disabled).toBe(false);
    expect(btn.props.accessibilityState).toMatchObject({ disabled: false });
    expect(textOf(tree)).toContain('aave.com');
    expect(textOf(tree)).not.toContain('No tabs');
    await act(async () => tree.unmount());
  });

  it('opens the tab back in the browser', async () => {
    const tab = openTab('uniswap.org');
    const tree = await mount();
    const open = tree.root.find(
      (n: any) => n.props?.accessibilityLabel === 'Open tab uniswap.org' && typeof n.props?.onPress === 'function',
    );
    await act(async () => open.props.onPress());
    expect(mockNav.navigate).toHaveBeenCalledWith('Browser', { tabId: tab.id, url: tab.url });
    await act(async () => tree.unmount());
  });
});
