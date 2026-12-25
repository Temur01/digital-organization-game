import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildCreature, SPECIES, type Mood } from '../src/game/three/creatures';

const pose = (root: THREE.Object3D) => {
  const out: number[] = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => out.push(...o.matrixWorld.elements));
  return out;
};

describe.each(SPECIES)('virus jonzoti: %s', (species) => {
  it('o‘lchami boshqalarga yaqin va markazda', () => {
    const { group } = buildCreature(species);
    const box = new THREE.Box3().setFromObject(group);
    const size = box.getSize(new THREE.Vector3());
    expect(size.y).toBeGreaterThan(0.5);
    expect(Math.max(size.x, size.y)).toBeLessThan(1.6);
    expect(box.getCenter(new THREE.Vector3()).length()).toBeLessThan(0.6);
  });

  it('harakatlanadi, kayfiyatga qarab o‘zgaradi, vaqt to‘xtasa — qotadi', () => {
    const c = buildCreature(species);
    const at = (t: number, mood: Mood) => {
      c.update(t, mood);
      return pose(c.group);
    };
    const idle = at(1, 'idle');
    expect(idle.every(Number.isFinite)).toBe(true);
    expect(at(1.3, 'idle')).not.toEqual(idle);
    expect(at(1, 'idle')).toEqual(idle);
    expect(at(1, 'laugh')).not.toEqual(idle);
    expect(at(1, 'hurt')).not.toEqual(at(1, 'laugh'));
  });
});
