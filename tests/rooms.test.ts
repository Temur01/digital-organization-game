import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FOOT, footRect, intersects } from '../src/game/three/space';
import { MISSION_LIST } from '../src/missions/data';
import type { DecorKind, Rect } from '../src/types/models';

const ROOMS = MISSION_LIST.map((m) => [m.room.id, m] as const);
/** Devorga osiladigan va bir-birini yopmasligi kerak bo‘lgan narsalar */
const WALL_ITEMS: DecorKind[] = ['window', 'wallArt', 'clock', 'tv', 'floatingShelf', 'mossWall', 'corkBoard', 'glassWall'];

describe('xonalar dizayni', () => {
  it.each(ROOMS)('%s — nomi, ikkala yon devori va kamida 10 ta jihozi bor', (_id, m) => {
    expect(m.room.sign?.length).toBeGreaterThan(3);
    expect(new Set(m.room.sides?.map((s) => s.side))).toEqual(new Set(['left', 'right']));
    expect(m.room.decor.length).toBeGreaterThanOrEqual(10);
  });

  it.each(ROOMS)('%s — jihozlar sahna ichida, qattiq jihozlar ustma-ust emas', (_id, m) => {
    const solids = m.room.decor.filter((d) => d.solid);
    for (const { kind, rect } of m.room.decor) {
      expect(rect.x, kind).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width, kind).toBeLessThanOrEqual(960);
      expect(rect.y + rect.height, kind).toBeLessThanOrEqual(540);
    }
    solids.forEach((a, i) => solids.slice(i + 1).forEach((b) => expect(intersects(a.rect, b.rect), `${a.kind} × ${b.kind}`).toBe(false)));
  });

  it.each(ROOMS)('%s — qahramon bo‘sh joyda paydo bo‘ladi va obyekt oldida turadi', (_id, m) => {
    const solids = m.room.decor.filter((d) => d.solid).map((d) => d.rect);
    for (const p of [m.room.spawn, ...m.hotspots.map((h) => h.interactPoint)]) expect(solids.some((r) => intersects(footRect(p), r)), JSON.stringify(p)).toBe(false);
    expect(FOOT.w).toBeGreaterThan(0);
  });

  it.each(ROOMS)('%s — devordagi narsalar bir-birini va plakatlarni yopmaydi', (_id, m) => {
    const items: { name: string; rect: Rect }[] = [
      ...m.room.decor.filter((d) => WALL_ITEMS.includes(d.kind)).map((d) => ({ name: d.kind, rect: d.rect })),
      ...m.hotspots.filter((h) => h.kind === 'poster' || h.kind === 'door' || h.kind === 'qr').map((h) => ({ name: h.id, rect: h.bounds })),
    ];
    items.forEach((a, i) => items.slice(i + 1).forEach((b) => expect(intersects(a.rect, b.rect), `${a.name} × ${b.name}`).toBe(false)));
  });

  it('pardalar har doim derazada', () => {
    for (const [, m] of ROOMS)
      for (const c of m.room.decor.filter((d) => d.kind === 'curtains')) expect(m.room.decor.some((d) => d.kind === 'window' && intersects(d.rect, c.rect)), m.room.id).toBe(true);
  });
});

describe('yuklanish byudjeti', () => {
  const dir = 'src/assets/characters';

  it('o‘yin faqat siqilgan rasmlarni ishlatadi', () => {
    const source = readFileSync('src/content/characters.ts', 'utf8');
    expect(source).not.toMatch(/\.png'/);
  });

  it('qahramon rasmlari: har biri 400 KB dan, jami 1,6 MB dan kam', () => {
    const sizes = readdirSync(dir)
      .filter((f) => f.endsWith('.webp'))
      .map((f) => statSync(`${dir}/${f}`).size);
    expect(sizes).toHaveLength(8);
    expect(Math.max(...sizes)).toBeLessThan(400 * 1024);
    expect(sizes.reduce((a, b) => a + b, 0)).toBeLessThan(1.6 * 1024 * 1024);
  });

  it('fayl nomlari Windows’da ham ishlaydi (aux, con, nul… band qilingan)', () => {
    const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [e.name]));
    for (const name of [...walk('src'), ...walk('tests')]) expect(name).not.toMatch(/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i);
  });
});
