import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../src/content/characters';
import { castHotspots } from '../src/game/cast';
import { box, mergeStatic, std } from '../src/game/three/kit';
import { MISSION_LIST } from '../src/missions/data';

const meshes = (o: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  o.traverse((c) => (c as THREE.Mesh).isMesh && out.push(c as THREE.Mesh));
  return out;
};

describe('mergeStatic', () => {
  it('oddiy qismlarni birlashtiradi, joylashuv o‘zgarmaydi', () => {
    const root = new THREE.Group();
    root.position.set(3, 0, 0);
    for (let i = 0; i < 5; i++) {
      const m = box(1, 1, 1, std(0xff0000 + i), 0);
      m.position.x = i * 2;
      root.add(m);
    }
    const before = new THREE.Box3().setFromObject(root);
    mergeStatic(root);
    expect(meshes(root)).toHaveLength(1);
    const after = new THREE.Box3().setFromObject(root);
    expect(after.min.distanceTo(before.min)).toBeLessThan(1e-4);
    expect(after.max.distanceTo(before.max)).toBeLessThan(1e-4);
  });

  it('shaffof va nurlanuvchi yuzalar hamda chiroqlar saqlanadi', () => {
    const root = new THREE.Group();
    const glass = box(1, 1, 1, std(0xffffff, 0.1, 0, { transparent: true, opacity: 0.4 }), 0);
    const lamp = box(1, 1, 1, std(0xffffff, 0.1, 0, { emissive: 0xffddaa }), 0);
    const light = new THREE.PointLight();
    root.add(glass, lamp, light, box(1, 1, 1, std(1), 0), box(1, 1, 1, std(2), 0));
    mergeStatic(root);
    expect(root.children).toEqual(expect.arrayContaining([glass, lamp, light]));
    expect(meshes(root)).toHaveLength(3);
  });
});

describe('castHotspots', () => {
  it.each(Object.values(CHARACTERS).map((c) => [c.id, c] as const))('%s hech bir missiyada o‘z «egizagi»ni uchratmaydi', (_id, player) => {
    for (const m of MISSION_LIST) for (const h of castHotspots(m.hotspots, player.art)) expect(h.npc?.art).not.toBe(player.art);
  });
});
