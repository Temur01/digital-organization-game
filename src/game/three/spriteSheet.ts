/**
 * Sprite varaqlarini tayyorlash (Canvas 2D, ish vaqtida):
 * 1) shaffof bo‘lmagan piksellarning bog‘langan qismlarini topadi;
 * 2) katta qismlar — figuralar (kadrlar), mayda «dog‘lar» tashlab yuboriladi;
 * 3) har bir kadr bir xil katakka joylanadi: oyoq — pastda, gavda — markazda (silkinish bo‘lmasligi uchun).
 */

const SOLID = 150; // shu alfadan yuqori — «qattiq» piksel
const SOFT_EDGE = 3; // yumshoq chetlar uchun niqobni kengaytirish (px)

/** Brauzerga navbat: uzun tahlil sahnani qotirib qo‘ymasin */
export const pause = () => new Promise<void>((resolve) => setTimeout(resolve));

export interface Frame {
  canvas: HTMLCanvasElement;
  /** Figuraning haqiqiy balandligi (px) — masshtab uchun */
  contentHeight: number;
}

export interface Component {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  area: number;
  pixels: Int32Array;
}

function readPixels(img: HTMLImageElement) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  return { data: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
}

/** 8-bog‘lanishli komponentlar (iterativ, bitta umumiy navbat bilan) */
function components(data: Uint8ClampedArray, w: number, h: number, minArea: number): Component[] {
  const open = new Uint8Array(w * h);
  for (let i = 0; i < open.length; i++) if (data[i * 4 + 3]! >= SOLID) open[i] = 1;
  const queue = new Int32Array(w * h);
  const out: Component[] = [];
  let tail = 0;
  for (let start = 0; start < open.length; start++) {
    if (!open[start]) continue;
    const from = tail;
    queue[tail++] = start;
    open[start] = 0;
    for (let head = from; head < tail; head++) {
      const p = queue[head]!;
      const x = p % w;
      const x0 = x > 0 ? -1 : 0;
      const x1 = x < w - 1 ? 1 : 0;
      for (let dy = p >= w ? -w : 0; dy <= w && p + dy < open.length; dy += w)
        for (let dx = x0; dx <= x1; dx++) {
          const q = p + dy + dx;
          if (!open[q]) continue;
          open[q] = 0;
          queue[tail++] = q;
        }
    }
    if (tail - from >= minArea) out.push(measure(queue.slice(from, tail), w));
  }
  return out;
}

function measure(pixels: Int32Array, w: number): Component {
  const c = { minX: Infinity, minY: Infinity, maxX: -1, maxY: -1, area: pixels.length, pixels };
  for (const p of pixels) {
    const x = p % w;
    const y = (p - x) / w;
    if (x < c.minX) c.minX = x;
    if (x > c.maxX) c.maxX = x;
    if (y < c.minY) c.minY = y;
    if (y > c.maxY) c.maxY = y;
  }
  return c;
}

/**
 * Ulanib qolgan ikki figurani ajratadi: ikkala gavdadan bir vaqtda «suv quyiladi» va
 * har piksel o‘ziga figura ichidan yaqinroq gavdaga tegishli bo‘ladi. Chegara poyabzallar tekkan joyga tushadi.
 */
function flood(wide: Component, w: number, cut: number): [Int32Array, Int32Array] {
  const bw = wide.maxX - wide.minX + 1;
  const bh = wide.maxY - wide.minY + 1;
  const owner = new Uint8Array(bw * bh);
  const local = (p: number) => (Math.floor(p / w) - wide.minY) * bw + (p % w) - wide.minX;
  for (const p of wide.pixels) owner[local(p)] = 3;
  const queue = new Int32Array(wide.area);
  let tail = 0;
  const torso = Math.max(1, Math.floor(bh * 0.45));
  for (let y = 0; y < torso; y++)
    for (let x = 0; x < bw; x++) {
      const i = y * bw + x;
      if (owner[i] !== 3) continue;
      owner[i] = x < cut ? 1 : 2;
      queue[tail++] = i;
    }
  for (let head = 0; head < tail; head++) {
    const i = queue[head]!;
    const x = i % bw;
    for (let dy = i >= bw ? -bw : 0; dy <= bw && i + dy < owner.length; dy += bw)
      for (let dx = x > 0 ? -1 : 0; dx <= (x < bw - 1 ? 1 : 0); dx++)
        if (owner[i + dy + dx] === 3) {
          owner[i + dy + dx] = owner[i]!;
          queue[tail++] = i + dy + dx;
        }
  }
  return [wide.pixels.filter((p) => owner[local(p)] !== 2), wide.pixels.filter((p) => owner[local(p)] === 2)];
}

