import type { CharacterId } from '../../types/models';
import { ANCHORS } from '../wardrobe';

/** Bir lahzalik holat. Burchaklar radianda. */
export interface Pose {
  /** Nafas: ko‘krak kengayishi, 0–1 */
  breath: number;
  headTilt: number;
  /** Bosh oldinga-orqaga (balandlikka nisbatan) */
  nod: number;
  /** Bilakning tirsak atrofida burilishi */
  arm: number;
  /** Gavdaning yon tomonga og‘ishi */
  sway: number;
  /** Boshning yon tomonga burilishi */
  look: number;
  /** Yelkalarning belga nisbatan burilishi */
  twist: number;
  /** Og‘irlik bir oyoqdan ikkinchisiga: bel siljiydi, oyoqlar joyida */
  shift: number;
}

export const REST: Pose = { breath: 0, headTilt: 0, nod: 0, arm: 0, sway: 0, look: 0, twist: 0, shift: 0 };

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function rotate(x: number, y: number, px: number, py: number, angle: number): [number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const dx = x - px;
  const dy = y - py;
  return [px + dx * c - dy * s, py + dx * s + dy * c];
}

/**
 * Tekis rasmni «qo‘g‘irchoq»dek bukadi. (u, v) — rasmdagi nuqta (chap-yuqori burchakdan 0–1), `aspect` = eni / bo‘yi.
 * Oyoqlar joyidan siljimaydi; bosh bo‘yin, bilak tirsak atrofida silliq buriladi.
 */
export function warp(base: CharacterId, aspect: number, u: number, v: number, pose: Pose): [number, number] {
  const a = ANCHORS[base];
  let x = u * aspect;
  let y = v;

  const { elbow, hand, strength } = a.arm;
  if (strength > 0 && pose.arm !== 0) {
    const [ex, ey] = [elbow[0] * aspect, elbow[1]];
    const [hx, hy] = [hand[0] * aspect, hand[1]];
    const length = Math.hypot(hx - ex, hy - ey);
    const [dx, dy] = [(hx - ex) / length, (hy - ey) / length];
    // Bilak o‘qi bo‘ylab va undan uzoqlik bo‘yicha ta’sir
    const along = ((x - ex) * dx + (y - ey) * dy) / length;
    const across = Math.abs((x - ex) * -dy + (y - ey) * dx);
    const weight = smooth(-0.05, 0.45, along) * (1 - smooth(1.7, 2.1, along)) * (1 - smooth(0.045, 0.085, across));
    if (weight > 0) [x, y] = rotate(x, y, ex, ey, pose.arm * strength * weight);
  }

  const headWeight = 1 - smooth(a.neck[1] - 0.035, a.neck[1] + 0.03, v);
  if (headWeight > 0) {
    [x, y] = rotate(x, y, a.neck[0] * aspect, a.neck[1], pose.headTilt * headWeight);
    y += pose.nod * headWeight;
  }

  // Nafas: yelkalar biroz ko‘tariladi, ko‘krak kengayadi
  const chest = smooth(0.52, 0.3, v);
  y -= pose.breath * 0.006 * chest;
  const middle = 0.5 * aspect;
  x += (x - middle) * pose.breath * 0.012 * smooth(0.5, 0.33, v) * smooth(0.18, 0.26, v);
  x += pose.sway * smooth(1, 0.15, v) + pose.shift * smooth(0.95, 0.5, v) * smooth(0.15, 0.45, v);
  return [x, y];
}

/** Chuqurlik bo‘yicha burilishlar: bosh bo‘yin o‘qi, yelkalar bel o‘qi atrofida. `x` — `warp` natijasi. */
export function turn(base: CharacterId, aspect: number, x: number, v: number, z: number, pose: Pose): [number, number] {
  const a = ANCHORS[base];
  const head = 1 - smooth(a.neck[1] - 0.03, a.neck[1] + 0.03, v);
  const angle = pose.look * head + pose.twist * smooth(0.52, 0.28, v);
  if (angle === 0) return [x, z];
  const axis = a.neck[0] * aspect;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [axis + (x - axis) * c + z * s, z * c - (x - axis) * s];
}

export interface Mood {
  /** 0–1: gapirayotgani */
  talk: number;
  /** 0–1: salomlashish yoki quvonch */
  greet: number;
  /** 0–1: suhbatdoshni tinglash, e’tibor */
  attention: number;
}

/** Vaqt va kayfiyatdan holat. `seed` — har bir odamning o‘z ritmi. */
export function poseAt(t: number, seed: number, mood: Mood): Pose {
  const idle = 1 - Math.max(mood.talk, mood.greet);
  // Har ~7 soniyada bir qisqa imo-ishora va atrofga qarash
  const cycle = (t + seed * 2.7) % 7;
  const gesture = Math.sin(smooth(4.6, 6.4, cycle) * Math.PI) * idle * (1 - mood.attention * 0.6);
  const look = Math.sin(smooth(1.2, 4, cycle) * Math.PI) * (Math.floor((t + seed * 2.7) / 7) % 2 ? 1 : -1);
  return {
    breath: Math.sin(t * 1.9 + seed) * 0.5 + 0.5,
    headTilt: look * 0.045 * idle * (1 - mood.attention) + Math.sin(t * 2.9 + seed) * 0.05 * mood.talk + Math.sin(t * 5) * 0.03 * mood.greet + mood.attention * idle * 0.03,
    nod: Math.sin(t * 5.6 + seed) * 0.0035 * mood.talk + Math.max(0, Math.sin(t * 2.1 + seed)) * 0.003 * mood.attention * idle,
    arm: gesture * 0.16 + (Math.sin(t * 4.3 + seed) * 0.17 + Math.sin(t * 2.6) * 0.09) * mood.talk + Math.sin(t * 12) * 0.24 * mood.greet,
    sway: Math.sin(t * 0.75 + seed) * 0.006,
    look: look * 0.16 * idle * (1 - mood.attention * 0.8) + Math.sin(t * 1.7 + seed) * 0.07 * mood.talk,
    twist: look * 0.06 * idle + Math.sin(t * 2.6 + seed) * 0.05 * mood.talk,
    shift: Math.sin(t * 0.42 + seed) * 0.006,
  };
}

/** Ko‘z yumish: har 3–5 soniyada, 0.13 s; ba’zan ikki marta */
export function isBlinking(t: number, seed: number): boolean {
  const period = 3.4 + (seed % 5) * 0.4;
  const k = (t + seed * 1.3) % period;
  const twice = Math.floor((t + seed * 1.3) / period) % 3 === 0;
  return k < 0.13 || (twice && k > 0.26 && k < 0.37);
}
