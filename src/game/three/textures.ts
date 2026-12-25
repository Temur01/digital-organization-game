import * as THREE from 'three';
import type { CharacterLook } from '../../types/models';

/** Barcha teksturalar kodda (Canvas 2D) chiziladi — tashqi fayl yuklanmaydi. */

const FONT = "'Manrope Variable', system-ui, sans-serif";
const cache = new Map<string, THREE.CanvasTexture>();

function make(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat?: [number, number]) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  // Umumiy tekstura: alohida obyekt bilan birga yo‘q qilinmasin (disposeTextures tozalaydi)
  t.userData.cached = true;
  cache.set(key, t);
  return t;
}

export function disposeTextures(): void {
  cache.forEach((t) => t.dispose());
  cache.clear();
}

/** Psevdo-tasodifiy, lekin har safar bir xil (teksturalar barqaror bo‘lishi uchun) */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/** Metr o‘lchamidagi takrorlanuvchi yuza: joylashtirishda uv metrda beriladi (`tiledPlane`) */
const tile = (key: string, w: number, h: number, draw: Draw) => make(key, w, h, draw, [1, 1]);

/** Relyef xaritasi: rang emas, balandlik (oq — baland) */
function relief(key: string, w: number, h: number, draw: Draw) {
  const t = tile(key, w, h, draw);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** Yumshoq dog‘lar: past aniqlikdagi shovqin kattalashtiriladi */
function clouds(g: CanvasRenderingContext2D, w: number, h: number, cells: number, light: string, dark: string, alpha: number, seed: number) {
  const r = rng(seed);
  const c = document.createElement('canvas');
  c.width = c.height = cells;
  const n = c.getContext('2d')!;
  for (let y = 0; y < cells; y++)
    for (let x = 0; x < cells; x++) {
      n.globalAlpha = r() * alpha;
      n.fillStyle = r() > 0.5 ? light : dark;
      n.fillRect(x, y, 1, 1);
    }
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(c, 0, 0, w, h);
}

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

// ---------- Xona ----------

interface Board {
  x: number;
  y: number;
  /** Tola bo‘ylab uzunlik va eni (px) */
  len: number;
  wide: number;
  upright: boolean;
  tone: number;
}

const OAK_ROWS = 16;

/** Tekis terilgan taxta pol: 16 qator × 15 sm, uzunligi 0,9–1,8 m; tekstura 4,8 × 2,4 m maydonni qoplaydi */
function straightBoards(w: number, h: number): Board[] {
  const r = rng(7);
  const wide = h / OAK_ROWS;
  const out: Board[] = [];
  for (let row = 0; row < OAK_ROWS; row++) {
    // Uchta taxta qatorni to‘liq yopadi: chetdagisi narigi chetda davom etadi
    const cuts = [0.36 + r() * 0.06, 0.68 + r() * 0.06, 1];
    const shift = r() * w;
    let from = 0;
    for (const cut of cuts) {
      const board = { x: shift + from * w, y: row * wide, len: (cut - from) * w, wide, upright: false, tone: r() };
      out.push(board, { ...board, x: board.x - w });
      from = cut;
    }
  }
  return out;
}

/** «Archa» parket: 11 × 55 sm bo‘laklar, tekstura 2,2 × 2,2 m */
function herringbone(size: number): Board[] {
  const r = rng(13);
  const wide = size / 20;
  const len = wide * 5;
  const tones = Array.from({ length: 80 }, () => r());
  const out: Board[] = [];
  for (let j = -10; j < 30; j++)
    for (let m = -2; m < 3; m++) {
      const col = ((((m % 2) + 2) % 2) * 20 + ((j % 20) + 20)) % 40;
      out.push({ x: j * wide + m * 2 * len, y: j * wide, len, wide, upright: false, tone: tones[col]! });
      out.push({ x: j * wide + len + m * 2 * len, y: j * wide - len + wide, len, wide, upright: true, tone: tones[col + 40]! });
    }
  return out.filter((b) => b.x < size && b.y < size && b.x + (b.upright ? b.wide : b.len) > 0 && b.y + (b.upright ? b.len : b.wide) > 0);
}

const WOODS = {
  oak: { tones: ['#b48c5e', '#c09a6c', '#a98154', '#c8a578', '#b99263'], grain: '84,52,22', seam: 'rgba(52,32,14,0.62)' },
  walnut: { tones: ['#7b5437', '#865d3f', '#6d4930', '#8f6547', '#75503a'], grain: '38,20,10', seam: 'rgba(24,12,6,0.7)' },
  night: { tones: ['#5d4634', '#66503c', '#523d2d', '#6e5641', '#59432f'], grain: '18,10,6', seam: 'rgba(8,5,4,0.7)' },
} as const;

type WoodTone = keyof typeof WOODS;

function drawBoards(g: CanvasRenderingContext2D, boards: Board[], wood: WoodTone) {
  const { tones, grain, seam } = WOODS[wood];
  boards.forEach((b) => {
    // Tusi va tolasi taxtaning o‘ziga bog‘liq: chetda ikkiga bo‘lingan taxta ikkala tomonda bir xil
    const r = rng(1 + Math.floor(b.tone * 1e6));
    g.save();
    g.translate(b.x, b.y);
    if (b.upright) g.transform(0, 1, 1, 0, 0, 0);
    g.beginPath();
    g.rect(0, 0, b.len, b.wide);
    g.clip();
    g.fillStyle = tones[Math.floor(r() * tones.length)]!;
    g.fillRect(0, 0, b.len, b.wide);
    // Mayin tola: ko‘p ingichka chiziqlar, o‘rtada «sobor» naqshi
    for (let i = 0; i < 16; i++) {
      const y = r() * b.wide;
      const bend = (r() - 0.5) * b.wide * 0.18;
      g.strokeStyle = `rgba(${grain},${0.05 + r() * 0.13})`;
      g.lineWidth = 0.6 + r() * 1.2;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(b.len * 0.33, y + bend, b.len * 0.66, y - bend, b.len, y + bend * 0.5);
      g.stroke();
    }
    if (r() > 0.45) {
      const cx = b.len * (0.2 + r() * 0.6);
      const cy = b.wide * (0.35 + r() * 0.3);
      for (let i = 1; i < 5; i++) {
        g.strokeStyle = `rgba(${grain},${0.16 - i * 0.02})`;
        g.lineWidth = 1.1;
        g.beginPath();
        g.ellipse(cx, cy, b.len * 0.07 * i, b.wide * 0.09 * i, 0, 0, Math.PI * 2);
        g.stroke();
      }
    }
    g.fillStyle = seam;
    g.fillRect(0, 0, b.len, 1.3);
    g.fillRect(0, 0, 1.6, b.wide);
    g.fillStyle = 'rgba(255,236,205,0.16)';
    g.fillRect(0, 1.6, b.len, 1.2);
    g.restore();
  });
}

function drawBoardRelief(g: CanvasRenderingContext2D, w: number, h: number, boards: Board[], k: number) {
  g.fillStyle = '#c8c8c8';
  g.fillRect(0, 0, w, h);
  boards.forEach((b) => {
    const r = rng(1 + Math.floor(b.tone * 1e6));
    g.save();
    g.scale(k, k);
    g.translate(b.x, b.y);
    if (b.upright) g.transform(0, 1, 1, 0, 0, 0);
    const v = 196 + Math.floor(r() * 24);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(0, 0, b.len, b.wide);
    g.strokeStyle = 'rgba(120,120,120,0.35)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const y = r() * b.wide;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(b.len, y + (r() - 0.5) * 6);
      g.stroke();
    }
    g.fillStyle = '#303030';
    g.fillRect(0, 0, b.len, 2.4);
    g.fillRect(0, 0, 2.4, b.wide);
    g.restore();
  });
}

