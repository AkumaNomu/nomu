import { describe, expect, it } from 'vitest';
import { GRAY8, intBuffer } from '@thi.ng/pixel';
import { ATKINSON, FLOYD_STEINBERG, ditherWith, orderedDither } from '@thi.ng/pixel-dither';

function midGray() {
  return intBuffer(4, 4, GRAY8, new Uint8Array(16).fill(128));
}

describe('local image dithering algorithms', () => {
  it.each([
    ['Atkinson', (buffer: ReturnType<typeof midGray>) => ditherWith(ATKINSON, buffer)],
    ['Floyd–Steinberg', (buffer: ReturnType<typeof midGray>) => ditherWith(FLOYD_STEINBERG, buffer)],
    ['Bayer 4×4', (buffer: ReturnType<typeof midGray>) => orderedDither(buffer, 4, 2)]
  ])('%s returns a two-tone grayscale buffer', (_name, apply) => {
    const output = apply(midGray());
    expect([...output.data].every((pixel) => pixel === 0 || pixel === 255)).toBe(true);
    expect(new Set(output.data).size).toBe(2);
  });
});
