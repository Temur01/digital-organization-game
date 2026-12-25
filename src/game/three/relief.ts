import type { Skeleton, Stance, WalkPose, XY } from './anatomy';

/**
 * Tekis rasmdan gavda hajmi: siluet «shishiriladi», bo‘g‘imlar bo‘yicha bosh, gavda, qo‘l va oyoqlar
 * o‘z chuqurligiga joylanadi. Birlik — figura balandligi; z kameraga qarab o‘sadi. Sof funksiyalar: DOM ham, Three.js ham yo‘q.
 */
interface Part {
  a: XY;
  b: XY;
  ra: number;
  rb: number;
  /** O‘q chuqurligi boshida va oxirida */
  za: number;
  zb: number;
  /** Kesim qalinligi: 1 — aylana, 0.6 — yassiroq */
  squash: number;
}

const NEAR = 0.02;

function limbs(s: Skeleton, legZ: readonly [number, number], toeZ: number, armZ: readonly [XY, XY]): Part[] {
  const parts: Part[] = [];
  s.legs.forEach(([knee, ankle, toe], i) => {
    const z = legZ[i]!;
    const hip: XY = [s.hip[0] * 0.6 + knee[0] * 0.4, s.hip[1] + 0.03];
    parts.push({ a: hip, b: knee, ra: 0.062, rb: 0.05, za: z * 0.6, zb: z, squash: 0.75 });
    parts.push({ a: knee, b: ankle, ra: 0.05, rb: 0.046, za: z, zb: z, squash: 0.75 });
    parts.push({ a: ankle, b: toe, ra: 0.036, rb: 0.026, za: z, zb: z + toeZ, squash: 0.95 });
  });
  s.arms.forEach((arm, i) => {
    if (!arm) return;
    const [elbow, hand] = arm;
    const [ze, zh] = armZ[i]!;
    parts.push({ a: s.shoulders[i]!, b: elbow, ra: 0.046, rb: 0.036, za: ze * 0.4, zb: ze, squash: 0.85 });
    // Kaft o‘qi barmoqlargacha uzayadi — bilakda «bo‘rtiq» qolmaydi
    const tip: XY = [hand[0] + (hand[0] - elbow[0]) * 0.3, hand[1] + (hand[1] - elbow[1]) * 0.3];
    parts.push({ a: elbow, b: tip, ra: 0.042, rb: 0.05, za: ze, zb: ze + (zh - ze) * 1.2, squash: 0.5 });
  });
  return parts;
}

function trunk(s: Skeleton, half: number): Part[] {
  const chest: XY = [s.neck[0] + (s.hip[0] - s.neck[0]) * 0.32, s.neck[1] + (s.hip[1] - s.neck[1]) * 0.36];
  return [
    // Yuz chizilganidek qolishi muhim: bosh kameraga qiya tekislikda yotadi, hajmi esa sayoz va asosan chetlarida
    { a: [s.head[0], s.head[1] - 0.06], b: [s.head[0], s.head[1] + 0.05], ra: 0.09, rb: 0.075, za: -0.028, zb: 0.021, squash: 0.22 },
    { a: [s.neck[0] + 0.01, s.neck[1] - 0.03], b: [s.neck[0], s.neck[1] + 0.03], ra: 0.036, rb: 0.045, za: -0.006, zb: -0.004, squash: 0.9 },
    { a: chest, b: s.hip, ra: half, rb: half * 0.92, za: 0, zb: 0, squash: 0.72 },
  ];
}

export function idleParts(s: Stance): Part[] {
  return [...trunk(s, 0.098), ...limbs(s, IDLE_LEGS, IDLE_TOE, s.armDepth)];
}

const walkLegs = (s: WalkPose): [number, number] => (s.nearLeg === 0 ? [NEAR, -NEAR] : [-NEAR, NEAR]);
export const IDLE_LEGS = [0.004, 0] as const;
export const IDLE_TOE = 0.03;

export function walkParts(s: WalkPose): Part[] {
  const arms: [XY, XY] = [[-0.03, -0.03], [-0.03, -0.03]];
  arms[s.nearArm] = [0.05, 0.05];
  return [...trunk(s, 0.085), ...limbs(s, walkLegs(s), 0, arms)];
}