export const OAK_TILE = [4.8, 2.4] as const;
export const PARQUET_TILE = 2.2;

export const oakFloor = (wood: WoodTone) => tile(`floor-oak-${wood}`, 2048, 1024, (g, w, h) => drawBoards(g, straightBoards(w, h), wood));
export const oakRelief = () => relief('floor-oak-relief', 1024, 512, (g, w, h) => drawBoardRelief(g, w, h, straightBoards(2048, 1024), 0.5));
export const parquet = (wood: WoodTone) => tile(`floor-parquet-${wood}`, 1024, 1024, (g, w) => drawBoards(g, herringbone(w), wood));
export const parquetRelief = () => relief('floor-parquet-relief', 512, 512, (g, w, h) => drawBoardRelief(g, w, h, herringbone(1024), 0.5));

/** Suvoq: mayda g‘adir-budurlik, uzoqdan yumshoq tekis devor */
export function plaster() {
  return relief('wall-plaster', 256, 256, (g, w, h) => {
    g.fillStyle = '#999999';
    g.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let i = 0; i < 5200; i++) {
      const v = Math.floor(110 + r() * 90);
      g.fillStyle = `rgba(${v},${v},${v},0.55)`;
      g.beginPath();
      g.arc(r() * w, r() * h, 0.8 + r() * 1.8, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/** To‘rtburchak plitkalar polining choklari (relyef) */
export function tileRelief(n: number, grout: number) {
  return relief(`tile-relief-${n}-${grout}`, 512, 512, (g, w, h) => {
    const r = rng(17);
    const size = w / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const v = 196 + Math.floor(r() * 14);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(x * size, y * size, size, size);
      }
    g.fillStyle = '#3a3a3a';
    for (let i = 0; i <= n; i++) {
      g.fillRect(i * size - grout / 2, 0, grout, h);
      g.fillRect(0, i * size - grout / 2, w, grout);
    }
  });
}

/** Keramogranit 60 × 60 sm: bulutsimon tus va ingichka tomir (tekstura 2,4 m) */
export function stoneTiles() {
  return tile('floor-stone', 1024, 1024, (g, w, h) => {
    const r = rng(19);
    const n = 4;
    const size = w / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const tone = 194 + Math.floor(r() * 16);
        g.save();
        g.beginPath();
        g.rect(x * size, y * size, size, size);
        g.clip();
        g.translate(x * size, y * size);
        g.fillStyle = `rgb(${tone},${tone - 5},${tone - 13})`;
        g.fillRect(0, 0, size, size);
        clouds(g, size, size, 7, '#ffffff', '#6f655a', 0.08, 100 + y * n + x);
        clouds(g, size, size, 24, '#ffffff', '#5a5148', 0.05, 200 + y * n + x);
        for (let k = 0; k < 2; k++) {
          const sx = r() * size;
          g.strokeStyle = `rgba(126,112,96,${0.05 + r() * 0.1})`;
          g.lineWidth = 0.8 + r();
          g.beginPath();
          g.moveTo(sx, 0);
          g.bezierCurveTo(sx + (r() - 0.5) * 160, size * 0.3, sx + (r() - 0.5) * 160, size * 0.7, sx + (r() - 0.5) * 200, size);
          g.stroke();
        }
        g.restore();
      }
    g.fillStyle = 'rgba(92,82,72,0.55)';
    for (let i = 0; i <= n; i++) {
      g.fillRect(i * size - 1, 0, 2, h);
      g.fillRect(0, i * size - 1, w, 2);
    }
  });
}

/** Gilam plitkalari 50 × 50 sm, qo‘shni plitkalar tolasi ko‘ndalang (tekstura 2 m) */
export function carpet(base: string) {
  return tile(`floor-carpet-${base}`, 1024, 1024, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const r = rng(23);
    const n = 4;
    const size = w / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const across = (x + y) % 2 === 0;
        g.fillStyle = across ? 'rgba(255,255,255,0.015)' : 'rgba(0,0,0,0.025)';
        g.fillRect(x * size, y * size, size, size);
        // Ilmoqlar qatori: yo‘l-yo‘l to‘qilgan tola
        for (let i = 0; i < 1500; i++) {
          const a = r() * size;
          const b = Math.floor(r() * 64) * (size / 64);
          g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${0.04 + r() * 0.09})` : `rgba(0,0,0,${0.05 + r() * 0.12})`;
          if (across) g.fillRect(x * size + a, y * size + b, 5 + r() * 9, 2);
          else g.fillRect(x * size + b, y * size + a, 2, 5 + r() * 9);
        }
      }
    g.strokeStyle = 'rgba(0,0,0,0.16)';
    g.lineWidth = 1.2;
    for (let i = 0; i < n; i++) {
      g.strokeRect(i * size, -2, size, h + 4);
      g.strokeRect(-2, i * size, w + 4, size);
    }
  });
}

/** Terrazzo (kafe burchagi): sement asos, har xil yiriklikdagi toshchalar, 1,2 m li latun choklar (tekstura 2,4 m) */
export function terrazzo() {
  return tile('floor-terrazzo', 1024, 1024, (g, w, h) => {
    g.fillStyle = '#d6cdbf';
    g.fillRect(0, 0, w, h);
    const r = rng(31);
    const chips = ['#b6a68e', '#8d8172', '#c07f5f', '#7c978b', '#e8dfd0', '#5f5a54', '#cbb792'];
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = chips[Math.floor(r() * chips.length)]!;
      g.globalAlpha = 0.75 + r() * 0.25;
      const cx = r() * w;
      const cy = r() * h;
      const rad = 1 + r() * r() * 7;
      g.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + r();
        const rr = rad * (0.6 + r() * 0.5);
        if (k === 0) g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        else g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      g.closePath();
      g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = '#a58a5c';
    for (const k of [0, 0.5]) {
      g.fillRect(k * w, 0, 2.5, h);
      g.fillRect(0, k * h, w, 2.5);
    }
  });
}

/** Oq doska: marker yozuvlari va sxemalar (yaqindan o‘qilmaydi) */
export function whiteboard() {
  return make('whiteboard', 512, 384, (g, w, h) => {
    g.fillStyle = '#fbfcfd';
    g.fillRect(0, 0, w, h);
    const r = rng(41);
    const inks = ['#1d4ed8', '#111827', '#dc2626', '#047857'];
    g.lineCap = 'round';
    for (let line = 0; line < 9; line++) {
      g.strokeStyle = inks[line % inks.length]!;
      g.lineWidth = 4;
      let x = 30 + (line % 3 === 0 ? 0 : 24);
      const y = 40 + line * 36;
      g.beginPath();
      g.moveTo(x, y);
      const end = 180 + r() * 260;
      while (x < end) {
        x += 6 + r() * 10;
        g.lineTo(x, y + (r() - 0.5) * 8);
      }
      g.stroke();
    }
    // Kichik sxema: uchta quti va strelkalar
    g.strokeStyle = '#dc2626';
    g.lineWidth = 3;
    for (let i = 0; i < 3; i++) g.strokeRect(w - 150, 40 + i * 90, 110, 50);
    g.beginPath();
    g.moveTo(w - 95, 90);
    g.lineTo(w - 95, 130);
    g.moveTo(w - 95, 180);
    g.lineTo(w - 95, 220);
    g.stroke();
  });
}

/** Majlis xonasidagi televizor: bayram slaydi */
export function tvSlide() {
  return make('tv-slide', 768, 432, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#4c1d95');
    bg.addColorStop(0.55, '#be185d');
    bg.addColorStop(1, '#f59e0b');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const r = rng(53);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = ['#fde68a', '#a7f3d0', '#fbcfe8', '#ffffff'][i % 4]!;
      g.save();
      g.translate(r() * w, r() * h);
      g.rotate(r() * Math.PI);
      g.fillRect(-6, -2, 12, 4);
      g.restore();
    }
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = `800 64px ${FONT}`;
    g.fillText('Loyiha topshirildi!', w / 2, h / 2 - 10);
    g.font = `600 34px ${FONT}`;
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.fillText('Rahmat, jamoa 🎉', w / 2, h / 2 + 50);
  });
}

/** Vokzal jadvali: poyezdlar ro‘yxati */
export function departures() {
  return make('tv-departures', 1024, 430, (g, w, h) => {
    g.fillStyle = '#0c1626';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#17324f';
    g.fillRect(0, 0, w, 74);
    g.textBaseline = 'middle';
    g.fillStyle = '#ffffff';
    g.font = `800 38px ${FONT}`;
    g.fillText('JO‘NASH', 30, 39);
    const rows = [
      ['09:40', 'Samarqand', '2'],
      ['10:05', 'Buxoro', '1'],
      ['10:20', 'Andijon', '4'],
      ['11:15', 'Qarshi', '3'],
      ['12:00', 'Urganch', '1'],
    ];
    rows.forEach((row, i) => {
      const y = 112 + i * 66;
      if (i % 2) {
        g.fillStyle = 'rgba(255,255,255,0.05)';
        g.fillRect(0, y - 33, w, 66);
      }
      g.font = `700 36px ${FONT}`;
      g.fillStyle = '#ffc857';
      g.fillText(row[0]!, 30, y);
      g.fillStyle = '#eef2ff';
      g.fillText(row[1]!, 220, y);
      g.fillStyle = '#7ff0e4';
      g.fillText(`${row[2]}-yo‘l`, 820, y);
    });
  });
}

/** Devordagi ish ekrani: ko‘rsatkichlar paneli */
export function dashboard() {
  return make('tv-dashboard', 768, 432, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0f2436');
    bg.addColorStop(1, '#143c4a');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const r = rng(131);
    const card = (x: number, y: number, cw: number, ch: number) => {
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.beginPath();
      g.roundRect(x, y, cw, ch, 14);
      g.fill();
    };
    card(28, 28, 460, 236);
    card(508, 28, 232, 236);
    for (let i = 0; i < 3; i++) {
      card(28 + i * 242, 284, 228, 120);
      g.fillStyle = ['#5eead4', '#fbbf24', '#93c5fd'][i]!;
      g.fillRect(50 + i * 242, 312, 88, 30);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.fillRect(50 + i * 242, 362, 150, 10);
    }
    for (let i = 0; i < 9; i++) {
      const bh = 50 + r() * 130;
      g.fillStyle = i === 6 ? '#fbbf24' : '#5eead4';
      g.fillRect(56 + i * 46, 240 - bh, 26, bh);
    }
    g.lineWidth = 26;
    [['#5eead4', 0, 3.4], ['#93c5fd', 3.5, 4.9], ['#fbbf24', 5, 6.2]].forEach(([c, a, b]) => {
      g.strokeStyle = c as string;
      g.beginPath();
      g.arc(624, 146, 66, a as number, b as number);
      g.stroke();
    });
  });
}

/** Atlas (ikat) naqshli gilam — milliy aksent, xona rangiga moslangan xotirjam palitra */
export function ikatRug(accent: string) {
  return make(`rug-ikat-${accent}`, 1024, 512, (g, w, h) => {
    g.fillStyle = '#efe6d8';
    g.fillRect(0, 0, w, h);
    const r = rng(47);
    const cols = 5;
    const cw = (w - 120) / cols;
    const rows = 2;
    const ch = (h - 110) / rows;
    // Uch qavatli medalyonlar; chetlari ipak bo‘yoqdek «oqqan»
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < cols; col++) {
        const cx = 60 + cw * (col + 0.5);
        const cy = 55 + ch * (row + 0.5);
        [accent, '#efe6d8', '#23344d', '#d9a441'].forEach((color, k) => {
          const rx = (cw / 2) * (0.92 - k * 0.22);
          const ry = (ch / 2) * (0.92 - k * 0.22);
          g.fillStyle = color;
          g.beginPath();
          for (let i = 0; i <= 48; i++) {
            const t = (i / 48) * Math.PI * 2;
            const diamond = 1 / (Math.abs(Math.cos(t)) + Math.abs(Math.sin(t)));
            const bleed = 1 + (i % 2 ? 0.05 : -0.03);
            const x = cx + Math.cos(t) * rx * diamond * bleed;
            const y = cy + Math.sin(t) * ry * diamond * bleed;
            if (i === 0) g.moveTo(x, y);
            else g.lineTo(x, y);
          }
          g.fill();
        });
      }
    g.strokeStyle = accent;
    g.lineWidth = 20;
    g.strokeRect(22, 22, w - 44, h - 44);
    g.strokeStyle = '#23344d';
    g.lineWidth = 5;
    g.strokeRect(42, 42, w - 84, h - 84);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(40,20,10,0.08)';
      g.fillRect(r() * w, r() * h, 5, 1);
    }
  });
}

export function sky(night: boolean) {
  return make(`sky-${night}`, 512, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    if (night) {
      grad.addColorStop(0, '#0b1230');
      grad.addColorStop(1, '#27305e');
    } else {
      grad.addColorStop(0, '#7ec8f2');
      grad.addColorStop(1, '#d8f0fb');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    const r = rng(night ? 3 : 5);
    if (night) {
      for (let i = 0; i < 90; i++) {
        g.fillStyle = `rgba(255,243,196,${0.4 + r() * 0.6})`;
        g.beginPath();
        g.arc(r() * w, r() * h * 0.8, r() * 1.8 + 0.4, 0, Math.PI * 2);
        g.fill();
      }
      // Shahar chiroqlari
      for (let i = 0; i < 14; i++) {
        const bw = 30 + r() * 50;
        const bh = 60 + r() * 140;
        const bx = r() * w;
        g.fillStyle = '#121a3a';
        g.fillRect(bx, h - bh, bw, bh);
        for (let k = 0; k < 10; k++) {
          g.fillStyle = r() > 0.5 ? 'rgba(255,214,120,0.85)' : 'rgba(255,214,120,0.15)';
          g.fillRect(bx + 5 + r() * (bw - 10), h - bh + 8 + r() * (bh - 16), 4, 5);
        }
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const cx = r() * w;
        const cy = 50 + r() * h * 0.3;
        const cloud = g.createRadialGradient(cx, cy, 4, cx, cy, 90);
        cloud.addColorStop(0, 'rgba(255,255,255,0.85)');
        cloud.addColorStop(1, 'rgba(255,255,255,0)');
        g.save();
        g.translate(0, cy * 0.62);
        g.scale(1, 0.38);
        g.fillStyle = cloud;
        g.fillRect(cx - 100, cy - 100, 200, 200);
        g.restore();
      }
      // Tumanli shahar: uzoqdagi qatlam och, yaqindagisi to‘qroq
      for (const [tone, glass, base, spread] of [
        ['#b9d3e3', 'rgba(255,255,255,0.28)', 120, 110],
        ['#93b4c9', 'rgba(255,255,255,0.32)', 70, 90],
      ] as const) {
        for (let bx = -20; bx < w; ) {
          const bw = 38 + r() * 46;
          const bh = base + r() * spread;
          g.fillStyle = tone;
          g.fillRect(bx, h - bh, bw, bh);
          g.fillStyle = glass;
          for (let wy = h - bh + 10; wy < h - 12; wy += 14) for (let wx = bx + 6; wx < bx + bw - 7; wx += 11) g.fillRect(wx, wy, 5, 7);
          bx += bw + r() * 12;
        }
      }
      for (let i = 0; i < 16; i++) {
        g.fillStyle = i % 2 ? '#6fa07c' : '#83b18d';
        g.beginPath();
        g.arc((i / 15) * w, h + 6, 24 + r() * 20, Math.PI, 0);
        g.fill();
      }
    }
  });
}

/** Chetga qarab yo‘qoladigan soya: devor va pol tutashgan joylar (u — bo‘ylab, v — ichkariga) */
export function edgeShade() {
  return make('edge-shade', 8, 128, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(12,14,26,0.55)');
    grad.addColorStop(0.35, 'rgba(12,14,26,0.18)');
    grad.addColorStop(1, 'rgba(12,14,26,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });
}

/** Jihoz ostidagi yumshoq to‘rtburchak soya */
export function softShadow() {
  return make('soft-shadow', 128, 128, (g, w, h) => {
    // Shakl kanvasdan tashqarida chiziladi, ichkarida faqat uning xira soyasi qoladi
    g.shadowColor = 'rgba(10,12,22,0.85)';
    g.shadowBlur = 22;
    g.shadowOffsetX = w * 2;
    g.beginPath();
    g.roundRect(24 - w * 2, 24, w - 48, h - 48, 12);
    g.fill();
  });
}

/** Devorga yuqoridan tushgan chiroq nuri */
export function wallWash() {
  return make('wall-wash', 256, 256, (g, w, h) => {
    // Yarim ellips: chetlari keskin emas, pastga qarab so‘nadi
    const grad = g.createRadialGradient(0, 0, 2, 0, 0, w / 2);
    grad.addColorStop(0, 'rgba(255,236,200,0.8)');
    grad.addColorStop(0.35, 'rgba(255,228,184,0.34)');
    grad.addColorStop(0.7, 'rgba(255,222,172,0.09)');
    grad.addColorStop(1, 'rgba(255,220,170,0)');
    g.translate(w / 2, 0);
    g.scale(1, 2);
    g.fillStyle = grad;
    g.fillRect(-w / 2, 0, w, h / 2);
  });
}

/** G‘isht 25 × 6,5 sm, 1 sm chok; tekstura 1,3 × 0,9 m */
export const BRICK_TILE = [1.3, 0.9] as const;

const eachBrick = (w: number, h: number, draw: (x: number, y: number, bw: number, bh: number, tone: number) => void) => {
  const bh = h / 12;
  const bw = w / 5;
  for (let row = 0; row < 12; row++)
    for (let i = -1; i < 6; i++) {
      // Chetdagi g‘isht ikkinchi chetda takrorlanadi — tusi ham bir xil bo‘lsin
      const tone = ((((i + 5) % 5) * 7 + row * 13) % 11) / 11;
      draw(i * bw + (row % 2 ? bw / 2 : 0) + 3, row * bh + 3, bw - 6, bh - 6, tone);
    }
};

export function brick(base: string) {
  return tile(`brick-${base}`, 768, 512, (g, w, h) => {
    const r = rng(61);
    g.fillStyle = '#a89d90';
    g.fillRect(0, 0, w, h);
    eachBrick(w, h, (x, y, bw, bh, tone) => {
      g.fillStyle = base;
      g.beginPath();
      g.roundRect(x, y, bw, bh, 3);
      g.fill();
      g.fillStyle = tone > 0.5 ? `rgba(255,226,196,${(tone - 0.5) * 0.36})` : `rgba(44,14,6,${(0.5 - tone) * 0.62})`;
      g.fill();
      g.fillStyle = 'rgba(30,10,4,0.18)';
      g.fillRect(x, y + bh - 3, bw, 3);
    });
    for (let i = 0; i < 4200; i++) {
      g.fillStyle = r() > 0.6 ? `rgba(255,235,215,${r() * 0.1})` : `rgba(20,8,4,${r() * 0.16})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2);
    }
  });
}

