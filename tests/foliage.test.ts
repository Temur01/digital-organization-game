import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { blades, monsteraCrown, oliveTree, shrub, tuft } from '../src/game/three/foliage';

const PLANTS: [string, (seed: number) => THREE.Object3D][] = [
  ['shrub', (s) => shrub(0.3, 0.6, 60, s)],
  ['tuft', (s) => tuft(0.2, s)],
  ['blades', (s) => blades(0.5, s)],
  ['monstera', (s) => monsteraCrown(s)],
  ['olive', (s) => oliveTree(s).crown],
];

const leavesOf = (o: THREE.Object3D) => {
  const found: THREE.BufferGeometry[] = [];
  o.traverse((c) => {
    const mesh = c as THREE.Mesh;
    if (mesh.isMesh && (mesh.material as THREE.MeshStandardMaterial).vertexColors) found.push(mesh.geometry);
  });
  return found;
};

describe('o‘simliklar', () => {
  it.each(PLANTS)('%s — har kirganda bir xil, urug‘ boshqa bo‘lsa boshqacha', (_name, build) => {
    const points = (seed: number) => leavesOf(build(seed)).flatMap((g) => Array.from(g.getAttribute('position').array));
    expect(points(3)).toEqual(points(3));
    expect(points(3)).not.toEqual(points(4));
  });

  it.each(PLANTS)('%s — normal uchburchak o‘rilishiga mos: bargning yarmi qorayib qolmaydi', (_name, build) => {
    for (const geo of leavesOf(build(5))) {
      const p = geo.getAttribute('position');
      const n = geo.getAttribute('normal');
      const v = (i: number) => new THREE.Vector3().fromBufferAttribute(p, i);
      let wrong = 0;
      for (let i = 0; i < p.count; i += 3) {
        const face = v(i + 1).sub(v(i)).cross(v(i + 2).sub(v(i)));
        if (face.dot(new THREE.Vector3().fromBufferAttribute(n, i)) < -1e-9) wrong++;
      }
      expect(wrong).toBe(0);
    }
  });
});
