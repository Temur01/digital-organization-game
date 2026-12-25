import { CHARACTERS } from '../content/characters';
import type { CharacterId, Outfit } from '../types/models';
import { cleanSingle, extractFrames, loadImage, type Frame } from './three/spriteSheet';

/**
 * Hamkasblar «garderobi»: to‘rtta asosiy rasm ish vaqtida qayta bo‘yaladi va aksessuar oladi.
 * Asl fayllar o‘zgarmaydi; kiyim soyalari va chiziqlari saqlanadi.
 */
export type Zone = 'top' | 'inner' | 'bottom' | 'hair';

interface Anchors {
  /** Ko‘zlar va bo‘yin (qirqilgan rasmga nisbatan 0–1) */
  eyes: [[number, number], [number, number]];
  neck: [number, number];
  /** Harakatlanadigan bilak: tirsak, kaft va kuch (0 — qo‘l qimirlamaydi) */
  arm: { elbow: [number, number]; hand: [number, number]; strength: number };
  /** Ko‘krak nishoni joyi */
  badge: [number, number];
}

export const ANCHORS: Record<CharacterId, Anchors> = {
  aziz: { eyes: [[0.665, 0.097], [0.762, 0.105]], neck: [0.64, 0.188], arm: { elbow: [0.24, 0.385], hand: [0.1, 0.3], strength: 1 }, badge: [0.8, 0.3] },
  malika: { eyes: [[0.413, 0.096], [0.547, 0.1125]], neck: [0.435, 0.188], arm: { elbow: [0.8, 0.362], hand: [0.93, 0.217], strength: 1 }, badge: [0.62, 0.3] },
  bek: { eyes: [[0.587, 0.095], [0.724, 0.102]], neck: [0.55, 0.183], arm: { elbow: [0.134, 0.4], hand: [0.475, 0.36], strength: 0.45 }, badge: [0.82, 0.29] },
  guli: { eyes: [[0.285, 0.096], [0.417, 0.11]], neck: [0.276, 0.181], arm: { elbow: [0.3, 0.33], hand: [0.6, 0.33], strength: 0 }, badge: [0.53, 0.255] },
};

/** Har bir hududning o‘rtacha yorqinligi: yangi rang shunga nisbatan soyalanadi */
const REFERENCE: Record<CharacterId, Record<Zone, number>> = {
  aziz: { top: 0.25, inner: 0.8, bottom: 0.62, hair: 0.14 },
  malika: { top: 0.89, inner: 0.89, bottom: 0.34, hair: 0.16 },
  bek: { top: 0.87, inner: 0.24, bottom: 0.24, hair: 0.13 },
  guli: { top: 0.25, inner: 0.88, bottom: 0.21, hair: 0.15 },
};

export function toHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const h = max === R ? ((G - B) / d + 6) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [h * 60, s, l];
}

/** Piksel qaysi kiyimga tegishli? `v` — tepadan pastga 0–1. Teri, poyabzal va buyumlar — null. */
export function zoneOf(base: CharacterId, v: number, h: number, s: number, l: number): Zone | null {
  const blue = h > 195 && h < 260;
  const hairEnd = base === 'malika' ? 0.33 : 0.19;
  if (v < hairEnd && l < 0.36 && (h < 50 || h > 330) && (v < 0.19 || s > 0.12)) return 'hair';
  // Oqqa yaqin ranglarda to‘yinganlik aldaydi — «xroma» bo‘yicha ajratamiz: mato och, teri esa ancha rangdor
  const chroma = s * (1 - Math.abs(2 * l - 1));
  const cream = l > 0.5 && chroma < 0.23 && (chroma < 0.05 || h < 62 || h > 340);
  switch (base) {
    case 'aziz':
      if (blue && v > 0.13 && v < 0.6) return l > 0.5 ? 'inner' : 'top';
      return v > 0.42 && v < 0.94 && h > 18 && h < 50 && s < 0.6 && l > 0.24 ? 'bottom' : null;
    case 'malika':
      if (cream && v > 0.17 && v < 0.5) return 'top';
      // Yurish varag‘ida shim soyalari kulrangga yaqin: faqat tusga emas, past xromaga ham qaraymiz
      return v > 0.34 && v < 0.95 && ((h > 58 && h < 200) || (v > 0.46 && chroma < 0.07)) && l < 0.62 ? 'bottom' : null;
    case 'bek':
      if (cream && v > 0.15 && v < 0.5) return 'top';
      if (blue && v > 0.17) return v < 0.445 ? 'inner' : v < 0.95 ? 'bottom' : null;
      return null;
    case 'guli':
      if (cream && v > 0.19 && v < 0.45) return 'inner';
      if (h > 160 && h < 205 && s > 0.2 && v > 0.17 && v < 0.55) return 'top';
      return blue && v > 0.37 && v < 0.93 ? 'bottom' : null;
  }
}

const parse = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

