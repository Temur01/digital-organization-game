import type { Skeleton, XY } from './anatomy';
import { footGap } from './relief';

/** Bo‘g‘imlar bo‘yicha silliq bukish: qo‘shni yurish kadrlari orasidagi holatlar shu yerda hosil bo‘ladi. */
interface Bone {
  a: XY;
  b: XY;
  r: number;
  foot?: boolean;
}

const HEAD_LENGTH = 0.1;

/** Suyaklar tartibi doimiy: gavda, bosh, 2 × (son, boldir, kaft), 2 × (yelka, bilak) */
export function bones(s: Skeleton): (Bone | null)[] {
  const out: (Bone | null)[] = [
    { a: s.neck, b: s.hip, r: 0.085 },
    { a: s.neck, b: [s.head[0], s.neck[1] - HEAD_LENGTH], r: 0.09 },
  ];
  for (const [knee, ankle, toe] of s.legs) out.push({ a: s.hip, b: knee, r: 0.05 }, { a: knee, b: ankle, r: 0.045 }, { a: ankle, b: toe, r: 0, foot: true });
  s.arms.forEach((arm, i) => {
    if (arm) out.push({ a: s.shoulders[i]!, b: arm[0], r: 0.035 }, { a: arm[0], b: arm[1], r: 0.03 });
    else out.push(null, null);
  });
  return out;
}

const lerp = (a: XY, b: XY, t: number): XY => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Ikki holat orasidagi skelet; oyoqlar o‘z ulushi bilan (`legs`) siljiydi. Biror qo‘l ko‘rinmasa, u `a` dagi holatida qoladi. */
export function between(a: Skeleton, b: Skeleton, t: number, legs = t): Skeleton {
  const leg = (i: 0 | 1) => a.legs[i].map((p, k) => lerp(p, b.legs[i][k]!, legs)) as unknown as Skeleton['legs'][0];
  const front = b.arms[0];
  const back = b.arms[1];
  return {
    head: lerp(a.head, b.head, t),
    neck: lerp(a.neck, b.neck, t),
    hip: lerp(a.hip, b.hip, t),
    legs: [leg(0), leg(1)],
    arms: [
      [lerp(a.arms[0][0], front[0], t), lerp(a.arms[0][1], front[1], t)],
      a.arms[1] && back ? [lerp(a.arms[1][0], back[0], t), lerp(a.arms[1][1], back[1], t)] : a.arms[1],
    ],
    shoulders: [lerp(a.shoulders[0], b.shoulders[0], t), lerp(a.shoulders[1], b.shoulders[1], t)],
  };
}

const PER_VERTEX = 3;
const FALLOFF = 0.05;

export interface Skin {
  bones: (Bone | null)[];
  index: Uint8Array;
  weight: Float32Array;
}

/** Har nuqta uchun eng yaqin uch suyak */
export function bindSkin(points: Float32Array, rest: Skeleton): Skin {
  const list = bones(rest);
  const count = points.length / 3;
  const index = new Uint8Array(count * PER_VERTEX);
  const weight = new Float32Array(count * PER_VERTEX);
  for (let i = 0; i < count; i++) {
    const x = points[i * 3]!;
    const y = points[i * 3 + 1]!;
    const near = list
      .map((bone, k) => {
        if (!bone) return { k, gap: Infinity };
        if (bone.foot) return { k, gap: Math.max(0, footGap(x, y, bone.a, bone.b)) };
        const dx = bone.b[0] - bone.a[0];
        const dy = bone.b[1] - bone.a[1];
        const t = Math.min(1, Math.max(0, ((x - bone.a[0]) * dx + (y - bone.a[1]) * dy) / (dx * dx + dy * dy || 1e-6)));
        return { k, gap: Math.max(0, Math.hypot(x - bone.a[0] - dx * t, y - bone.a[1] - dy * t) - bone.r) };
      })
      .sort((a, b) => a.gap - b.gap)
      .slice(0, PER_VERTEX);
    const first = near[0]!.gap;
    let sum = 0;
    near.forEach((n, j) => {
      const w = Number.isFinite(n.gap) ? Math.max(0, 1 - (n.gap - first) / FALLOFF) ** 2 : 0;
      index[i * PER_VERTEX + j] = n.k;
      weight[i * PER_VERTEX + j] = w;
      sum += w;
    });
    for (let j = 0; j < PER_VERTEX; j++) weight[i * PER_VERTEX + j]! /= sum;
  }
  return { bones: list, index, weight };
}

/** Nuqtalarni yangi skeletga ko‘chiradi (faqat x, y); natija `out` ga (x, y, z) yoziladi */
export function applySkin(points: Float32Array, skin: Skin, pose: Skeleton, out: Float32Array): void {
  const target = bones(pose);
  // Har suyak uchun 2×3 matritsa: burilish va uzunasiga cho‘zilish
  const m = new Float32Array(target.length * 6);
  target.forEach((to, k) => {
    const from = skin.bones[k];
    if (!from || !to) {
      m.set([1, 0, 0, 1, 0, 0], k * 6);
      return;
    }
    const fl = Math.hypot(from.b[0] - from.a[0], from.b[1] - from.a[1]) || 1e-6;
    const tl = Math.hypot(to.b[0] - to.a[0], to.b[1] - to.a[1]) || 1e-6;
    const [fx, fy] = [(from.b[0] - from.a[0]) / fl, (from.b[1] - from.a[1]) / fl];
    const [tx, ty] = [(to.b[0] - to.a[0]) / tl, (to.b[1] - to.a[1]) / tl];
    const s = tl / fl;
    const a = tx * s * fx + ty * fy;
    const b = tx * s * fy - ty * fx;
    const c = ty * s * fx - tx * fy;
    const d = ty * s * fy + tx * fx;
    m.set([a, b, c, d, to.a[0] - a * from.a[0] - b * from.a[1], to.a[1] - c * from.a[0] - d * from.a[1]], k * 6);
  });
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i]!;
    const y = points[i + 1]!;
    let ox = 0;
    let oy = 0;
    for (let j = 0; j < PER_VERTEX; j++) {
      const w = skin.weight[i + j]!;
      if (w === 0) continue;
      const k = skin.index[i + j]! * 6;
      ox += w * (m[k]! * x + m[k + 1]! * y + m[k + 4]!);
      oy += w * (m[k + 2]! * x + m[k + 3]! * y + m[k + 5]!);
    }
    out[i] = ox;
    out[i + 1] = oy;
    out[i + 2] = points[i + 2]!;
  }
}
