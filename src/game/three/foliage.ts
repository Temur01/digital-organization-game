import * as THREE from 'three';
import { cyl, shadowed, std } from './kit';

/** Psevdo-tasodifiy, lekin har safar bir xil: o‘simlik har kirganda bir xil ko‘rinadi */
export function seeded(seed: number): () => number {
  let s = (Math.abs(Math.floor(seed)) * 7919 + 17) % 2147483647 || 1;
  for (let i = 0; i < 3; i++) s = (s * 16807) % 2147483647;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const UP = new THREE.Vector3(0, 1, 0);

/** Barglar yig‘indisi: har bir barg o‘rta tomiri bo‘ylab buklangan va uchi egilgan, tusi biroz farq qiladi */
class Leaves {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];
  private readonly color = new THREE.Color();

  constructor(
    private readonly random: () => number,
    private readonly palette: readonly number[],
  ) {}

  private pick(): THREE.Color {
    const [h, s] = [(this.random() - 0.5) * 0.03, (this.random() - 0.5) * 0.08];
    return this.color.setHex(this.palette[Math.floor(this.random() * this.palette.length)]!).offsetHSL(h, s, (this.random() - 0.5) * 0.09);
  }

  private tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, soft: THREE.Vector3, k: number, shade = 1) {
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    // Ikki tomonlama material normalni o‘rash yo‘nalishiga qarab ag‘daradi: ikkalasi mos bo‘lsin
    const flipped = n.dot(soft) < 0;
    if (flipped) n.negate();
    n.lerp(soft, k).normalize();
    for (const p of flipped ? [a, c, b] : [a, b, c]) {
      this.positions.push(p.x, p.y, p.z);
      this.normals.push(n.x, n.y, n.z);
      this.colors.push(this.color.r * shade, this.color.g * shade, this.color.b * shade);
    }
  }

  /**
   * `dir` — barg yo‘nalishi, `face` — yuzasi qaragan tomon, `droop` — uchining osilishi.
   * `slits` — monstera kesiklari; kichik barglarda 4 uchburchak yetadi.
   */
  leaf(at: THREE.Vector3, dir: THREE.Vector3, face: THREE.Vector3, len: number, wide: number, droop = 0.25, segments = 2, slits = false): void {
    this.pick();
    const d = dir.clone().normalize();
    const side = d.clone().cross(face).normalize();
    const top = side.clone().cross(d).normalize();
    const mid = (t: number) => at.clone().addScaledVector(d, t * len).addScaledVector(top, -droop * len * t * t);
    const edge = (t: number, s: number, cut: number) => {
      const half = wide * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.06)) ** (slits ? 0.5 : 0.9) * cut;
      return mid(t).addScaledVector(side, s * half).addScaledVector(top, half * 0.2).addScaledVector(d, slits ? half * 0.32 : 0);
    };
    // [t, kenglik]: monstera kesiklari tor va o‘rta tomirga yetmaydi
    const outline: [number, number][] = slits
      ? [[0.02, 0.5], [0.1, 0.92], [0.24, 1], [0.3, 0.94], [0.315, 0.42], [0.33, 0.94], [0.45, 1], [0.5, 0.92], [0.515, 0.4], [0.53, 0.92], [0.64, 0.98], [0.68, 0.9], [0.695, 0.42], [0.71, 0.9], [0.85, 0.94]]
      : Array.from({ length: segments - 1 }, (_, i) => [(i + 1) / segments, 1]);
    for (const s of [-1, 1]) {
      const soft = top.clone().addScaledVector(side, -s * 0.25).normalize();
      const shade = s > 0 ? 1 : 0.88;
      let m0 = mid(0);
      let e0 = m0;
      for (const [t, k] of [...outline, null].map((p) => p ?? ([1, 0] as [number, number]))) {
        const m1 = mid(t);
        const e1 = k === 0 ? m1 : edge(t, s, k);
        if (e0 !== m0) this.tri(m0, e0, e1, soft, 0.45, shade);
        else this.tri(m0, e1, m1, soft, 0.45, shade);
        if (e0 !== m0 && e1 !== m1) this.tri(m0, e1, m1, soft, 0.45, shade);
        m0 = m1;
        e0 = e1;
      }
    }
  }

  /** Uzun ensiz barg (o‘tsimon, sansevieriya): asosdan yuqoriga, uchi yonga egiladi */
  blade(at: THREE.Vector3, lean: THREE.Vector3, len: number, wide: number, segments = 3): void {
    this.pick();
    const side = lean.clone().cross(UP);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize();
    const front = side.clone().cross(UP).normalize().negate();
    const mid = (t: number) => at.clone().addScaledVector(UP, len * t * (1 - 0.18 * t)).addScaledVector(lean, len * t * t);
    const half = (t: number) => wide * (t < 0.55 ? 0.75 + t * 0.45 : 1 - ((t - 0.55) / 0.45) ** 1.6);
    for (let i = 0; i < segments; i++) {
      const [t0, t1] = [i / segments, (i + 1) / segments];
      const [a, b] = [mid(t0), mid(t1)];
      const [h0, h1] = [half(t0), half(t1)];
      const l0 = a.clone().addScaledVector(side, -h0);
      const r0 = a.clone().addScaledVector(side, h0);
      const l1 = b.clone().addScaledVector(side, -h1);
      const r1 = b.clone().addScaledVector(side, h1);
      const shade = 0.72 + t1 * 0.34;
      this.tri(l0, r0, r1, front, 0.35, shade);
      if (h1 > 0.001) this.tri(l0, r1, l1, front, 0.35, shade);
    }
  }

  mesh(roughness = 0.62): THREE.Mesh {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    return shadowed(new THREE.Mesh(geo, std(0xffffff, roughness, 0, { side: THREE.DoubleSide, vertexColors: true })));
  }
}

