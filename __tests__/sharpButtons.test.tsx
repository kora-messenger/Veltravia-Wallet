/**
 * "The button color should be sharp and professional, not dull — all buttons"
 * (Ijezie, 27 Nov 2026). One solid violet: #5B4BFF, which carries white labels
 * at 5.39:1. The old CTA face was a violet→blue gradient under a 34% gloss.
 */
import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { View } from 'react-native';

jest.mock('../src/theme/ThemeProvider', () => ({
  useTheme: () => ({
    theme: {
      mode: 'light',
      ink: '#0F111A',
      inkMuted: '#8A8EA3',
      brand: '#6C63FF',
      primary: '#5B4BFF',
      primaryPressed: '#4636E8',
      border: '#E4E4EA',
      background: '#FFFFFF',
      surface: '#FFFFFF',
      surfaceAlt: '#F3F3F7',
    },
  }),
}));

jest.mock('react-native-linear-gradient', () => {
  const React = require('react');
  const { View } = require('react-native');
  return ({ colors, ...p }: any) => React.createElement(View, { ...p, testID: 'gradient', colors });
});

import PrimaryButton from '../src/components/PrimaryButton';

const flat = (n: any) => [].concat(n.props.style || []).reduce((a: any, s: any) => ({ ...a, ...(s || {}) }), {});

describe('primary buttons', () => {
  it('paints the face one solid violet, not a gradient', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<PrimaryButton label="Continue" onPress={jest.fn()} />);
    });
    const faces = tree.root.findAllByType(View).filter((n: any) => flat(n).backgroundColor === '#5B4BFF');
    expect(faces.length).toBeGreaterThan(0);
    // Only the faint depth highlight survives as a gradient, and it is neutral.
    const grads = tree.root.findAll((n: any) => n.props?.testID === 'gradient');
    grads.forEach((g: any) => {
      const colors = [].concat(g.props.colors).join(',');
      expect(colors).not.toContain('#5B3DF5');
      expect(colors).not.toContain('#2F6BF0');
    });
    await act(async () => tree.unmount());
  });
});

describe('top inset inside a modal', () => {
  const { resolveTopInset } = require('../src/core/ui/topInset');

  it('falls back to the status bar height when Android reports top: 0', () => {
    expect(resolveTopInset(0, 'android', 24)).toBe(24);
    expect(resolveTopInset(0, 'android', 40)).toBe(40);
    expect(resolveTopInset(0, 'android', null)).toBe(24); // unknown → 24
  });

  it('keeps a larger real inset', () => {
    expect(resolveTopInset(48, 'android', 24)).toBe(48);
    expect(resolveTopInset(59, 'ios', undefined)).toBe(59);
  });
});