/** Yumshoq maksimum: qismlar bir-biriga keskin zinasiz tutashadi */
const smax = (a: number, b: number, k: number) => {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.max(a, b) + h * h * k * 0.25;
};

/** Chetda nol, ichkarida 1: qiyalik chekli, shuning uchun siyrak to‘rda ham chet tishli chiqmaydi */
const round = (d: number, r: number) => {
  const k = 1 - Math.min(1, d / r);
  return 1 - k * k;
};

/** Nuqtadagi balandlik, `edge` — siluet chetigacha masofa (tashqarida 0) */
export function depthAt(parts: readonly Part[], x: number, y: number, edge: number): number {
  let bulge = round(edge, 0.05) * 0.022;
  let offset = 0;
  let sum = 0;
  for (const p of parts) {
    const dx = p.b[0] - p.a[0];
    const dy = p.b[1] - p.a[1];
    const t = Math.min(1, Math.max(0, ((x - p.a[0]) * dx + (y - p.a[1]) * dy) / (dx * dx + dy * dy)));
    const r = p.ra + (p.rb - p.ra) * t;
    const gap = Math.hypot(x - p.a[0] - dx * t, y - p.a[1] - dy * t);
    // O‘q chuqurligi siluetdan tashqarida ham davom etadi: chet nuqtalar qo‘shnisidan uzilib qolmaydi
    const w = 1 / (Math.max(0, gap - r * 0.85) + 0.006) ** 4;
    offset += w * (p.za + (p.zb - p.za) * t);
    sum += w;
    if (gap < r) bulge = smax(bulge, (1 - (gap / r) ** 2) * r * p.squash, 0.012);
  }
  const z = offset / sum + bulge * round(edge, 0.032);
  // Yuz (qoshdan iyakkacha) bitta tekislikda: bo‘yin va soch chuqurligi og‘iz bilan ko‘zni qiyshaytirmaydi
  const head = parts[0]!;
  const along = (y - head.a[1]) / (head.b[1] - head.a[1]);
  const middle = (head.a[1] + head.b[1]) / 2 + 0.012;
  const k = Math.min(1, Math.max(0, (1.25 - Math.hypot((x - head.a[0]) / 0.075, (y - middle) / 0.085)) / 0.45));
  const plane = head.za + (head.zb - head.za) * along + 0.012;
  return z + (plane - z) * k * k * (3 - 2 * k);
}

export interface Relief {
  /** Balandlik xaritasi (rasmdan ikki baravar kichik) */
  w: number;
  h: number;
  z: Float32Array;
}

export function buildRelief(parts: readonly Part[], distance: Float32Array, w: number, h: number): Relief {
  const rw = Math.ceil(w / 2);
  const rh = Math.ceil(h / 2);
  const z = new Float32Array(rw * rh);
  for (let y = 0; y < rh; y++)
    for (let x = 0; x < rw; x++) {
      const d = distance[Math.min(h - 1, y * 2) * w + Math.min(w - 1, x * 2)]!;
      z[y * rw + x] = depthAt(parts, (x * 2 - w / 2) / h, (y * 2) / h, d / h);
    }
  return { w: rw, h: rh, z };
}

export function sampleRelief(r: Relief, u: number, v: number): number {
  const fx = Math.min(r.w - 1.001, Math.max(0, u * r.w - 0.5));
  const fy = Math.min(r.h - 1.001, Math.max(0, v * r.h - 0.5));
  const x = Math.floor(fx);
  const y = Math.floor(fy);
  const i = y * r.w + x;
  const a = r.z[i]! + (r.z[i + 1]! - r.z[i]!) * (fx - x);
  const b = r.z[i + r.w]! + (r.z[i + r.w + 1]! - r.z[i + r.w]!) * (fx - x);
  return a + (b - a) * (fy - y);
}

export interface Sheet {
  /** x, y, z uchliklari: x — o‘rtadan, y — tepadan pastga */
  points: Float32Array;
  uv: Float32Array;
  index: Uint16Array;
}

const along = (x: number, y: number, a: XY, b: XY) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
};