const GREENS = {
  shrub: [0x3f7a45, 0x4f8c50, 0x356a3d, 0x64994f],
  olive: [0x6d8560, 0x83987a, 0x586f4e, 0x94a588],
  monstera: [0x2b6539, 0x347443, 0x235732],
  blade: [0x4d7d4a, 0x6a9350, 0x3b6b42],
  desk: [0x4f8f55, 0x3d7a48, 0x6ba35c],
} as const;

const onSphere = (r: () => number, low: number) => {
  const y = low + (1 - low) * r();
  const a = r() * Math.PI * 2;
  const k = Math.sqrt(Math.max(0, 1 - y * y));
  return new THREE.Vector3(Math.cos(a) * k, y, Math.sin(a) * k);
};

/** Zich buta: barglar ellipsoid bo‘ylab tashqariga qaraydi */
export function shrub(radius: number, height: number, count: number, seed: number, palette: keyof typeof GREENS = 'shrub'): THREE.Mesh {
  const r = seeded(seed);
  const leaves = new Leaves(r, GREENS[palette]);
  for (let i = 0; i < count; i++) {
    const out = onSphere(r, -0.45);
    const depth = 0.55 + r() * 0.4;
    const at = new THREE.Vector3(out.x * radius * depth, height * 0.45 + out.y * height * 0.5 * depth, out.z * radius * depth);
    const dir = out.clone().multiplyScalar(0.75).add(new THREE.Vector3((r() - 0.5) * 0.9, 0.25 + r() * 0.5, (r() - 0.5) * 0.9));
    leaves.leaf(at, dir, out.clone().add(UP), radius * (0.42 + r() * 0.26), radius * (0.13 + r() * 0.06), 0.3);
  }
  return leaves.mesh();
}

/** Yoysimon barglar tutami: stol va tokchadagi kichik gul */
export function tuft(radius: number, seed: number, count = 16): THREE.Mesh {
  const r = seeded(seed);
  const leaves = new Leaves(r, GREENS.desk);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 * 2.4 + r() * 0.5;
    const rise = 0.35 + (i / count) * 1.5;
    const dir = new THREE.Vector3(Math.cos(a), rise, Math.sin(a));
    leaves.leaf(new THREE.Vector3(Math.cos(a) * radius * 0.08, 0, Math.sin(a) * radius * 0.08), dir, new THREE.Vector3(-Math.cos(a) * 0.4, 1, -Math.sin(a) * 0.4), radius * (0.9 + r() * 0.45), radius * 0.2, 0.42, 3);
  }
  return leaves.mesh();
}

/** Sansevieriya va o‘tsimon barglar */
export function blades(height: number, seed: number, count = 11, wide = 0.026): THREE.Mesh {
  const r = seeded(seed);
  const leaves = new Leaves(r, GREENS.blade);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + r();
    const out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    leaves.blade(out.clone().multiplyScalar(0.02 + r() * 0.05), out.multiplyScalar(0.12 + r() * 0.36), height * (0.62 + r() * 0.42), wide * (0.8 + r() * 0.4));
  }
  return leaves.mesh();
}

