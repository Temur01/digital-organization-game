import { describe, expect, it } from 'vitest';
import { CHARACTERS, COLLEAGUES } from '../src/content/characters';
import { castHotspots } from '../src/game/cast';
import { distanceToEdge } from '../src/game/three/figure';
import { isBlinking, poseAt, REST, warp } from '../src/game/three/puppet';
import { splitTouching, type Component } from '../src/game/three/spriteSheet';
import { footRect, intersects } from '../src/game/three/space';
import { shade, toHsl, zoneOf } from '../src/game/wardrobe';
import { MISSION_LIST } from '../src/missions/data';
import type { CharacterId } from '../src/types/models';

const BASES = Object.keys(CHARACTERS) as CharacterId[];
const npcs = MISSION_LIST.flatMap((m) => m.hotspots.filter((h) => h.npc).map((h) => ({ m, h })));

describe('hamkasblar ko‘rinishi', () => {
  it('missiyalardagi har bir hamkasbning o‘z kiyimi bor va ular takrorlanmaydi', () => {
    for (const { h } of npcs) expect(COLLEAGUES[h.npc!.name], h.npc!.name).toBeDefined();
    const looks = Object.values(COLLEAGUES).map((c) => JSON.stringify(c));
    expect(new Set(looks).size).toBe(looks.length);
  });

  it('jins mos, har missiyada bir xil kiyim', () => {
    for (const player of Object.values(CHARACTERS))
      for (const { m, h } of npcs) {
        const cast = castHotspots(m.hotspots, player.art).find((x) => x.id === h.id)!.npc!;
        expect(['guli', 'malika'].includes(cast.base!)).toBe(h.npc!.voice === 'female');
        expect(cast.outfit).toEqual(COLLEAGUES[h.npc!.name]!.outfit);
      }
  });

  it('teri hech qachon kiyim sifatida bo‘yalmaydi, mato esa bo‘yaladi', () => {
    const zone = (base: CharacterId, v: number, rgb: [number, number, number]) => zoneOf(base, v, ...toHsl(...rgb));
    for (const base of BASES) for (const v of [0.12, 0.25, 0.33, 0.45]) for (const skin of [[245, 176, 112], [232, 150, 88], [250, 196, 140]] as const) expect(zone(base, v, [...skin])).toBeNull();
    expect(zone('bek', 0.3, [243, 228, 214])).toBe('top');
    expect(zone('malika', 0.6, [80, 105, 84])).toBe('bottom');
    expect(zone('aziz', 0.3, [38, 50, 86])).toBe('top');
  });

  it('soya saqlanadi: to‘q joy to‘q, och joy och qoladi', () => {
    const lum = (l: number) => shade([180, 60, 60], l, 0.4).reduce((a, b) => a + b, 0);
    expect(lum(0.1)).toBeLessThan(lum(0.4));
    expect(lum(0.4)).toBeLessThan(lum(0.7));
  });
});

describe('hamkasblar harakati', () => {
  it.each(BASES)('%s — oyoqlar joyida, tinch holatda rasm o‘zgarmaydi', (base) => {
    for (const u of [0, 0.5, 1]) {
      const [x, y] = warp(base, 0.4, u, 0.5, REST);
      expect(x).toBeCloseTo(u * 0.4);
      expect(y).toBeCloseTo(0.5);
      const [fx, fy] = warp(base, 0.4, u, 1, poseAt(3.7, 5, { talk: 1, greet: 1, attention: 1 }));
      expect(fx).toBeCloseTo(u * 0.4);
      expect(fy).toBeCloseTo(1);
    }
  });

  it('gapirganda bilak tinch holatdagidan ko‘proq harakatlanadi', () => {
    const range = (talk: number) => {
      const arms = Array.from({ length: 100 }, (_, i) => poseAt(i * 0.05, 3, { talk, greet: 0, attention: 1 }).arm);
      return Math.max(...arms) - Math.min(...arms);
    };
    expect(range(1)).toBeGreaterThan(range(0) * 2);
  });

  it('ko‘z yumish qisqa: vaqtning 10% dan kami', () => {
    for (const seed of [1, 8, 40]) {
      const closed = Array.from({ length: 6000 }, (_, i) => isBlinking(i * 0.01, seed)).filter(Boolean).length;
      expect(closed).toBeGreaterThan(0);
      expect(closed / 6000).toBeLessThan(0.1);
    }
  });

  it('sayr yo‘lida jihoz yo‘q va u xona ichida', () => {
    const strollers = npcs.filter(({ h }) => h.npc!.pace);
    expect(strollers.length).toBeGreaterThanOrEqual(4);
    for (const { m, h } of strollers) {
      const x = h.bounds.x + h.bounds.width / 2;
      const y = h.bounds.y + h.bounds.height;
      const pace = h.npc!.pace!;
      for (let dx = -pace; dx <= pace; dx += 4) {
        const foot = footRect({ x: x + dx, y });
        expect(foot.x + foot.width, h.id).toBeLessThanOrEqual(m.room.walkable.x + m.room.walkable.width);
        for (const d of m.room.decor.filter((k) => k.solid)) expect(intersects(foot, d.rect), `${h.id}: ${d.kind}`).toBe(false);
      }
    }
  });
});

describe('yurish varag‘i', () => {
  const block = (x0: number, x1: number, h = 10, w = 100): Component => {
    const pixels: number[] = [];
    for (let y = 0; y < h; y++) for (let x = x0; x <= x1; x++) pixels.push(y * w + x);
    return { minX: x0, maxX: x1, minY: 0, maxY: h - 1, area: pixels.length, pixels: Int32Array.from(pixels) };
  };

  it('tegib qolgan ikki poza ajratiladi, piksel yo‘qolmaydi', () => {
    // 30–39 va 42–51 figuralar poyabzali (pastki qator) bilan ulangan
    const a = block(30, 39);
    const b = block(42, 51);
    const pixels = [...a.pixels, ...b.pixels, 9 * 100 + 40, 9 * 100 + 41];
    const joined: Component = { minX: 30, maxX: 51, minY: 0, maxY: 9, area: pixels.length, pixels: Int32Array.from(pixels) };
    const parts = splitTouching([block(0, 9), block(14, 23), joined, block(60, 69)], 100, 5);
    expect(parts).toHaveLength(5);
    expect(parts.reduce((n, p) => n + p.area, 0)).toBe(300 + pixels.length);
    expect(Math.max(...parts.map((p) => p.maxX - p.minX + 1))).toBeLessThanOrEqual(12);
  });

  it('bir xil kenglikdagi pozalar bo‘linmaydi', () => {
    expect(splitTouching([block(0, 9), block(14, 23)], 100, 8)).toHaveLength(2);
  });
});

describe('figura hajmi', () => {
  it('chetgacha masofa: chetda 1, o‘rtada eng katta, tashqarida 0', () => {
    const alpha = new Uint8Array(81);
    for (let y = 1; y < 8; y++) for (let x = 1; x < 8; x++) alpha[y * 9 + x] = 255;
    const d = distanceToEdge(alpha, 9, 9);
    expect(d[0]).toBe(0);
    expect(d[9 + 1]).toBe(1);
    expect(Math.max(...d)).toBe(d[4 * 9 + 4]);
  });
});
