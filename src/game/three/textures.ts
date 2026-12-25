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

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

// ---------- Xona ----------

export function woodFloor(night: boolean, walnut = false) {
  return make(
    `floor-${night}-${walnut}`,
    1024,
    1024,
    (g, w, h) => {
      const r = rng(7);
      const plankH = h / 8;
      const tones = night
        ? ['#6b5a47', '#74624d', '#625240', '#7a6650']
        : walnut
          ? ['#8a6244', '#93694a', '#7f593d', '#9a7050']
          : ['#c9a77c', '#d2b088', '#bf9d72', '#d8b991'];
      for (let row = 0; row < 8; row++) {
        let x = -r() * 300;
        while (x < w) {
          const len = 260 + r() * 300;
          g.fillStyle = tones[Math.floor(r() * tones.length)]!;
          g.fillRect(x, row * plankH, len, plankH);
          // Yog‘och tolalari
          g.strokeStyle = night ? 'rgba(0,0,0,0.12)' : 'rgba(110,70,30,0.12)';
          g.lineWidth = 1.5;
          for (let i = 0; i < 5; i++) {
            const yy = row * plankH + 10 + r() * (plankH - 20);
            g.beginPath();
            g.moveTo(x, yy);
            g.bezierCurveTo(x + len * 0.3, yy + (r() - 0.5) * 10, x + len * 0.6, yy + (r() - 0.5) * 10, x + len, yy);
            g.stroke();
          }
          g.fillStyle = 'rgba(0,0,0,0.25)';
          g.fillRect(x, row * plankH, 2, plankH);
          x += len;
        }
        g.fillStyle = 'rgba(0,0,0,0.22)';
        g.fillRect(0, row * plankH, w, 2);
      }
    },
    [3, 2],
  );
}

export function wallPaint(base: string, key: string) {
  return make(
    `wall-${key}`,
    512,
    512,
    (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const r = rng(11);
      for (let i = 0; i < 2500; i++) {
        g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.035})`;
        g.fillRect(r() * w, r() * h, 2, 2);
      }
    },
    [4, 2],
  );
}

/** Silliq tosh plitkalar (qabulxona): katta formatli, nozik tomirli */
export function stoneTiles() {
  return make(
    'floor-stone',
    1024,
    1024,
    (g, w, h) => {
      const r = rng(19);
      const n = 4;
      const size = w / n;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const tone = 226 + Math.floor(r() * 14);
          g.fillStyle = `rgb(${tone},${tone - 4},${tone - 10})`;
          g.fillRect(x * size, y * size, size, size);
          // Marmar tomirlari
          g.strokeStyle = `rgba(150,140,128,${0.12 + r() * 0.1})`;
          g.lineWidth = 1 + r() * 1.5;
          for (let k = 0; k < 3; k++) {
            g.beginPath();
            const sx = x * size + r() * size;
            g.moveTo(sx, y * size);
            g.bezierCurveTo(
              sx + (r() - 0.5) * 120,
              y * size + size * 0.3,
              sx + (r() - 0.5) * 120,
              y * size + size * 0.7,
              sx + (r() - 0.5) * 80,
              (y + 1) * size,
            );
            g.stroke();
          }
        }
      g.fillStyle = 'rgba(120,110,100,0.35)';
      for (let i = 0; i <= n; i++) {
        g.fillRect(i * size - 1, 0, 2, h);
        g.fillRect(0, i * size - 1, w, 2);
      }
    },
    [3, 2],
  );
}

/** Gilam plitkalari (ofis/majlis xonasi): har xil yo‘nalishdagi tola */
export function carpet(base: string) {
  return make(
    `floor-carpet-${base}`,
    512,
    512,
    (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const r = rng(23);
      const n = 4;
      const size = w / n;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const horizontal = (x + y) % 2 === 0;
          for (let i = 0; i < 260; i++) {
            g.strokeStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.03 + r() * 0.05})`;
            g.lineWidth = 1;
            const px = x * size + r() * size;
            const py = y * size + r() * size;
            g.beginPath();
            g.moveTo(px, py);
            g.lineTo(px + (horizontal ? 10 : 0), py + (horizontal ? 0 : 10));
            g.stroke();
          }
          g.strokeStyle = 'rgba(0,0,0,0.08)';
          g.strokeRect(x * size, y * size, size, size);
        }
    },
    [6, 4],
  );
}

/** Terrazzo (kafe burchagi): och asos va rangli toshchalar */
export function terrazzo() {
  return make(
    'floor-terrazzo',
    1024,
    1024,
    (g, w, h) => {
      g.fillStyle = '#efe8dc';
      g.fillRect(0, 0, w, h);
      const r = rng(31);
      const chips = ['#c9b79c', '#9b8f7e', '#d98e6a', '#7fa99b', '#e6d3b3', '#6f6a63'];
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = chips[Math.floor(r() * chips.length)]!;
        const cx = r() * w;
        const cy = r() * h;
        const rad = 2 + r() * 7;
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
    },
    [3, 2],
  );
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

export function brick(base: string) {
  return make(
    `brick-${base}`,
    512,
    512,
    (g, w, h) => {
      const r = rng(61);
      g.fillStyle = 'rgb(196,188,178)';
      g.fillRect(0, 0, w, h);
      const bh = h / 12;
      const bw = w / 5;
      for (let row = 0; row < 12; row++)
        for (let i = -1; i < 6; i++) {
          const x = i * bw + (row % 2 ? bw / 2 : 0);
          g.fillStyle = base;
          g.fillRect(x + 2, row * bh + 2, bw - 4, bh - 4);
          // Chetdagi g‘isht ikkinchi chetda takrorlanadi — tusi ham bir xil bo‘lsin
          const tone = ((((i + 5) % 5) * 7 + row * 13) % 10) / 10;
          g.fillStyle = tone > 0.5 ? `rgba(255,240,220,${(tone - 0.5) * 0.28})` : `rgba(40,10,0,${(0.5 - tone) * 0.3})`;
          g.fillRect(x + 2, row * bh + 2, bw - 4, bh - 4);
        }
      for (let i = 0; i < 3000; i++) {
        g.fillStyle = `rgba(0,0,0,${r() * 0.07})`;
        g.fillRect(r() * w, r() * h, 2, 2);
      }
    },
    [1, 1],
  );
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
    [3, 2],
  );
}

/** Xona rangiga mos yo‘l-yo‘l gilam */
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

export function poster(title: string, accent: string) {
  return make(`poster-${title}`, 320, 420, (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.fillStyle = accent;
    g.fillRect(0, 0, w, 96);
    g.fillStyle = '#fff';
    g.font = `800 34px ${FONT}`;
    g.textAlign = 'center';
    g.fillText(title.toUpperCase(), w / 2, 62, w - 30);
    g.font = `64px ${FONT}`;
    g.fillText('⚠', w / 2, 190);
    g.fillStyle = '#9aa5b1';
    for (let i = 0; i < 6; i++) g.fillRect(36, 236 + i * 26, w - 72 - (i % 2) * 50, 10);
    g.fillStyle = accent;
    g.fillRect(36, h - 46, 90, 14);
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