/** Soya va chiziqlarni saqlab, rangni almashtiradi */
export function shade(target: readonly [number, number, number], l: number, reference: number): [number, number, number] {
  const k = l / reference;
  const lift = Math.min(0.5, Math.max(0, k - 1) * 0.45);
  return target.map((c) => Math.round(Math.min(255, c * Math.min(1, k) + (255 - c) * lift))) as [number, number, number];
}

function recolour(canvas: HTMLCanvasElement, base: CharacterId, outfit: Outfit): void {
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  const { width: w, height: h } = canvas;
  const image = g.getImageData(0, 0, w, h);
  const d = image.data;
  const colors: Partial<Record<Zone, [number, number, number]>> = {};
  for (const zone of ['top', 'inner', 'bottom', 'hair'] as const) if (outfit[zone]) colors[zone] = parse(outfit[zone]);
  const apron = outfit.apron ? parse(outfit.apron) : null;
  const apronEdge = apron && (apron.map((c) => c * 0.55) as [number, number, number]);
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3]! < 8) continue;
      const [hue, s, l] = toHsl(d[i]!, d[i + 1]!, d[i + 2]!);
      const zone = zoneOf(base, v, hue, s, l);
      if (!zone) continue;
      let target = colors[zone];
      const u = x / w;
      // Fartuk: ko‘krakdan tizzagacha, pastga kengayadi
      if (apron && zone !== 'hair' && v > 0.255 && v < 0.64) {
        const half = v < 0.37 ? 0.15 + (v - 0.255) * 0.35 : 0.27 + (v - 0.37) * 0.22;
        const edge = Math.min(half - Math.abs(u - 0.47), (0.64 - v) * 2.4, (v - 0.255) * 2.4);
        // Chetidagi tikuv chizig‘i — fartuk shimdan ajralib tursin
        if (edge > 0) target = edge < 0.014 ? apronEdge! : apron;
      }
      // Yorug‘lik qaytaruvchi yo‘llar
      if (outfit.hiVis && zone === 'top' && ((v > 0.285 && v < 0.312) || (v > 0.425 && v < 0.452))) target = [226, 232, 236];
      if (!target) continue;
      [d[i], d[i + 1], d[i + 2]] = shade(target, l, REFERENCE[base][zone]);
    }
  }
  g.putImageData(image, 0, 0);
}

function drawAccessories(canvas: HTMLCanvasElement, base: CharacterId, outfit: Outfit): void {
  const g = canvas.getContext('2d')!;
  const { width: w, height: h } = canvas;
  const a = ANCHORS[base];
  if (outfit.glasses) {
    const [[x1, y1], [x2, y2]] = a.eyes.map(([u, v]) => [u * w, v * h]) as [[number, number], [number, number]];
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const gap = Math.hypot(x2 - x1, y2 - y1);
    const rw = gap * 0.42;
    const rh = gap * 0.34;
    g.save();
    g.translate((x1 + x2) / 2, (y1 + y2) / 2);
    g.rotate(angle);
    g.strokeStyle = outfit.glasses;
    g.lineWidth = Math.max(2.5, gap * 0.075);
    g.fillStyle = 'rgba(225,240,255,0.2)';
    for (const side of [-1, 1]) {
      g.beginPath();
      g.roundRect(side * gap * 0.5 - rw, -rh, rw * 2, rh * 2, rh * 0.75);
      g.fill();
      g.stroke();
    }
    g.beginPath();
    g.moveTo(-gap * 0.08, -rh * 0.2);
    g.quadraticCurveTo(0, -rh * 0.55, gap * 0.08, -rh * 0.2);
    g.moveTo(-gap * 0.5 - rw, -rh * 0.3);
    g.lineTo(-gap * 1.12, -rh * 0.1);
    g.stroke();
    g.restore();
  }
  if (outfit.badge) {
    const [x, y] = [a.badge[0] * w, a.badge[1] * h];
    const bw = w * 0.085;
    g.fillStyle = '#ffffff';
    g.strokeStyle = 'rgba(20,26,46,0.75)';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(x - bw / 2, y, bw, bw * 1.25, 4);
    g.fill();
    g.stroke();
    g.fillStyle = outfit.badge;
    g.fillRect(x - bw / 2 + 2, y + 2, bw - 4, bw * 0.3);
    g.fillStyle = 'rgba(20,26,46,0.45)';
    g.fillRect(x - bw * 0.3, y + bw * 0.6, bw * 0.6, 3);
    g.fillRect(x - bw * 0.3, y + bw * 0.85, bw * 0.42, 3);
  }
}

