import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { buildDecor } from '../src/game/three/builders';
import { footprint, SURFACE_Y } from '../src/game/three/kit';
import { MISSION_LIST } from '../src/missions/data';
import type { DecorItem, RoomDefinition } from '../src/types/models';

// jsdom’da kanvas yo‘q: shaklni tekshirish uchun teksturalar kerak emas
vi.mock('../src/game/three/textures', async (original) => {
  const real = await original<Record<string, unknown>>();
  return Object.fromEntries(Object.keys(real).map((k) => [k, () => new THREE.Texture()]));
});

const ROOMS = MISSION_LIST.map((m) => [m.room.id, m.room] as const);
const build = (item: DecorItem, room: RoomDefinition) => {
  const object = buildDecor(item, room, 1)!.object;
  object.updateWorldMatrix(true, true);
  return object;
};
const surfaces = (room: RoomDefinition) => room.decor.filter((d) => d.kind in SURFACE_Y);

describe('jihozlar shakli', () => {
  it.each(ROOMS)('%s — stol va peshtaxta yuzasi obyektlar turadigan balandlikda', (_id, room) => {
    for (const item of surfaces(room)) {
      const f = footprint(item.rect, room);
      const object = build(item, room);
      const y = SURFACE_Y[item.kind as keyof typeof SURFACE_Y];
      // Yuzaning bo‘sh joylarida nur aynan shu balandlikka tushishi kerak
      const hits = [-0.3, -0.1, 0.1, 0.3].flatMap((k) =>
        [-0.35, 0, 0.35].map((n) => {
          const z = item.kind === 'kitchen' ? f.z0 + 0.32 : f.cz + (n * f.d) / 2;
          return new THREE.Raycaster(new THREE.Vector3(f.cx + k * f.w, y + 0.5, z), new THREE.Vector3(0, -1, 0)).intersectObject(object, true)[0]?.point.y ?? 0;
        }),
      );
      expect(hits.filter((h) => Math.abs(h - y) < 0.012).length, item.kind).toBeGreaterThanOrEqual(4);
    }
  });

  it.each(ROOMS)('%s — jihoz polda turadi va to‘qnashuv izidan sezilarli chiqmaydi', (_id, room) => {
    for (const item of room.decor.filter((d) => ['desk', 'table', 'counter', 'sofa', 'planter', 'cabinet', 'turnstile', 'serverRack', 'archiveShelf'].includes(d.kind))) {
      const f = footprint(item.rect, room);
      const b = new THREE.Box3().setFromObject(build(item, room));
      expect(b.min.y, item.kind).toBeCloseTo(0, 1);
      expect(b.min.x, item.kind).toBeGreaterThanOrEqual(f.x0 - 0.08);
      expect(b.max.x, item.kind).toBeLessThanOrEqual(f.x1 + 0.08);
      // Javon va shkaflar devorga taqaladi, chuqurligi izdan biroz katta bo‘lishi mumkin
      if (['desk', 'table', 'counter', 'sofa', 'turnstile'].includes(item.kind)) expect(b.max.z, item.kind).toBeLessThanOrEqual(f.z1 + 0.08);
    }
  });

  it('bir xonadagi ikki stol bir xil shaklda emas, ofislar bir-birining nusxasi emas', () => {
    for (const [id, room] of ROOMS) {
      const styles = room.decor.filter((d) => d.kind === 'desk').map((d) => d.style ?? 'frame');
      expect(new Set(styles).size, id).toBe(styles.length);
    }
    const all = ROOMS.flatMap(([, room]) => room.decor.filter((d) => d.kind === 'desk').map((d) => d.style ?? 'frame'));
    expect(new Set(all).size).toBeGreaterThanOrEqual(6);
  });
});