/** Oyoq kafti — tovon, to‘piq va uchidan iborat uchburchak; undan tashqaridagi masofa */
export function footGap(x: number, y: number, ankle: XY, toe: XY): number {
  const heel: XY = [ankle[0] - (toe[1] - ankle[1]) * 0.5, ankle[1] + (toe[0] - ankle[0]) * 0.5];
  return Math.min(along(x, y, ankle, heel), along(x, y, heel, toe), along(x, y, ankle, toe)) - 0.024;
}

type FootPlane = (x: number, y: number, z: number) => number;

/** Poyabzal mayda: bo‘rtma to‘rda g‘ijimlanib qoladi, shuning uchun u tovondan uchigacha qiya tekislikda yotadi */
export function footPlane(s: Skeleton, legZ: readonly [number, number], toeZ: number): FootPlane {
  return (x, y, z) => {
    const near = s.legs
      .map(([, ankle, toe], i) => {
        const dx = toe[0] - ankle[0];
        const dy = toe[1] - ankle[1];
        const t = Math.min(1.2, Math.max(-0.2, ((x - ankle[0]) * dx + (y - ankle[1]) * dy) / (dx * dx + dy * dy)));
        return { gap: Math.hypot(x - ankle[0] - dx * t, y - ankle[1] - dy * t), below: y - ankle[1], plane: legZ[i]! + 0.012 + toeZ * t };
      })
      .sort((a, b) => a.gap - b.gap)[0]!;
    const k = Math.min(1, Math.max(0, near.below / 0.03 + 0.4)) * Math.min(1, Math.max(0, (0.09 - near.gap) / 0.03));
    return z + (near.plane - z) * k * k * (3 - 2 * k);
  };
}

/** Siluetga qirqilgan to‘r: bo‘sh kataklar umuman chizilmaydi */
export function trimmedGrid(relief: Relief, distance: Float32Array, w: number, h: number, cell: number, feet: FootPlane): Sheet {
  const step = cell * h;
  const cols = Math.ceil(w / step);
  const rows = Math.ceil(h / step);
  const used = new Uint8Array(cols * rows);
  for (let y = 0; y < h; y++) {
    const row = Math.min(rows - 1, Math.floor(y / step)) * cols;
    for (let x = 0; x < w; x++) if (distance[y * w + x]! > 0) used[row + Math.min(cols - 1, Math.floor(x / step))] = 1;
  }
  // Siluet katak chegarasiga tegib tursa, yumshoq chet qo‘shni katakda qoladi
  const spread = new Uint8Array(used);
  const near = Math.max(2, step * 0.2);
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      if (used[row * cols + col]) continue;
      const x0 = Math.max(0, Math.floor(col * step - near));
      const x1 = Math.min(w - 1, Math.ceil((col + 1) * step + near));
      const y0 = Math.max(0, Math.floor(row * step - near));
      const y1 = Math.min(h - 1, Math.ceil((row + 1) * step + near));
      search: for (let y = y0; y <= y1; y += 2)
        for (let x = x0; x <= x1; x += 2)
          if (distance[y * w + x]! > 0) {
            spread[row * cols + col] = 1;
            break search;
          }
    }
  const ids = new Int32Array((cols + 1) * (rows + 1)).fill(-1);
  const points: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const vertex = (col: number, row: number) => {
    const key = row * (cols + 1) + col;
    if (ids[key]! >= 0) return ids[key]!;
    const u = Math.min(1, (col * step) / w);
    const v = Math.min(1, (row * step) / h);
    const x = (u * w - w / 2) / h;
    ids[key] = uv.length / 2;
    points.push(x, v, feet(x, v, sampleRelief(relief, u, v)));
    uv.push(u, 1 - v);
    return ids[key]!;
  };
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      if (!spread[row * cols + col]) continue;
      const a = vertex(col, row);
      const b = vertex(col, row + 1);
      const c = vertex(col + 1, row + 1);
      const d = vertex(col + 1, row);
      index.push(a, b, d, b, c, d);
    }
  return { points: Float32Array.from(points), uv: Float32Array.from(uv), index: Uint16Array.from(index) };
}