export function brickRelief() {
  return relief('brick-relief', 384, 256, (g, w, h) => {
    const r = rng(67);
    g.fillStyle = '#2c2c2c';
    g.fillRect(0, 0, w, h);
    g.save();
    g.scale(0.5, 0.5);
    eachBrick(w * 2, h * 2, (x, y, bw, bh, tone) => {
      const v = 170 + Math.floor(tone * 60);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.beginPath();
      g.roundRect(x, y, bw, bh, 5);
      g.fill();
    });
    g.restore();
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(0,0,0,${r() * 0.25})`;
      g.fillRect(r() * w, r() * h, 2, 2);
    }
  });
}

/** Tirik yashil devor (mox va barglar) */
export function moss() {
  return make('moss', 512, 384, (g, w, h) => {
    const r = rng(71);
    g.fillStyle = '#2f5a38';
    g.fillRect(0, 0, w, h);
    const tones = ['#3b7044', '#4c8752', '#639a5f', '#2a5133', '#7fae6c'];
    for (let i = 0; i < 1500; i++) {
      const x = r() * w;
      const y = r() * h;
      const s = 6 + r() * 16;
      g.save();
      g.translate(x, y);
      g.rotate(r() * Math.PI * 2);
      g.fillStyle = tones[Math.floor(r() * tones.length)]!;
      g.shadowColor = 'rgba(0,20,0,0.5)';
      g.shadowBlur = 4;
      g.beginPath();
      g.ellipse(0, 0, s, s * 0.42, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  });
}

export function corkBoard() {
  return make('cork', 512, 320, (g, w, h) => {
    const r = rng(83);
    g.fillStyle = '#c49a6c';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(90,55,25,0.22)' : 'rgba(255,230,190,0.2)';
      g.fillRect(r() * w, r() * h, 3, 2);
    }
    const papers = ['#ffffff', '#fff3c4', '#d8efe6', '#ffffff', '#fbdcd6', '#dce8fb'];
    papers.forEach((c, i) => {
      g.save();
      g.translate(70 + (i % 4) * 118 + (i > 3 ? 60 : 0), i > 3 ? 226 : 88);
      g.rotate((r() - 0.5) * 0.18);
      g.shadowColor = 'rgba(0,0,0,0.35)';
      g.shadowBlur = 8;
      g.shadowOffsetY = 4;
      g.fillStyle = c;
      g.fillRect(-46, -58, 92, 112);
      g.shadowColor = 'transparent';
      g.fillStyle = 'rgba(50,60,80,0.45)';
      for (let k = 0; k < 6; k++) g.fillRect(-34, -34 + k * 14, 40 + r() * 28, 4);
      g.fillStyle = ['#d1495b', '#2a9d8f', '#3d5a80'][i % 3]!;
      g.beginPath();
      g.arc(0, -50, 6, 0, Math.PI * 2);
      g.fill();
      g.restore();
    });
  });
}

/** Server shkafi old paneli; `lit` — faqat chiroqlar (nurlanish xaritasi) */
export function rackFront(variant: number, lit: boolean) {
  return make(`rack-${variant}-${lit}`, 256, 768, (g, w, h) => {
    const r = rng(97 + variant * 13);
    g.fillStyle = lit ? '#000000' : '#12161f';
    g.fillRect(0, 0, w, h);
    const unit = 32;
    for (let y = 16; y < h - 24; y += unit) {
      const kind = r();
      if (!lit) {
        g.fillStyle = kind < 0.15 ? '#0b0e14' : '#232a37';
        g.fillRect(12, y, w - 24, unit - 4);
        g.fillStyle = '#0c1018';
        if (kind > 0.5) for (let x = 24; x < 150; x += 8) g.fillRect(x, y + 6, 4, unit - 16);
        else if (kind > 0.15) for (let x = 24; x < 170; x += 25) g.fillRect(x, y + 6, 20, unit - 16);
        g.fillStyle = '#4b5568';
        g.fillRect(12, y, w - 24, 1);
      }
      if (kind < 0.15) continue;
      const count = 3 + Math.floor(r() * 5);
      for (let i = 0; i < count; i++) {
        const c = r();
        g.fillStyle = c > 0.9 ? '#ffb020' : c > 0.5 ? '#3df0a0' : '#46b8ff';
        g.fillRect(180 + i * 8, y + 11, 5, 6);
      }
    }
  });
}

/** Server xonasining ko‘tarma poli: metall plitkalar, ba’zilari teshikli */
export function raisedFloor() {
  return make(
    'floor-raised',
    1024,
    1024,
    (g, w) => {
      const r = rng(101);
      const n = 4;
      const size = w / n;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const tone = 98 + Math.floor(r() * 10);
          g.fillStyle = `rgb(${tone},${tone + 6},${tone + 16})`;
          g.fillRect(x * size, y * size, size, size);
          if ((x * 3 + y) % 5 === 0) {
            g.fillStyle = 'rgba(15,20,30,0.65)';
            for (let py = 28; py < size - 20; py += 20)
              for (let px = 28; px < size - 20; px += 20) {
                g.beginPath();
                g.arc(x * size + px, y * size + py, 4.5, 0, Math.PI * 2);
                g.fill();
              }
          }
          g.strokeStyle = 'rgba(20,26,38,0.8)';
          g.lineWidth = 5;
          g.strokeRect(x * size, y * size, size, size);
          g.strokeStyle = 'rgba(255,255,255,0.14)';
          g.lineWidth = 2;
          g.strokeRect(x * size + 5, y * size + 5, size - 10, size - 10);
        }
    },
    [1, 1],
  );
}

/** Xona rangiga mos yo‘l-yo‘l gilam */
/** Gilam tuki: qator-qator tugunlar */
export function pile() {
  return relief('rug-pile', 512, 512, (g, w, h) => {
    const r = rng(29);
    g.fillStyle = '#808080';
    g.fillRect(0, 0, w, h);
    // Muntazam to‘r uzoqdan chiziq-chiziq bo‘lib ko‘rinadi, shuning uchun tugunlar tartibsiz
    for (let i = 0; i < 9000; i++) {
      const v = 80 + Math.floor(r() * 120);
      g.fillStyle = `rgba(${v},${v},${v},0.55)`;
      g.beginPath();
      g.ellipse(r() * w, r() * h, 4 + r() * 4, 2.5 + r() * 2, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
  });
}

export function stripeRug(accent: string) {
  return make(`rug-stripe-${accent}`, 1024, 512, (g, w, h) => {
    const r = rng(113);
    g.fillStyle = '#e9e2d6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = accent;
    for (const [x, bw] of [[60, 26], [104, 8], [w - 86, 26], [w - 112, 8]] as const) g.fillRect(x, 0, bw, h);
    g.globalAlpha = 0.35;
    for (let y = 40; y < h; y += 72) {
      for (let x = 170; x < w - 170; x += 72) {
        g.beginPath();
        g.moveTo(x, y - 20);
        g.lineTo(x + 20, y);
        g.lineTo(x, y + 20);
        g.lineTo(x - 20, y);
        g.fill();
      }
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(60,40,20,0.08)';
      g.fillRect(r() * w, r() * h, 5, 1);
    }
  });
}

/** Dumaloq gilam: jun rangli yuza, xona rangidagi hoshiya va bargsimon naqsh */
export function roundRug(accent: string) {
  return make(`rug-round-${accent}`, 512, 512, (g, w) => {
    const c = w / 2;
    const r = rng(151);
    g.fillStyle = accent;
    g.fillRect(0, 0, w, w);
    g.fillStyle = '#ece4d6';
    g.beginPath();
    g.arc(c, c, c * 0.9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = accent;
    g.globalAlpha = 0.4;
    for (const [count, radius, size] of [
      [16, 0.72, 26],
      [9, 0.4, 24],
    ] as const)
      for (let i = 0; i < count; i++) {
        g.save();
        g.translate(c, c);
        g.rotate((i / count) * Math.PI * 2);
        g.beginPath();
        g.ellipse(0, -c * radius, size * 0.36, size, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    g.globalAlpha = 1;
    for (let i = 0; i < 6000; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(60,40,20,0.08)';
      g.fillRect(r() * w, r() * w, 4, 1);
    }
  });
}

/** Peshtaxtadagi xona nomi (shaffof fonda) */
export function wallSign(text: string, color: string) {
  return make(`sign-${text}-${color}`, 1024, 128, (g, w, h) => {
    g.fillStyle = color;
    // Hajmli harflar: pastida yumshoq soya
    g.shadowColor = 'rgba(8,10,18,0.5)';
    g.shadowBlur = 7;
    g.shadowOffsetX = 3;
    g.shadowOffsetY = 5;
    g.font = `800 64px ${FONT}`;
    g.letterSpacing = '14px';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text.toUpperCase(), w / 2, h / 2 + 4, w - 40);
  });
}

/** Devor suratlari: uchta kompozitsiya, qo‘shni suratlar takrorlanmaydi */
export function abstractArt(seed = 0) {
  const variant = seed % 3;
  return make(`art-${variant}`, 256, 200, (g, w, h) => {
    g.fillStyle = ['#f4f1de', '#e8eef0', '#f3e4d4'][variant]!;
    g.fillRect(0, 0, w, h);
    const circle = (x: number, y: number, r: number, color: string, from = 0, to = Math.PI * 2) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, r, from, to);
      g.fill();
    };
    if (variant === 0) {
      circle(w * 0.35, h * 0.45, h * 0.22, '#e07a5f');
      g.fillStyle = '#3d5a80';
      g.fillRect(w * 0.55, h * 0.2, w * 0.25, h * 0.55);
      g.fillStyle = '#81b29a';
      g.beginPath();
      g.moveTo(w * 0.1, h * 0.9);
      g.lineTo(w * 0.5, h * 0.55);
      g.lineTo(w * 0.9, h * 0.9);
      g.fill();
    } else if (variant === 1) {
      // Tog‘lar va quyosh
      circle(w * 0.68, h * 0.34, h * 0.15, '#f2b134');
      for (const [color, y, peaks] of [
        ['#9fb8c4', 0.5, [0.2, 0.62]],
        ['#4f7488', 0.62, [0.4, 0.85]],
        ['#27455a', 0.78, [0.15, 0.7]],
      ] as const) {
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(0, h);
        g.lineTo(0, h * (y + 0.12));
        for (const p of peaks) {
          g.lineTo(w * p, h * y);
          g.lineTo(w * (p + 0.2), h * (y + 0.14));
        }
        g.lineTo(w, h * (y + 0.08));
        g.lineTo(w, h);
        g.fill();
      }
    } else {
      // Yarim doiralar — so‘zana naqshiga ishora
      ['#b5573a', '#2a9d8f', '#d9a441', '#3d5a80', '#d1495b', '#81b29a'].forEach((color, i) => {
        const x = w * (0.2 + (i % 3) * 0.3);
        const y = h * (0.42 + Math.floor(i / 3) * 0.4);
        circle(x, y, h * 0.17, color, Math.PI, 0);
        circle(x, y, h * 0.08, '#f3e4d4', Math.PI, 0);
      });
    }
  });
}

export function clockFace(name: string) {
  return make(`clock-${name}`, 256, 256, (g, w) => {
    const c = w / 2;
    g.fillStyle = '#fdfcf7';
    g.beginPath();
    g.arc(c, c, c - 4, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#2b2d42';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const big = i % 5 === 0;
      g.lineWidth = big ? 6 : 2;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * (c - 16), c + Math.sin(a) * (c - 16));
      g.lineTo(c + Math.cos(a) * (c - (big ? 36 : 24)), c + Math.sin(a) * (c - (big ? 36 : 24)));
      g.stroke();
    }
    g.fillStyle = '#2b2d42';
    g.font = `700 22px ${FONT}`;
    g.textAlign = 'center';
    g.fillText(name, c, c + 60);
  });
}

// ---------- Interaktiv obyektlar ----------

type Glyph = (g: CanvasRenderingContext2D, accent: string) => void;

const line = (g: CanvasRenderingContext2D, points: number[][], close = false) => {
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x!, y!) : g.moveTo(x!, y!)));
  if (close) g.closePath();
};

/** Plakat belgilari: markazi (0,0), taxminan 160 px */
const GLYPHS: Record<string, Glyph> = {
  hook: (g, accent) => {
    g.strokeRect(-78, -34, 128, 88);
    line(g, [[-78, -34], [-14, 20], [50, -34]]);
    g.stroke();
    g.strokeStyle = accent;
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(66, -96);
    g.lineTo(66, 34);
    g.arc(36, 34, 30, 0, Math.PI * 0.95);
    g.stroke();
    line(g, [[6, 40], [-6, 14], [26, 22]], true);
    g.fill();
  },
  key: (g, accent) => {
    g.lineWidth = 15;
    g.beginPath();
    g.arc(-48, 0, 36, 0, Math.PI * 2);
    g.stroke();
    line(g, [[-12, 0], [88, 0], [88, 30]]);
    g.stroke();
    line(g, [[56, 0], [56, 24]]);
    g.stroke();
    g.fillStyle = accent;
    g.beginPath();
    g.arc(-48, 0, 9, 0, Math.PI * 2);
    g.fill();
  },
  bill: (g, accent) => {
    line(g, [[-58, -80], [34, -80], [58, -54], [58, 80], [-58, 80]], true);
    g.stroke();
    for (const y of [-40, -12, 16]) {
      line(g, [[-34, y], [34, y]]);
      g.stroke();
    }
    g.fillStyle = accent;
    g.beginPath();
    g.arc(46, 62, 32, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#ffffff';
    line(g, [[32, 62], [43, 74], [62, 50]]);
    g.stroke();
  },
  folder: (g, accent) => {
    line(g, [[-80, 62], [-80, -58], [-26, -58], [-8, -36], [80, -36], [80, 62]], true);
    g.stroke();
    g.fillStyle = accent;
    g.fillRect(-20, 6, 40, 32);
    g.strokeStyle = accent;
    g.beginPath();
    g.arc(0, 6, 13, Math.PI, 0);
    g.stroke();
  },
  bell: (g, accent) => {
    line(g, [[0, -84], [84, 62], [-84, 62]], true);
    g.stroke();
    g.fillStyle = accent;
    g.fillRect(-8, -34, 16, 54);
    g.beginPath();
    g.arc(0, 38, 9, 0, Math.PI * 2);
    g.fill();
  },
  chip: (g, accent) => {
    g.strokeRect(-46, -46, 92, 92);
    for (const k of [-26, 0, 26])
      for (const s of [-1, 1]) {
        line(g, [[k, s * 46], [k, s * 72]]);
        g.stroke();
        line(g, [[s * 46, k], [s * 72, k]]);
        g.stroke();
      }
    g.fillStyle = accent;
    g.fillRect(-20, -20, 40, 40);
  },
  shield: (g, accent) => {
    g.beginPath();
    g.moveTo(0, -84);
    g.bezierCurveTo(26, -64, 52, -56, 72, -54);
    g.bezierCurveTo(74, 16, 46, 62, 0, 88);
    g.bezierCurveTo(-46, 62, -74, 16, -72, -54);
    g.bezierCurveTo(-52, -56, -26, -64, 0, -84);
    g.stroke();
    g.strokeStyle = accent;
    g.lineWidth = 14;
    line(g, [[-32, 0], [-8, 26], [36, -26]]);
    g.stroke();
  },
};

const glyphFor = (title: string): Glyph =>
  GLYPHS[/fishing/i.test(title) ? 'hook' : /kalit|kod/i.test(title) ? 'key' : /to‘lov/i.test(title) ? 'bill' : /arxiv/i.test(title) ? 'folder' : /hodisa/i.test(title) ? 'bell' : /^AI/.test(title) ? 'chip' : 'shield']!;

/** Bosma plakat: sarlavha, belgi va qisqa qoidalar ro‘yxati (matni ochilganda o‘qiladi) */
export function poster(title: string, accent: string) {
  return make(`poster-${title}`, 640, 840, (g, w, h) => {
    g.fillStyle = '#f7f4ee';
    g.fillRect(0, 0, w, h);
    g.fillStyle = accent;
    g.fillRect(0, 0, w, 182);
    g.fillStyle = '#ffffff';
    g.font = `800 68px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(title.toUpperCase(), w / 2, 94, w - 56);
    g.save();
    g.translate(w / 2, 330);
    g.scale(1.22, 1.22);
    g.strokeStyle = '#273246';
    g.fillStyle = accent;
    g.lineWidth = 9;
    g.lineJoin = g.lineCap = 'round';
    glyphFor(title)(g, accent);
    g.restore();
    const r = rng(title.length * 31);
    for (let i = 0; i < 4; i++) {
      const y = 514 + i * 68;
      g.fillStyle = accent;
      g.beginPath();
      g.arc(74, y, 13, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#8b94a3';
      g.fillRect(108, y - 15, 330 + r() * 130, 11);
      g.fillStyle = '#b9c0ca';
      g.fillRect(108, y + 7, 210 + r() * 200, 9);
    }
    g.fillStyle = '#273246';
    g.fillRect(0, h - 40, w, 40);
    const light = g.createLinearGradient(0, 0, w, h);
    light.addColorStop(0, 'rgba(255,255,255,0.1)');
    light.addColorStop(1, 'rgba(30,24,16,0.1)');
    g.fillStyle = light;
    g.fillRect(0, 0, w, h);
  });
}

export function screenUi(kind: string) {
  return make(`screen-${kind}`, 512, 320, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#dff3ff');
    bg.addColorStop(1, '#b9dcf5');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1e293b';
    g.fillRect(0, 0, w, 34);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(20 + i * 18, 17, 6, 0, Math.PI * 2);
      g.fill();
    });
    g.fillStyle = '#ffffff';
    g.fillRect(12, 46, 150, h - 58);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i === 0 ? '#fde68a' : '#e2e8f0';
      g.fillRect(20, 56 + i * 44, 134, 34);
    }
    g.fillStyle = '#ffffff';
    g.fillRect(174, 46, w - 186, h - 58);
    g.fillStyle = '#0f766e';
    g.fillRect(190, 62, 180, 16);
    g.fillStyle = '#94a3b8';
    for (let i = 0; i < 6; i++) g.fillRect(190, 96 + i * 26, w - 230 - (i % 3) * 40, 9);
    g.fillStyle = '#ef4444';
    g.fillRect(w - 110, 62, 80, 22);
  });
}

