/**
 * The delete key on the passcode keypad is Ijezie's supplied backspace artwork
 * (27 Nov 2026), drawn at 15% black. The X in that artwork is a transparent hole
 * in the key shape, so one tint colours the whole glyph — these tests hold both
 * halves of that contract: the asset really has the hole, and the keypad really
 * asks for 15%.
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
import { BackspaceIcon } from '../src/components/icons';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const Buffer = require('buffer').Buffer;

/** 8-bit RGBA PNG reader: IHDR + IDAT, all five scanline filters. */
function decodePng(buf: any) {
  let pos = 8;
  let width = 0;
  let height = 0;
  const idat: any[] = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.slice(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
    } else if (type === 'IDAT') {
      idat.push(data);
    }
    pos += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const out = Buffer.alloc(stride * height);
  const paeth = (a: number, b: number, c: number) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const left = x >= 4 ? out[dst + x - 4] : 0;
      const up = y > 0 ? out[dst - stride + x] : 0;
      const upLeft = x >= 4 && y > 0 ? out[dst - stride + x - 4] : 0;
      const v = raw[src + x];
      out[dst + x] =
        filter === 0 ? v
        : filter === 1 ? (v + left) & 0xff
        : filter === 2 ? (v + up) & 0xff
        : filter === 3 ? (v + ((left + up) >> 1)) & 0xff
        : (v + paeth(left, up, upLeft)) & 0xff;
    }
  }
  return { width, height, data: out };
}

const mountLock = async () => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<LockScreen onUnlock={jest.fn()} />);
  });
  return tree;
};

describe('the delete key on the passcode keypad', () => {
  it('draws the supplied artwork at 15% black', async () => {
    const tree = await mountLock();
    const keys = tree.root.findAllByType(BackspaceIcon);
    expect(keys.length).toBe(1);
    expect(keys[0].props.color).toBe('#000000');
    expect(keys[0].props.opacity).toBe(0.15);
    await act(async () => tree.unmount());
  });

  it('renders it as an image, not the old drawn outline', async () => {
    const tree = await mountLock();
    const imgs = tree.root.findAllByType(Image).filter((n: any) => n.props.style?.opacity === 0.15);
    expect(imgs.length).toBe(1);
    expect(imgs[0].props.style).toMatchObject({ width: 30, height: 30, tintColor: '#000000' });
    await act(async () => tree.unmount());
  });
});

describe('the backspace asset', () => {
  const buf = fs.readFileSync(path.join('.', 'assets', 'brand', 'backspace.png'));

  it('is a 384 px RGBA square with the old key proportions', () => {
    expect(buf.readUInt32BE(16)).toBe(384);
    expect(buf.readUInt32BE(20)).toBe(384);
    expect(buf[25]).toBe(6);
    const { width, height, data } = decodePng(buf);
    let minX = width;
    let maxX = -1;
    let minY = height;
    let maxY = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 8) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    const w = maxX - minX + 1;
    const h = maxY - minY + 1;
    expect(w / 384).toBeCloseTo(0.826, 2);   // old path width + stroke
    expect(w / h).toBeCloseTo(1.249, 1);     // the supplied key's own ratio
  });

  it('keeps the X as a hole and the ink white, so one tint colours it', () => {
    const { width, height, data } = decodePng(buf);
    let opaque = 0;
    let white = 0;
    let holes = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const a = data[i + 3];
        if (a > 200) {
          opaque++;
          if (data[i] > 240 && data[i + 1] > 240 && data[i + 2] > 240) white++;
        } else if (a === 0) {
          holes++;
        }
      }
    }
    expect(white / opaque).toBeGreaterThan(0.99); // no baked colour
    // The X sits inside the shape, so a bare silhouette would have no interior
    // transparency at all: a healthy count means the glyph survived.
    expect(holes).toBeGreaterThan(20000);
  });
});