/** Yumilgan ko‘zli nusxa: qovoq teri rangida, kipriklar chizig‘i bilan */
function closeEyes(source: HTMLCanvasElement, base: CharacterId): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const g = canvas.getContext('2d')!;
  g.drawImage(source, 0, 0);
  const { width: w, height: h } = canvas;
  const eyes = ANCHORS[base].eyes;
  const angle = Math.atan2((eyes[1][1] - eyes[0][1]) * h, (eyes[1][0] - eyes[0][0]) * w);
  const gap = Math.hypot((eyes[1][0] - eyes[0][0]) * w, (eyes[1][1] - eyes[0][1]) * h);
  for (const [u, v] of eyes) {
    const [x, y] = [u * w, v * h];
    const skin = g.getImageData(Math.round(x), Math.round(y + gap * 0.42), 1, 1).data;
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.fillStyle = `rgb(${skin[0]},${skin[1]},${skin[2]})`;
    g.beginPath();
    g.ellipse(0, 0, gap * 0.3, gap * 0.27, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#2a1a14';
    g.lineWidth = Math.max(2, gap * 0.07);
    g.lineCap = 'round';
    g.beginPath();
    g.arc(0, -gap * 0.12, gap * 0.27, Math.PI * 0.18, Math.PI * 0.82);
    g.stroke();
    g.restore();
  }
  return canvas;
}

export interface Dressed {
  open: HTMLCanvasElement;
  closed: HTMLCanvasElement;
}

const dressedCache = new Map<string, Promise<Dressed>>();
const framesCache = new Map<string, Promise<Frame[]>>();
const key = (base: CharacterId, outfit?: Outfit) => `${base}|${JSON.stringify(outfit ?? {})}`;

function remember<T>(cache: Map<string, Promise<T>>, id: string, make: () => Promise<T>): Promise<T> {
  let p = cache.get(id);
  if (!p) {
    p = make();
    cache.set(id, p);
    p.catch(() => cache.delete(id));
  }
  return p;
}

const baseIdleCache = new Map<string, Promise<HTMLCanvasElement>>();
const baseFramesCache = new Map<string, Promise<Frame[]>>();

/** Asl figura va yurish kadrlari: piksel tahlili qimmat, shuning uchun qahramon va barcha kiyimlar uchun bir marta. O‘zgartirilmaydi! */
export const baseIdle = (base: CharacterId) => remember(baseIdleCache, base, async () => cleanSingle(await loadImage(CHARACTERS[base].art)));
export const baseFrames = (base: CharacterId) => remember(baseFramesCache, base, async () => extractFrames(await loadImage(CHARACTERS[base].walkSheet)));

function copy(source: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = source.width;
  c.height = source.height;
  c.getContext('2d')!.drawImage(source, 0, 0);
  return c;
}

/** Kesh o‘lchamlari: kiyimlar soni chekli, xonalar qayta ochilganda o‘smasligi kerak (dev’da window.__scene.stats()) */
export const wardrobeStats = () => ({
  outfits: dressedCache.size,
  walkSets: framesCache.size,
  portraits: portraitCache.size,
  baseSheets: baseFramesCache.size,
});

/** Turgan holat: ko‘zi ochiq va yumilgan */
export function dress(base: CharacterId, outfit?: Outfit): Promise<Dressed> {
  return remember(dressedCache, key(base, outfit), async () => {
    const open = copy(await baseIdle(base));
    if (outfit) recolour(open, base, outfit);
    const closed = closeEyes(open, base);
    if (outfit) for (const c of [open, closed]) drawAccessories(c, base, outfit);
    return { open, closed };
  });
}

/** Shu kiyimdagi yurish kadrlari */
export function dressFrames(base: CharacterId, outfit?: Outfit): Promise<Frame[]> {
  return remember(framesCache, key(base, outfit), async () => {
    const source = await baseFrames(base);
    if (!outfit) return source;
    const out: Frame[] = [];
    for (const f of source) {
      const canvas = copy(f.canvas);
      recolour(canvas, base, outfit);
      out.push({ ...f, canvas });
      // Har kadrdan keyin brauzerga navbat beramiz: kuchsiz kompyuterda sahna qotib qolmaydi
      await new Promise((resolve) => setTimeout(resolve));
    }
    return out;
  });
}

export interface Portrait {
  open: string;
  closed: string;
}

const portraitCache = new Map<string, Promise<Portrait>>();

/** Dialog uchun bel-yelka portreti */
export function portrait(base: CharacterId, outfit?: Outfit): Promise<Portrait> {
  return remember(portraitCache, key(base, outfit), async () => {
    const { open, closed } = await dress(base, outfit);
    const eyes = ANCHORS[base].eyes;
    const crop = (source: HTMLCanvasElement) => {
      const size = source.height * 0.27;
      const c = document.createElement('canvas');
      c.width = c.height = 288;
      const cx = ((eyes[0][0] + eyes[1][0]) / 2) * source.width - size * 0.03;
      c.getContext('2d')!.drawImage(source, cx - size / 2, -size * 0.06, size, size, 0, 0, 288, 288);
      return c.toDataURL('image/png');
    };
    return { open: crop(open), closed: crop(closed) };
  });
}