export function phoneScreen() {
  return make('phone', 128, 256, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#312e81');
    bg.addColorStop(1, '#0f172a');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.beginPath();
    g.roundRect(10, 70, w - 20, 70, 12);
    g.fill();
    g.fillStyle = '#ef4444';
    g.beginPath();
    g.arc(28, 92, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#334155';
    g.fillRect(44, 86, 60, 7);
    g.fillRect(20, 112, 84, 6);
  });
}

export function label(text: string, bg: string, fg = '#ffffff') {
  return make(`label-${text}-${bg}`, 256, 96, (g, w, h) => {
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(0, 0, w, h, 16);
    g.fill();
    g.fillStyle = fg;
    g.font = `800 52px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2, w - 20);
  });
}

export function stickyNote() {
  return make('sticky', 128, 128, (g, w, h) => {
    g.fillStyle = '#ffd166';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#6b5b2e';
    g.font = `700 20px ${FONT}`;
    g.fillText('Parol:', 10, 36);
    g.font = `700 15px ${FONT}`;
    g.fillText('Kompaniya', 10, 66);
    g.fillText('2026!', 10, 88);
  });
}

/** «Bepul kofe!» QR plakati — quishing (QR-fishing) tuzog‘i */
export function qrPoster() {
  return make('qr-poster', 320, 440, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#6f3b1d');
    grad.addColorStop(1, '#3b1f0f');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd166';
    g.font = `900 40px ${FONT}`;
    g.textAlign = 'center';
    g.fillText('☕ BEPUL', w / 2, 58);
    g.fillText('KOFE!', w / 2, 102);
    g.fillStyle = '#ffffff';
    g.fillRect(60, 124, 200, 200);
    // Psevdo-QR: uchta «ko‘z» va tasodifiy modullar
    const r = rng(42);
    const cell = 10;
    for (let y = 0; y < 18; y++) {
      for (let x = 0; x < 18; x++) {
        if (r() > 0.55) {
          g.fillStyle = '#111';
          g.fillRect(70 + x * cell, 134 + y * cell, cell, cell);
        }
      }
    }
    for (const [fx, fy] of [
      [70, 134],
      [190, 134],
      [70, 254],
    ] as const) {
      g.fillStyle = '#111';
      g.fillRect(fx, fy, 60, 60);
      g.fillStyle = '#fff';
      g.fillRect(fx + 8, fy + 8, 44, 44);
      g.fillStyle = '#111';
      g.fillRect(fx + 16, fy + 16, 28, 28);
    }
    g.fillStyle = '#ffffff';
    g.font = `700 19px ${FONT}`;
    g.fillText('Skanerlang va ish hisobingiz', w / 2, 360);
    g.fillText('bilan kiring 👉', w / 2, 386);
    g.fillStyle = '#f2b134';
    g.font = `600 15px ${FONT}`;
    g.fillText('kofe-kompaniya.example', w / 2, 420);
  });
}

export function coffeeDisplay(ready: boolean) {
  return make(`coffee-display-${ready}`, 160, 70, (g, w, h) => {
    g.fillStyle = '#0b1020';
    g.fillRect(0, 0, w, h);
    g.fillStyle = ready ? '#34d399' : '#38bdf8';
    g.font = `800 26px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(ready ? '☕ TAYYOR' : 'ESPRESSO', w / 2, h / 2);
  });
}