/**
 * Yonma-yon pozalarning poyabzali tegib qolsa, ikki figura bitta komponent bo‘lib chiqadi (kadrda «egizak» paydo bo‘ladi).
 * Kadr yetishmasa, eng keng komponent o‘rtasidagi eng siyrak ustundan ikkiga bo‘linadi.
 */
export function splitTouching(figures: Component[], w: number, expected: number): Component[] {
  const out = [...figures];
  while (out.length > 0 && out.length < expected) {
    const widths = out.map((c) => c.maxX - c.minX + 1);
    const median = [...widths].sort((a, b) => a - b)[Math.floor(widths.length / 2)]!;
    const at = widths.indexOf(Math.max(...widths));
    const wide = out[at]!;
    if (widths[at]! < median * 1.45) break;
    const columns = new Uint32Array(widths[at]!);
    for (const p of wide.pixels) columns[(p % w) - wide.minX]!++;
    let cut = Math.floor(columns.length / 2);
    for (let x = Math.floor(columns.length * 0.3); x < columns.length * 0.7; x++) if (columns[x]! < columns[cut]!) cut = x;
    const [left, right] = flood(wide, w, cut);
    if (left.length === 0 || right.length === 0) break;
    out.splice(at, 1, measure(left, w), measure(right, w));
  }
  return out;
}

function overlaps(a: Component, b: Component, pad: number) {
  return a.minX - pad <= b.maxX && a.maxX + pad >= b.minX && a.minY - pad <= b.maxY && a.maxY + pad >= b.minY;
}

/** Niqobni har tomonga `r` px kengaytiradi: avval qatorlar, keyin ustunlar (kvadrat yadro bilan bir xil natija, ancha tez) */
export function dilate(mask: Uint8Array, w: number, h: number, r: number): Uint8Array {
  const rows = new Uint8Array(w * h);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    let reach = -1;
    for (let x = 0; x < w + r; x++) {
      if (x < w && mask[y * w + x]) reach = x + r;
      const at = x - r;
      if (at >= 0 && reach >= x) rows[y * w + at] = 1;
      if (x < w && reach >= x) rows[y * w + x] = 1;
    }
  }
  for (let x = 0; x < w; x++) {
    let reach = -1;
    for (let y = 0; y < h + r; y++) {
      if (y < h && rows[y * w + x]) reach = y + r;
      const at = y - r;
      if (at >= 0 && reach >= y) out[at * w + x] = 1;
      if (y < h && reach >= y) out[y * w + x] = 1;
    }
  }
  return out;
}

