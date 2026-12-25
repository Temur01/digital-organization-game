/** Girih naqshi: ustma-ust ikki kvadratdan hosil bo‘ladigan sakkiz qirrali yulduz va undan yasalgan hoshiya */

type Point = [number, number];

const n = (v: number) => String(Math.round(v * 100) / 100);
const at = (cx: number, cy: number, r: number, deg: number): Point => {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};
const line = (points: Point[], close = true) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join('') + (close ? 'Z' : '');

/** Ikki kvadrat kesishgan joyning radiusi */
const NOTCH = Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);

/** Yulduzning tashqi chizig‘i (16 nuqta), yuqoridan boshlanadi */
export function starPath(cx: number, cy: number, r: number): string {
  return line(Array.from({ length: 16 }, (_, i) => at(cx, cy, i % 2 ? r * NOTCH : r, i * 22.5 - 90)));
}

/** Yulduzni hosil qiladigan ikki kvadrat */
export function squaresPath(cx: number, cy: number, r: number): string {
  return [0, 45].map((turn) => line(Array.from({ length: 4 }, (_, i) => at(cx, cy, r, i * 90 + turn - 90)))).join('');
}

/** {8/3} yulduz: har bir uch uchinchi qo‘shnisi bilan tutashadi */
export function strapPath(cx: number, cy: number, r: number): string {
  return line(Array.from({ length: 8 }, (_, i) => at(cx, cy, r, i * 135 - 90)));
}

export interface GirihBorder {
  stars: string;
  straps: string;
  /** Qo‘shni yulduzlar orasidagi xochlarni yopadigan chiziqlar */
  links: string;
  rails: { x: number; y: number; w: number; h: number }[];
}

/** Hoshiya `tile` o‘lchamli kataklardan yig‘iladi: w va h unga qoldiqsiz bo‘linishi kerak */
export function girihBorder(x: number, y: number, w: number, h: number, tile: number): GirihBorder {
  const cols = Math.round(w / tile);
  const rows = Math.round(h / tile);
  const r = tile / 2;
  const out = { stars: '', straps: '', links: '' };
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (row > 0 && row < rows - 1 && col > 0 && col < cols - 1) continue;
      const cx = x + (col + 0.5) * tile;
      const cy = y + (row + 0.5) * tile;
      out.stars += starPath(cx, cy, r);
      out.straps += strapPath(cx, cy, r * NOTCH * 0.72);
      for (const deg of [45, 135, 225, 315]) out.links += line([at(cx, cy, r, deg), at(cx, cy, r * Math.SQRT2, deg)], false);
    }
  }
  return {
    ...out,
    rails: [
      { x, y, w, h },
      { x: x + tile, y: y + tile, w: w - 2 * tile, h: h - 2 * tile },
    ],
  };
}
