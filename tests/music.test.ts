import { describe, expect, it } from 'vitest';
import { MUSIC, musicForRoom } from '../src/game/audio/audioConfig';
import type { MusicId } from '../src/game/audio/audioTypes';
import { BARS_PER_CYCLE, barSeconds, composeBar } from '../src/game/audio/music';
import { MISSION_LIST } from '../src/missions/data';

const IDS = Object.keys(MUSIC) as MusicId[];
const cycle = (id: MusicId, k = 0) => Array.from({ length: BARS_PER_CYCLE }, (_, n) => composeBar(id, k * BARS_PER_CYCLE + n));

describe('fon musiqasi', () => {
  it.each(IDS)('%s — notalar chegarada, taktdan chiqib ketmaydi, bir xil takt bir xil', (id) => {
    expect(barSeconds(id)).toBeGreaterThan(1.5);
    for (const [n, bar] of cycle(id).entries()) {
      expect(composeBar(id, n)).toEqual(bar);
      expect(bar.length).toBeGreaterThan(0);
      expect(bar.length).toBeLessThan(45);
      for (const e of bar) {
        expect(e.beat).toBeGreaterThanOrEqual(0);
        expect(e.beat).toBeLessThan(4.2);
        expect(e.vel).toBeGreaterThan(0);
        expect(e.vel).toBeLessThanOrEqual(1);
        expect(Math.abs(e.pan)).toBeLessThanOrEqual(1);
        if (e.midi) expect(e.midi).toBeGreaterThanOrEqual(24);
        expect(e.midi).toBeLessThanOrEqual(92);
      }
    }
  });

  it.each(IDS)('%s — keyingi aylanishda kuy yangilanadi', (id) => {
    expect(cycle(id, 1)).not.toEqual(cycle(id, 0));
  });

  it('har bir trekda sokin va to‘liq qismlar almashadi', () => {
    for (const id of IDS) {
      const sizes = cycle(id).map((b) => b.length);
      expect(Math.max(...sizes)).toBeGreaterThan(Math.min(...sizes));
    }
  });

  it('xonalar o‘z kayfiyatidagi musiqani oladi', () => {
    const byId = Object.fromEntries(MISSION_LIST.map((m) => [m.room.id, musicForRoom(m.room)]));
    expect(byId).toMatchObject({ office: 'gameplay', 'office-night': 'night', server: 'tense', cafe: 'cafe', home: 'home', station: 'travel' });
    expect(new Set(Object.values(byId)).size).toBeGreaterThanOrEqual(6);
  });
});