/** Monstera: egilgan novdalar uchida kesik yirik barglar */
export function monsteraCrown(seed: number): THREE.Group {
  const r = seeded(seed);
  const g = new THREE.Group();
  const leaves = new Leaves(r, GREENS.monstera);
  const stemMat = std(0x54793c, 0.7);
  const count = 12;
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + seed * 0.7;
    const high = i / count;
    const reach = 0.52 - high * 0.3 + r() * 0.1;
    const rise = 0.34 + high * 0.68 + r() * 0.1;
    const out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const tip = out.clone().multiplyScalar(reach).setY(rise);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(out.x * 0.03, 0, out.z * 0.03), out.clone().multiplyScalar(reach * 0.35).setY(rise * 0.85), tip);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.0085, 5), stemMat));
    const dir = out.clone().setY(-0.25 + high * 0.5);
    leaves.leaf(tip, dir, new THREE.Vector3(-out.x * 0.35, 1, -out.z * 0.35 + 0.5), 0.34 + r() * 0.12, 0.17 + r() * 0.04, 0.3, 0, true);
  }
  g.add(leaves.mesh(0.8));
  return shadowed(g);
}

/** Zaytun daraxti: egri tana, shoxlar va mayda ensiz barglar */
export function oliveTree(seed: number): { trunk: THREE.Mesh; crown: THREE.Group } {
  const r = seeded(seed);
  const bark = std(0x7d6a55, 0.95);
  const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.035, 0.3, 0.02), new THREE.Vector3(-0.025, 0.6, -0.01), new THREE.Vector3(0.02, 0.92, 0.01)]);
  const trunk = shadowed(new THREE.Mesh(new THREE.TubeGeometry(path, 12, 0.026, 7), bark));
  const crown = new THREE.Group();
  const leaves = new Leaves(r, GREENS.olive);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4;
    const high = i / 13;
    const reach = (0.34 - Math.abs(high - 0.4) * 0.26) * (0.85 + r() * 0.3);
    const from = new THREE.Vector3(0.02, high * 0.24 - 0.1, 0.01);
    const tip = new THREE.Vector3(Math.cos(a) * reach, 0.12 + high * 0.56, Math.sin(a) * reach);
    const curve = new THREE.QuadraticBezierCurve3(from, new THREE.Vector3(tip.x * 0.4, tip.y * 0.45 + from.y, tip.z * 0.4), tip);
    crown.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 4, 0.008, 4), bark));
    for (let j = 0; j < 30; j++) {
      const t = 0.3 + (j / 30) * 0.7;
      const at = curve.getPoint(t).add(new THREE.Vector3((r() - 0.5) * 0.13, (r() - 0.5) * 0.13, (r() - 0.5) * 0.13));
      const out = at.clone().setY(at.y - 0.25).normalize();
      const dir = out.clone().add(new THREE.Vector3(r() - 0.5, r() * 0.9 - 0.15, r() - 0.5).multiplyScalar(1.3));
      leaves.leaf(at, dir, out.add(UP), 0.095 + r() * 0.04, 0.019 + r() * 0.006, 0.15);
    }
  }
  crown.add(leaves.mesh(0.7));
  return { trunk, crown: shadowed(crown) };
}

/** Yaxlit tuvak: qalin labi va ichkaridagi tuproq bilan */
export function pot(top: number, bottom: number, h: number, color: number, soil = true): THREE.Group {
  const g = new THREE.Group();
  const lip = Math.max(0.006, top * 0.08);
  const outline = [
    [bottom * 0.94, 0],
    [bottom, h * 0.04],
    [top, h * 0.93],
    [top + lip * 0.4, h * 0.95],
    [top + lip * 0.4, h],
    [top - lip, h],
    [top - lip * 1.4, h * 0.88],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(outline, top > 0.12 ? 28 : 14), std(color, 0.78)));
  if (soil) {
    const earth = cyl(top - lip, top - lip, 0.01, std(0x34251a, 1), top > 0.12 ? 20 : 10);
    earth.position.y = h * 0.89;
    g.add(earth);
  }
  return shadowed(g);
}

/** Tuvakdagi kichik o‘simlik */
export function pottedTuft(size: number, seed: number, color = 0xf1ede6): THREE.Group {
  const g = new THREE.Group();
  const vessel = pot(size * 0.55, size * 0.42, size, color);
  const plant = seed % 3 === 0 ? shrub(size * 0.9, size * 1.7, 26, seed, 'desk') : seed % 3 === 1 ? tuft(size * 1.15, seed) : blades(size * 2.3, seed, 9, size * 0.12);
  plant.position.y = size * 0.86;
  g.add(vessel, plant);
  return g;
}