// ---------- Effektlar va UI belgilari ----------

export function radialGlow(color = '255,255,255') {
  return make(`glow-${color}`, 128, 128, (g, w) => {
    const grad = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grad.addColorStop(0, `rgba(${color},1)`);
    grad.addColorStop(0.4, `rgba(${color},0.45)`);
    grad.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, w);
  });
}

export function marker() {
  return make('marker', 128, 160, (g, w) => {
    g.shadowColor = 'rgba(255,200,87,0.9)';
    g.shadowBlur = 18;
    g.fillStyle = '#ffc857';
    g.beginPath();
    g.arc(w / 2, 62, 44, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(w / 2 - 16, 100);
    g.lineTo(w / 2 + 16, 100);
    g.lineTo(w / 2, 130);
    g.fill();
    g.shadowBlur = 0;
    g.lineWidth = 7;
    g.strokeStyle = '#ffffff';
    g.beginPath();
    g.arc(w / 2, 62, 44, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#1d2433';
    g.font = `900 64px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('!', w / 2, 66);
  });
}

export function checkBadge() {
  return make('check', 128, 128, (g, w) => {
    g.fillStyle = '#10b981';
    g.beginPath();
    g.arc(w / 2, w / 2, 56, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#fff';
    g.lineWidth = 14;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(36, 66);
    g.lineTo(56, 86);
    g.lineTo(92, 44);
    g.stroke();
  });
}

export function emojiBubble(symbol: string) {
  return make(`emoji-${symbol}`, 160, 170, (g, w) => {
    g.shadowColor = 'rgba(0,0,0,0.25)';
    g.shadowBlur = 12;
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.roundRect(14, 10, w - 28, 120, 40);
    g.fill();
    g.beginPath();
    g.moveTo(w / 2 - 16, 126);
    g.lineTo(w / 2 + 16, 126);
    g.lineTo(w / 2, 152);
    g.fill();
    g.shadowBlur = 0;
    g.font = `72px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(symbol, w / 2, 74);
  });
}

export function sparkleStar() {
  return make('sparkle', 64, 64, (g, w) => {
    const c = w / 2;
    const grad = g.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.3, 'rgba(255,230,150,0.8)');
    grad.addColorStop(1, 'rgba(255,200,87,0)');
    g.fillStyle = grad;
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 ? c * 0.3 : c;
      g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
    }
    g.fill();
  });
}