/** Figura niqobidan (bir nechta komponent) toza canvas yasaydi — asl yumshoq chetlar saqlanadi */
function renderFigure(data: Uint8ClampedArray, w: number, parts: Component[]) {
  const minX = Math.min(...parts.map((p) => p.minX)) - SOFT_EDGE;
  const minY = Math.min(...parts.map((p) => p.minY)) - SOFT_EDGE;
  const maxX = Math.max(...parts.map((p) => p.maxX)) + SOFT_EDGE;
  const maxY = Math.max(...parts.map((p) => p.maxY)) + SOFT_EDGE;
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const solid = new Uint8Array(bw * bh);
  for (const part of parts) {
    for (const p of part.pixels) {
      const x = p % w;
      solid[((p - x) / w - minY) * bw + x - minX] = 1;
    }
  }
  const mask = dilate(solid, bw, bh, SOFT_EDGE);
  const canvas = document.createElement('canvas');
  canvas.width = bw;
  canvas.height = bh;
  const g = canvas.getContext('2d')!;
  const out = g.createImageData(bw, bh);
  // Gavda markazi: yuqori 45% dagi piksellarning o‘rtacha x’i (oyoqlar qadami silkitmasin)
  let sumX = 0;
  let count = 0;
  const torsoLimit = Math.floor(bh * 0.45);
  for (let y = 0; y < bh; y++) {
    const sy = y + minY;
    for (let x = 0; x < bw; x++) {
      if (!mask[y * bw + x]) continue;
      const sx = x + minX;
      if (sx < 0 || sy < 0 || sx >= w) continue;
      const si = (sy * w + sx) * 4;
      const di = (y * bw + x) * 4;
      out.data[di] = data[si]!;
      out.data[di + 1] = data[si + 1]!;
      out.data[di + 2] = data[si + 2]!;
      out.data[di + 3] = data[si + 3]!;
      if (y < torsoLimit && data[si + 3]! >= SOLID) {
        sumX += x;
        count++;
      }
    }
  }
  g.putImageData(out, 0, 0);
  return { canvas, centerX: count ? sumX / count : bw / 2, height: bh };
}

/** Bitta figurali rasm: eng katta figurani qoldiradi (qo‘shni figuralardan qolgan bo‘laklar tashlanadi) */
export function cleanSingle(img: HTMLImageElement): HTMLCanvasElement {
  const { data, w, h } = readPixels(img);
  const comps = components(data, w, h, 200).sort((a, b) => b.area - a.area);
  const main = comps[0];
  if (!main) return readToCanvas(img);
  const parts = [main, ...comps.slice(1).filter((c) => c.area > 400 && overlaps(main, c, 4) && c.minX >= main.minX && c.maxX <= main.maxX)];
  return renderFigure(data, w, parts).canvas;
}

function readToCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  c.getContext('2d')!.drawImage(img, 0, 0);
  return c;
}

/** Gorizontal yurish varag‘i → bir xil o‘lchamli, tekislangan kadrlar (chapdan o‘ngga) */
export async function extractFrames(img: HTMLImageElement, expected = 8): Promise<Frame[]> {
  const { data, w, h } = readPixels(img);
  await pause();
  const comps = components(data, w, h, 60);
  await pause();
  const totalArea = comps.reduce((s, c) => s + c.area, 0);
  const found = comps
    .filter((c) => c.area > totalArea / (expected * 4))
    .sort((a, b) => b.area - a.area)
    .slice(0, expected);
  const big = splitTouching(found, w, expected).sort((a, b) => a.minX - b.minX);
  if (big.length === 0) return [];

  const figures: ReturnType<typeof renderFigure>[] = [];
  for (const main of big) {
    // Figuraga tegishli mayda bo‘laklar (masalan, poyabzal yoki qo‘l uchi) — faqat uning chegarasi ichida
    const extras = comps.filter(
      (c) => c !== main && !big.includes(c) && !found.includes(c) && c.area > 300 && overlaps(main, c, 2) && c.minX >= main.minX - 2 && c.maxX <= main.maxX + 2,
    );
    figures.push(renderFigure(data, w, [main, ...extras]));
    if (figures.length % 2 === 0) await pause();
  }

  // Umumiy katak: gavda markazi katak o‘rtasida, oyoqlar pastki chetda
  const left = Math.max(...figures.map((f) => f.centerX));
  const right = Math.max(...figures.map((f) => f.canvas.width - f.centerX));
  const half = Math.ceil(Math.max(left, right));
  const cellH = Math.max(...figures.map((f) => f.height));
  return figures.map((f) => {
    const canvas = document.createElement('canvas');
    canvas.width = half * 2;
    canvas.height = cellH;
    canvas.getContext('2d')!.drawImage(f.canvas, Math.round(half - f.centerX), cellH - f.height);
    return { canvas, contentHeight: f.height };
  });
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}
