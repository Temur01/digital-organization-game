import { describe, expect, it } from 'vitest';
import { dilate } from '../src/game/three/spriteSheet';

/** Sekin, lekin aniq etalon: har pikselni kvadrat bilan kengaytirish */
function reference(mask: Uint8Array, w: number, h: number, r: number) {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (let yy = Math.max(0, y - r); yy <= Math.min(h - 1, y + r); yy++) for (let xx = Math.max(0, x - r); xx <= Math.min(w - 1, x + r); xx++) out[yy * w + xx] = 1;
    }
  return out;
}

describe('figura niqobini kengaytirish', () => {
  it.each([
    [17, 11, 3, 0.05],
    [40, 25, 3, 0.2],
    [9, 9, 1, 0.1],
    [5, 30, 4, 0.03],
  ])('%i×%i, r=%i — etalon bilan bir xil', (w, h, r, density) => {
    let seed = 7;
    const mask = Uint8Array.from({ length: w * h }, () => ((seed = (seed * 16807) % 2147483647) / 2147483647 < density ? 1 : 0));
    expect(dilate(mask, w, h, r)).toEqual(reference(mask, w, h, r));
  });
});
