import { describe, expect, it } from 'vitest';
import { IDLE, WALK } from '../src/game/three/anatomy';
import { distanceToEdge } from '../src/game/three/figure';
import { poseAt, REST, turn } from '../src/game/three/puppet';
import { buildRelief, depthAt, footPlane, idleParts, trimmedGrid, walkParts } from '../src/game/three/relief';
import { applySkin, between, bindSkin } from '../src/game/three/skin';
import type { CharacterId } from '../src/types/models';

const BASES = Object.keys(IDLE) as CharacterId[];

/** 200×400 rasmda oddiy siluet: ustun */
function column() {
  const [w, h] = [200, 400];
  const alpha = new Uint8Array(w * h);
  for (let y = 10; y < 390; y++) for (let x = 50; x < 150; x++) alpha[y * w + x] = 255;
  return { w, h, d: distanceToEdge(alpha, w, h) };
}

describe('gavda hajmi', () => {
  it.each(BASES)('%s — yuz deyarli tekis qoladi, qo‘l gavdadan oldinda', (base) => {
    const s = IDLE[base];
    const parts = idleParts(s);
    const face = depthAt(parts, s.head[0], s.head[1], 0.08) - depthAt(parts, s.head[0] + 0.04, s.head[1], 0.045);
    expect(Math.abs(face)).toBeLessThan(0.02);
    for (const p of [parts, ...WALK[base].map(walkParts)]) for (let y = 0; y <= 1; y += 0.1) for (let x = -0.3; x <= 0.3; x += 0.1) expect(Math.abs(depthAt(p, x, y, 0.05))).toBeLessThan(0.2);
  });

  it('to‘r siluetga qirqiladi va uchburchaklar chegaradan oshmaydi', () => {
    const { w, h, d } = column();
    const relief = buildRelief(idleParts(IDLE.bek), d, w, h);
    const sheet = trimmedGrid(relief, d, w, h, 1 / 50, footPlane(IDLE.bek, [0, 0], 0));
    const full = Math.ceil((w / h) * 50) * 50 * 6;
    expect(sheet.index.length).toBeLessThan(full * 0.75);
    expect(sheet.index.length / 3).toBeLessThan(4000);
    expect([...sheet.points].every(Number.isFinite)).toBe(true);
    expect(Math.max(...sheet.index)).toBeLessThan(sheet.points.length / 3);
  });
});

describe('yurish harakati', () => {
  it.each(BASES)('%s — sakkiz kadr, oyoq 0- va 4-kadrlarda yerga tegadi', (base) => {
    const steps = WALK[base];
    expect(steps).toHaveLength(8);
    const spread = steps.map((s) => Math.abs(s.legs[0][1][0] - s.legs[1][1][0]));
    // Qadam eng keng ochilgan joylar — kontakt kadrlari yonida
    expect(Math.min(spread[0]!, spread[4]!)).toBeGreaterThan(Math.min(...spread) + 0.05);
    // Oldingi oyoq har yarim qadamda almashadi
    expect(Math.sign(steps[0]!.legs[0][1][0] - steps[0]!.legs[1][1][0])).toBe(-Math.sign(steps[4]!.legs[0][1][0] - steps[4]!.legs[1][1][0]));
  });

  it.each(BASES)('%s — o‘z skeletida chizma o‘zgarmaydi, qo‘shnisiga silliq bukiladi', (base) => {
    WALK[base].forEach((from, i) => {
      const to = WALK[base][(i + 1) % 8]!;
      const points = Float32Array.from(from.legs.flat().concat([from.head, from.hip]).flatMap(([x, y]) => [x, y, 0]));
      const skin = bindSkin(points, from);
      const out = new Float32Array(points.length);
      applySkin(points, skin, from, out);
      out.forEach((v, k) => expect(v).toBeCloseTo(points[k]!, 4));
      applySkin(points, skin, between(from, to, 0.5, 0.1), out);
      out.forEach((v, k) => expect(Math.abs(v - points[k]!)).toBeLessThan(0.2));
    });
  });

  it('oyoqlar gavdadan alohida ulush bilan siljiydi', () => {
    const [a, b] = WALK.bek as unknown as [typeof WALK.bek[0], typeof WALK.bek[0]];
    const s = between(a!, b!, 1, 0);
    expect(s.head).toEqual([expect.closeTo(b!.head[0]), expect.closeTo(b!.head[1])]);
    expect(s.legs).toEqual(a!.legs);
  });
});

describe('boshning burilishi', () => {
  it.each(BASES)('%s — oyoqlar joyida, tinch holatda hech narsa siljimaydi', (base) => {
    expect(turn(base, 0.4, 0.3, 0.1, 0.02, REST)).toEqual([0.3, 0.02]);
    expect(turn(base, 0.4, 0.3, 0.95, 0.02, { ...REST, look: 0.5, twist: 0.2 })).toEqual([0.3, 0.02]);
  });

  it('bosh yuz buziladigan darajada burilmaydi', () => {
    for (let t = 0; t < 60; t += 0.1) expect(Math.abs(poseAt(t, 4, { talk: 0, greet: 0, attention: 0 }).look)).toBeLessThan(0.2);
  });
});