/** NPC — vektor uslubida chizilgan 2D billboard (rasm yo‘q personajlar uchun) */
export function npcTexture(look: CharacterLook, key: string) {
  return make(`npc-${key}`, 256, 640, (g, w, h) => {
    const cx = w / 2;
    const s = 3.2;
    const P = (x: number, y: number) => [cx + x * s, h - 8 + y * s] as const;
    const fill = (c: number) => (g.fillStyle = hex(c));
    const rr = (x: number, y: number, ww: number, hh: number, r: number, c: number) => {
      fill(c);
      const [px, py] = P(x, y);
      g.beginPath();
      g.roundRect(px, py, ww * s, hh * s, r * s);
      g.fill();
    };
    const circle = (x: number, y: number, r: number, c: number) => {
      fill(c);
      const [px, py] = P(x, y);
      g.beginPath();
      g.arc(px, py, r * s, 0, Math.PI * 2);
      g.fill();
    };
    // Oyoqlar va poyabzal
    rr(-11, -70, 9.5, 66, 3, look.bottom);
    rr(1.5, -70, 9.5, 66, 3, look.bottom);
    rr(-13, -7, 12, 7, 3, look.shoes);
    rr(1, -7, 12, 7, 3, look.shoes);
    // Tana va qo‘llar (yumshoq gradient soya)
    rr(-24, -150, 9, 70, 4, look.top);
    rr(15, -150, 9, 70, 4, look.top);
    circle(-19.5, -78, 5, look.skin);
    circle(19.5, -78, 5, look.skin);
    rr(-18, -158, 36, 92, 10, look.top);
    const [gx, gy] = P(-18, -158);
    const grad = g.createLinearGradient(gx, 0, gx + 36 * s, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0.12)');
    grad.addColorStop(1, 'rgba(0,0,0,0.18)');
    g.fillStyle = grad;
    g.beginPath();
    g.roundRect(gx, gy, 36 * s, 92 * s, 10 * s);
    g.fill();
    // Bo‘yin va bosh
    rr(-4, -166, 8, 10, 2, look.skinShade);
    circle(0, -186, 19, look.hair);
    fill(look.skin);
    const [hx, hy] = P(0, -180);
    g.beginPath();
    g.ellipse(hx, hy, 16 * s, 15.5 * s, 0, 0, Math.PI * 2);
    g.fill();
    if (look.hairStyle === 'bun') circle(0, -210, 9, look.hair);
    fill(look.hair);
    const [fx, fy] = P(-17, -196);
    g.beginPath();
    g.moveTo(fx, fy);
    g.quadraticCurveTo(fx + 17 * s, fy - 14 * s, fx + 34 * s, fy);
    g.quadraticCurveTo(fx + 17 * s, fy - 4 * s, fx, fy + 6 * s);
    g.fill();
    // Ko‘zlar, qosh, tabassum, yonoqlar
    circle(-6, -182, 2.4, 0x2b2b2b);
    circle(6, -182, 2.4, 0x2b2b2b);
    g.fillStyle = 'rgba(224,122,95,0.35)';
    for (const x of [-10, 10]) {
      const [ex, ey] = P(x, -174);
      g.beginPath();
      g.ellipse(ex, ey, 3.5 * s, 2 * s, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = '#9a5b4a';
    g.lineWidth = 2.5;
    const [mx, my] = P(0, -173);
    g.beginPath();
    g.arc(mx, my - 6, 9, 0.2 * Math.PI, 0.8 * Math.PI);
    g.stroke();
  });
}
