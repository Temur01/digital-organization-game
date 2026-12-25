import * as THREE from 'three';
import type { DecorItem, DeskStyle, RoomDefinition } from '../../types/models';
import { bentPanel, box, cyl, footprint, M, mug, shadowed, slab, std, SURFACE_Y, tapered, type Built } from './kit';
import { blades, pottedTuft, shrub, tuft } from './foliage';
import { GRAIN, grained } from './surface';
import * as tex from './textures';

export const accentOf = (room: RoomDefinition) => room.theme.accent ?? 0x2f6f73;
export const tinted = (color: number, lightness: number) => new THREE.Color(color).multiplyScalar(lightness).getHex();

const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T => {
  o.position.set(x, y, z);
  return o;
};

/** Stol yuzasi: har bir xonaning o‘z yog‘och tusi */
function deskTop(room: RoomDefinition): THREE.MeshStandardMaterial {
  switch (room.theme.desk) {
    case 'walnut':
      return grained(std(0x7f5438, 0.45), GRAIN.wood);
    case 'white':
      return std(0xf1f2f3, 0.4);
    case 'black':
      return std(0x232936, 0.4, 0.1);
    default:
      return grained(std(0xb98350, 0.5), GRAIN.wood);
  }
}

/** Tortmali tumba: ichkariga tortilgan poycha, alohida old qismlar va tutqichlar */
function pedestal(w: number, h: number, d: number, body: THREE.Material, front: THREE.Material, rows = 3): THREE.Group {
  const g = new THREE.Group();
  const kick = 0.07;
  g.add(at(box(w - 0.06, kick, d - 0.1, std(0x1b2230, 0.7), 0), 0, kick / 2, -0.02), at(box(w, h - kick, d, body, 0.012), 0, kick + (h - kick) / 2, 0));
  const rh = (h - kick - 0.03) / rows;
  for (let i = 0; i < rows; i++) {
    const y = kick + 0.015 + rh * (i + 0.5);
    g.add(at(box(w - 0.035, rh - 0.022, 0.022, front, 0.006), 0, y, d / 2 + 0.01), at(box(w * 0.34, 0.016, 0.022, M.chrome(), 0.005), 0, y + rh * 0.24, d / 2 + 0.03));
  }
  return g;
}

/** Stol tayanchi: `h` — yuzaning pastki qirrasi */
function supports(style: DeskStyle, w: number, d: number, h: number, room: RoomDefinition, wood: THREE.MeshStandardMaterial, drawers: boolean): THREE.Group {
  const g = new THREE.Group();
  const metal = M.metal();
  const accent = std(tinted(accentOf(room), 0.75), 0.6);
  switch (style) {
    case 'frame': {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) g.add(at(box(0.05, h, 0.05, metal, 0.01), sx * (w / 2 - 0.08), h / 2, sz * (d / 2 - 0.08)));
        g.add(at(box(0.04, 0.05, d - 0.2, metal, 0), sx * (w / 2 - 0.08), h - 0.03, 0));
      }
      if (drawers) {
        g.add(at(box(w - 0.2, 0.42, 0.03, accent, 0.01), 0, h - 0.21, -d / 2 + 0.06));
        g.add(at(pedestal(0.42, h - 0.04, d - 0.24, M.white(), M.white()), w / 2 - 0.34, 0, 0));
      }
      break;
    }
    case 'pedestal': {
      // Bir yonda polgacha tumba, ikkinchisida yaxlit yon devor
      g.add(at(pedestal(0.52, h, d - 0.14, wood, M.white()), w / 2 - 0.3, 0, 0));
      g.add(at(box(0.06, h, d - 0.12, wood, 0.012), -w / 2 + 0.08, h / 2, 0));
      g.add(at(box(w - 0.62, 0.46, 0.03, accent, 0.008), -0.22, h - 0.25, -d / 2 + 0.16));
      break;
    }
    case 'executive': {
      // Rahbar stoli: ikki tumba va yog‘och old to‘siq
      const front = wood.clone();
      front.color.multiplyScalar(1.18);
      for (const sx of [-1, 1]) g.add(at(pedestal(0.58, h, d - 0.12, wood, grained(front, GRAIN.wood)), sx * (w / 2 - 0.34), 0, 0));
      g.add(at(box(w - 1.2, h - 0.16, 0.04, wood, 0.008), 0, h / 2 + 0.08, -d / 2 + 0.2));
      g.add(at(box(w - 1.24, 0.1, d - 0.3, wood, 0.01), 0, h - 0.05, 0));
      g.add(at(box(0.2, 0.016, 0.022, M.chrome(), 0.005), 0, h - 0.05, d / 2 - 0.14));
      break;
    }
    case 'panel': {
      // Mehmonga qaragan stol: old to‘siq ichkariga tortilgan, yon devorlar yaxlit
      for (const sx of [-1, 1]) g.add(at(box(0.07, h, d - 0.1, wood, 0.012), sx * (w / 2 - 0.07), h / 2, 0));
      g.add(at(box(w - 0.2, h - 0.2, 0.035, accent, 0.008), 0, h / 2 + 0.08, d / 2 - 0.22));
      g.add(at(box(w - 0.2, 0.035, 0.05, M.chrome(), 0.006), 0, 0.17, d / 2 - 0.21));
      break;
    }
    case 'bench': {
      // Laboratoriya stoli: T-shaklli oyoqlar va stol ostidagi kabel novi
      for (const sx of [-1, 1]) {
        const x = sx * (w / 2 - 0.24);
        g.add(at(slab(0.09, 0.035, d - 0.12, 0.04, metal), x, 0.0175, 0), at(box(0.075, h - 0.05, 0.13, metal, 0.02), x, h / 2, -0.06), at(box(0.06, 0.05, d - 0.22, metal, 0.01), x, h - 0.025, 0));
      }
      g.add(at(box(w - 0.55, 0.1, 0.16, std(0xc7ccd4, 0.45, 0.4), 0.03), 0, h - 0.13, -d / 2 + 0.24));
      g.add(at(box(w - 0.3, 0.3, 0.02, accent, 0.008), 0, h - 0.17, -d / 2 + 0.1));
      break;
    }
    case 'trestle': {
      // Echki oyoqlar: ikki yonda «A» va ularni bog‘lovchi uzun yog‘och
      for (const sx of [-1, 1]) {
        const x = sx * (w / 2 - 0.32);
        const spread = d * 0.3;
        for (const sz of [-1, 1]) {
          const leg = box(0.065, Math.hypot(h, spread), 0.065, wood, 0.01);
          leg.rotation.x = -sz * Math.atan2(spread, h);
          g.add(at(leg, x, h / 2, sz * (spread / 2 + 0.04)));
        }
        g.add(at(box(0.05, 0.05, d * 0.36, wood, 0.01), x, h * 0.36, 0), at(box(0.09, 0.05, d * 0.7, wood, 0.01), x, h - 0.025, 0));
      }
      g.add(at(box(w - 0.6, 0.075, 0.045, wood, 0.01), 0, h * 0.36, 0));
      break;
    }
    case 'home': {
      // Uy stoli: konussimon qiya oyoqlar va yupqa tortma
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const leg = cyl(0.034, 0.018, h, wood, 12);
          leg.rotation.set(-sz * 0.08, 0, sx * 0.08);
          g.add(at(leg, sx * (w / 2 - 0.15), h / 2, sz * (d / 2 - 0.13)));
        }
      const apron = 0.11;
      const front = grained(wood.clone(), GRAIN.wood);
      front.color.multiplyScalar(1.18);
      g.add(at(box(w - 0.32, apron, d - 0.26, wood, 0.012), 0, h - apron / 2, 0));
      if (drawers)
        for (const sx of [-1, 1]) {
          const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), std(0xb08d57, 0.35, 0.7));
          g.add(at(box((w - 0.4) / 2 - 0.02, apron - 0.03, 0.02, front, 0.006), (sx * (w - 0.4)) / 4, h - apron / 2, d / 2 - 0.125), at(knob, (sx * (w - 0.4)) / 4, h - apron / 2, d / 2 - 0.1));
        }
      break;
    }
  }
  return g;
}

/** Qog‘ozlar dastasi: har varag‘i biroz siljigan, ustkisida matn qatorlari */
function sheets(count: number, turn: number): THREE.Group {
  const g = new THREE.Group();
  const paper = std(0xf7f5f0, 0.9);
  const ink = std(0x8d96a5, 0.9);
  for (let i = 0; i < count; i++) {
    const sheet = box(0.21, 0.003, 0.29, paper, 0);
    sheet.rotation.y = turn + Math.sin(i * 5.1) * 0.12;
    g.add(at(sheet, Math.sin(i * 3.7) * 0.012, 0.0025 + i * 0.0035, Math.cos(i * 2.3) * 0.01));
  }
  const text = new THREE.Group();
  text.rotation.y = turn + Math.sin((count - 1) * 5.1) * 0.12;
  for (let i = 0; i < 8; i++) {
    const w = i === 0 ? 0.09 : 0.15 - ((i * 7) % 4) * 0.014;
    text.add(at(box(w, 0.0008, i === 0 ? 0.01 : 0.005, ink, 0), -0.075 + w / 2, count * 0.0035 + 0.001, -0.115 + i * 0.026));
  }
  g.add(text);
  return g;
}

/** Muqova va ichidagi varaqlar bloki alohida: kitob g‘isht bo‘lib ko‘rinmaydi */
export function lyingBook(w: number, h: number, d: number, color: number): THREE.Group {
  const g = new THREE.Group();
  const cover = std(color, 0.6);
  g.add(
    at(box(w, 0.004, d, cover, 0), 0, 0.002, 0),
    at(box(w, 0.004, d, cover, 0), 0, h - 0.002, 0),
    at(box(0.005, h, d, cover, 0), -w / 2, h / 2, 0),
    at(box(w - 0.012, h - 0.008, d - 0.014, std(0xf3ecdd, 0.95), 0), -0.002, h / 2, 0),
  );
  return g;
}

/** Ish stolidagi mayda narsalar; tarkibi stoldan stolga farq qiladi */
function deskProps(w: number, d: number, y: number, room: RoomDefinition, seed: number): THREE.Group {
  const g = new THREE.Group();
  const accent = tinted(accentOf(room), 0.35);
  const m = mug([0xd1495b, 0x2a9d8f, 0xf2b134][seed % 3]!);
  g.add(at(cyl(0.055, 0.055, 0.006, std(0x9a7550, 0.9), 20), -w / 2 + 0.35, y + 0.003, d * 0.15), at(m.object, -w / 2 + 0.35, y + 0.006, d * 0.15));
  const set = seed % 3;
  const [x, z] = [-w / 2 + 0.72, d * 0.17];
  if (set === 0) g.add(at(sheets(5, 0.25), x, y, z));
  else if (set === 1) {
    // Daftar va ustida ruchka
    const book = lyingBook(0.17, 0.016, 0.24, accent);
    book.rotation.y = 0.18;
    const pen = cyl(0.005, 0.005, 0.15, std(0x1b2333, 0.35, 0.4), 8);
    pen.rotation.set(Math.PI / 2, 0, 0.5);
    g.add(at(sheets(3, -0.12), x + 0.05, y, z), at(book, x - 0.05, y + 0.012, z), at(pen, x - 0.03, y + 0.034, z));
  } else {
    const [low, high] = [lyingBook(0.2, 0.034, 0.27, 0x3d5a80), lyingBook(0.17, 0.026, 0.23, 0xc8553d)];
    low.rotation.y = 0.1;
    high.rotation.y = -0.16;
    // Ko‘zoynak
    const wire = std(0x1b2333, 0.35, 0.4);
    const glasses = new THREE.Group();
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.003, 5, 16), wire);
      ring.rotation.x = -0.5;
      glasses.add(at(ring, s * 0.028, 0.02, 0), at(box(0.003, 0.003, 0.1, wire, 0), s * 0.05, 0.02, -0.05));
    }
    g.add(at(low, x, y, z), at(high, x, y + 0.034, z), at(glasses, x, y + 0.06, z + 0.03));
  }
  // Stol to‘shamasi: charm, qirrasi biroz ko‘tarilgan
  g.add(at(box(0.92, 0.006, 0.4, std(accent, 0.72), 0.003), 0, y + 0.003, d * 0.12));
  g.add(at(cyl(0.04, 0.035, 0.1, std(0x232936, 0.5), 16), w / 2 - 0.3, y + 0.05, -d * 0.22));
  [0xf2b134, 0xd1495b, 0x3d5a80].forEach((c, i) => {
    const pen = cyl(0.006, 0.006, 0.17, std(c, 0.5), 6);
    pen.rotation.z = (i - 1) * 0.18;
    g.add(at(pen, w / 2 - 0.315 + i * 0.015, y + 0.11, -d * 0.22));
  });
  if (!room.theme.night) {
    g.add(at(pottedTuft(0.11, seed), -w / 2 + 0.2, y, -d * 0.25));
    return g;
  }
  // Kechqurun: iliq stol chirog‘i o‘z yorug‘lik doirasi bilan
  const lamp = new THREE.Group();
  const dark = std(0x1f2937, 0.4, 0.5);
  const arm = cyl(0.012, 0.012, 0.42, dark, 8);
  arm.rotation.z = -0.25;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.12, 20, 1, true), std(0x1f2937, 0.4, 0.5, { side: THREE.DoubleSide }));
  head.rotation.z = 0.6;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe2b0, toneMapped: false }));
  const pool = new THREE.PointLight(0xffc98a, 1.7, 2.8, 1.5);
  lamp.add(at(cyl(0.08, 0.09, 0.02, dark, 20), 0, 0.01, 0), at(arm, 0.05, 0.21, 0), at(head, 0.13, 0.42, 0), at(bulb, 0.15, 0.39, 0), at(pool, 0.2, 0.3, 0.1));
  g.add(at(lamp, -w / 2 + 0.2, y, -d * 0.2));
  return g;
}

export function buildWorkSurface(item: DecorItem, room: RoomDefinition, seed: number): Built {
  const f = footprint(item.rect, room);
  const desk = item.kind === 'desk';
  const style = item.style ?? 'frame';
  const y = desk ? SURFACE_Y.desk : SURFACE_Y.table;
  const wood = desk ? deskTop(room) : grained(std(0xd9c3a0, 0.5), GRAIN.wood);
  const thick = style === 'executive' ? 0.085 : style === 'bench' || style === 'home' ? 0.045 : 0.06;
  const g = new THREE.Group();
  const top = style === 'bench' || style === 'home' ? slab(f.w, thick, f.d, 0.09, wood) : box(f.w, thick, f.d, wood, 0.02);
  g.add(at(top, 0, y - thick / 2, 0), supports(style, f.w, f.d, y - thick, room, wood, desk));
  if (desk) g.add(deskProps(f.w, f.d, y, room, seed));
  g.position.set(f.cx, 0, f.cz);
  return { object: shadowed(g) };
}

/** Qabulxona peshtaxtasi: yumaloq burchaklar, ichkariga tortilgan poycha va mehmon uchun baland tokcha */
export function buildCounter(item: DecorItem, room: RoomDefinition): Built {
  const f = footprint(item.rect, room);
  const g = new THREE.Group();
  const d = f.d * 0.7;
  const r = 0.3;
  const front = d / 2;
  const flat = f.w - r * 2 - 0.06;
  const kick = 0.13;
  const y = SURFACE_Y.counter;
  g.add(at(slab(f.w - 0.16, kick, d - 0.16, r - 0.06, std(0x141925, 0.6)), 0, kick / 2, 0));
  g.add(at(slab(f.w, y - 0.06 - kick, d, r, std(0x2a3342, 0.55)), 0, kick + (y - 0.06 - kick) / 2, 0));
  g.add(at(box(flat, 0.56, 0.03, std(accentOf(room), 0.5), 0.01), 0, 0.56, front + 0.01));
  g.add(at(box(flat, 0.02, 0.02, new THREE.MeshBasicMaterial({ color: 0xffe2b0, toneMapped: false }), 0), 0, kick + 0.05, front + 0.01));
  g.add(at(slab(f.w + 0.08, 0.06, d + 0.14, r + 0.04, std(0xf1f3f5, 0.25)), 0, y - 0.03, 0));
  // Tokcha chetda: kompyuter va xodimni to‘smaydi
  const wood = room.theme.desk === 'walnut' ? M.woodDark() : M.wood();
  const lw = f.w * 0.32;
  const lx = f.w / 2 - r - lw / 2 + 0.08;
  g.add(at(slab(lw, 0.04, 0.34, 0.06, wood), lx, y + 0.15, front - 0.1));
  for (const sx of [-1, 1]) g.add(at(box(0.035, 0.13, 0.2, M.metal(), 0.008), lx + sx * (lw / 2 - 0.1), y + 0.065, front - 0.12));
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.32),
    new THREE.MeshBasicMaterial({ map: tex.label(room.id === 'station' ? 'MA’LUMOT' : 'QABULXONA', '#1b2230', '#fff4de'), transparent: true }),
  );
  g.add(at(sign, 0, 0.56, front + 0.03));
  g.position.set(f.cx, 0, f.cz);
  return { object: shadowed(g) };
}

/** Majlis stuli: egilgan yaxlit suyanchiq va qiya oyoqlar */
function meetingChair(color: number): THREE.Group {
  const g = new THREE.Group();
  const shell = std(color, 0.55);
  g.add(at(slab(0.48, 0.05, 0.46, 0.12, shell), 0, 0.46, 0));
  g.add(at(slab(0.4, 0.03, 0.38, 0.1, M.fabric(tinted(color, 0.75))), 0, 0.495, 0.01));
  const back = bentPanel(0.5, 0.42, 0.04, 0.09, shell);
  back.rotation.x = -0.14;
  g.add(at(back, 0, 0.73, -0.23));
  for (const sx of [-1, 1]) {
    g.add(at(box(0.03, 0.16, 0.03, M.metal(), 0), sx * 0.13, 0.52, -0.21));
    for (const sz of [-1, 1]) {
      const leg = cyl(0.016, 0.011, 0.45, M.metal(), 8);
      leg.rotation.set(-sz * 0.12, 0, sx * 0.12);
      g.add(at(leg, sx * 0.19, 0.22, sz * 0.17));
    }
  }
  return g;
}

export function buildMeetingTable(item: DecorItem, room: RoomDefinition, seed: number): Built {
  const f = footprint(item.rect, room);
  const g = new THREE.Group();
  const y = SURFACE_Y.meetingTable;
  const wood = grained(std(0x7f5a3e, 0.45), GRAIN.wood);
  const steel = std(0x1f2937, 0.4, 0.5);
  g.add(at(slab(f.w, 0.055, f.d, Math.min(0.5, f.d * 0.36), wood), 0, y - 0.0275, 0));
  g.add(at(slab(f.w - 0.3, 0.05, f.d - 0.3, Math.min(0.4, f.d * 0.3), steel), 0, y - 0.08, 0));
  for (const sx of [-1, 1]) {
    const x = sx * f.w * 0.27;
    g.add(at(slab(0.5, 0.04, f.d * 0.62, 0.16, steel), x, 0.02, 0));
    g.add(at(slab(0.24, y - 0.14, f.d * 0.34, 0.1, wood), x, 0.04 + (y - 0.14) / 2, 0));
  }
  g.add(at(box(f.w * 0.54, 0.1, 0.05, steel, 0.01), 0, 0.42, 0));
  // Markazdagi kabel qopqog‘i
  g.add(at(slab(0.36, 0.008, 0.12, 0.03, steel), f.w * 0.1, y + 0.002, 0));

  // Stulchalar: devor tomonda va ikki uchida (old tomoni o‘yinchi uchun ochiq)
  const chairColor = room.theme.night ? 0x475569 : [0xe9e4dc, 0x3f4b5b][seed % 2]!;
  const n = Math.max(2, Math.floor((f.w - 0.4) / 0.72));
  const step = (f.w - 0.4) / n;
  for (let i = 0; i < n; i++) g.add(at(meetingChair(chairColor), -f.w / 2 + 0.2 + step * (i + 0.5), 0, -f.d / 2 - 0.22));
  for (const sx of [-1, 1]) {
    const c = meetingChair(chairColor);
    c.rotation.y = (sx * Math.PI) / 2;
    g.add(at(c, sx * (f.w / 2 + 0.28), 0, 0));
  }
  // Stol ustida: shisha suv va tort
  const water = cyl(0.035, 0.035, 0.2, std(0xbfe3f5, 0.05, 0, { transparent: true, opacity: 0.45 }), 16);
  const cake = new THREE.Group();
  cake.add(at(cyl(0.2, 0.2, 0.14, std(0xf5e6d3, 0.7), 32), 0, 0.07, 0), at(cyl(0.205, 0.205, 0.03, std(0xf472b6, 0.4), 32), 0, 0.15, 0));
  for (let i = 0; i < 5; i++) cake.add(at(cyl(0.008, 0.008, 0.08, std(0xfbbf24, 0.5), 6), Math.cos(i * 1.26) * 0.11, 0.2, Math.sin(i * 1.26) * 0.11));
  g.add(at(water, -f.w / 2 + 0.6, y + 0.1, 0), at(cake, -f.w * 0.15, y, 0.02));
  g.position.set(f.cx, 0, f.cz);
  return { object: shadowed(g) };
}

/** Ish kursisi: egilgan suyanchiq, tirsakqo‘ygich va besh g‘ildirakli asos */
export function buildTaskChair(item: DecorItem, room: RoomDefinition, seed: number): Built {
  const f = footprint(item.rect, room);
  const g = new THREE.Group();
  const fabric = M.fabric(room.theme.night ? 0x2f3a55 : tinted(accentOf(room), 0.5));
  const metal = M.metal();
  g.add(at(slab(0.52, 0.09, 0.5, 0.14, fabric), 0, 0.48, 0), at(slab(0.4, 0.03, 0.36, 0.08, metal), 0, 0.42, 0));
  const back = bentPanel(0.48, 0.54, 0.06, -0.08, fabric);
  back.rotation.x = 0.1;
  g.add(at(back, 0, 0.87, 0.27));
  const spine = box(0.06, 0.42, 0.03, metal, 0.01);
  spine.rotation.x = 0.1;
  g.add(at(spine, 0, 0.6, 0.29), at(cyl(0.025, 0.025, 0.32, M.chrome()), 0, 0.26, 0), at(cyl(0.05, 0.06, 0.06, metal, 16), 0, 0.09, 0));
  for (const sx of [-1, 1]) g.add(at(box(0.03, 0.22, 0.04, metal, 0.008), sx * 0.28, 0.58, 0.06), at(box(0.06, 0.03, 0.26, metal, 0.014), sx * 0.28, 0.7, 0.03));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = box(0.3, 0.03, 0.045, metal, 0.01);
    leg.rotation.set(0, -a, -0.08);
    const wheel = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), metal);
    g.add(at(leg, Math.cos(a) * 0.15, 0.075, Math.sin(a) * 0.15), at(wheel, Math.cos(a) * 0.29, 0.032, Math.sin(a) * 0.29));
  }
  g.position.set(f.cx, 0, f.cz);
  g.rotation.y = Math.PI + (seed % 2 ? 0.25 : -0.2);
  return { object: shadowed(g) };
}

export function buildSofa(item: DecorItem, room: RoomDefinition): Built {
  const f = footprint(item.rect, room);
  const g = new THREE.Group();
  const color = room.theme.night ? 0x3b4a6b : new THREE.Color(accentOf(room)).lerp(new THREE.Color(0xc9bda9), 0.62).getHex();
  const fabric = M.fabric(color);
  const cushionMat = M.fabric(new THREE.Color(color).offsetHSL(0, 0, 0.05).getHex());
  const w = f.w;
  const d = Math.min(f.d, 0.95);
  const armW = 0.17;
  g.add(at(box(w - 0.06, 0.2, d - 0.06, fabric, 0.05), 0, 0.25, 0));
  const back = box(w - armW, 0.52, 0.16, fabric, 0.07);
  back.rotation.x = -0.1;
  g.add(at(back, 0, 0.58, -d / 2 + 0.12));
  for (const sx of [-1, 1]) {
    // Tirsakqo‘ygich pastga torayadi va tashqariga ozgina og‘gan
    const arm = tapered(box(armW, 0.46, d - 0.04, fabric, 0.075), 0.8, 0.94);
    arm.rotation.z = -sx * 0.05;
    g.add(at(arm, sx * (w / 2 - armW / 2 - 0.01), 0.41, 0));
  }
  const inner = w - armW * 2 - 0.04;
  const n = Math.max(2, Math.round(inner / 0.75));
  const cw = inner / n;
  for (let i = 0; i < n; i++) {
    const x = -inner / 2 + cw * (i + 0.5);
    const rest = box(cw - 0.025, 0.36, 0.17, cushionMat, 0.075);
    rest.rotation.x = -0.2;
    g.add(at(box(cw - 0.02, 0.17, d - 0.26, cushionMat, 0.07), x, 0.42, 0.1), at(rest, x, 0.65, -d / 2 + 0.27));
  }
  const pillow = box(0.36, 0.32, 0.12, M.fabric(room.theme.accent ?? 0xd1495b), 0.06);
  pillow.rotation.set(-0.3, 0.3, 0.12);
  g.add(at(pillow, -inner / 2 + 0.22, 0.66, -d / 2 + 0.44));
  if (room.theme.night) {
    const second = box(0.3, 0.28, 0.11, M.fabric(0xe9e2d6), 0.05);
    second.rotation.set(-0.3, -0.35, -0.1);
    g.add(at(second, inner / 2 - 0.2, 0.64, -d / 2 + 0.44));
  }
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const leg = cyl(0.028, 0.018, 0.16, M.woodDark(), 10);
      leg.rotation.set(-sz * 0.12, 0, sx * 0.12);
      g.add(at(leg, sx * (w / 2 - 0.16), 0.08, sz * (d / 2 - 0.14)));
    }
  g.position.set(f.cx, 0, f.cz);
  return { object: shadowed(g) };
}

/** Past yashil to‘siq: pastga toraygan nov, tuproq va har xil balandlikdagi o‘simliklar */
export function buildPlanter(item: DecorItem, room: RoomDefinition, seed: number): Built {
  const f = footprint(item.rect, room);
  const g = new THREE.Group();
  const d = Math.min(f.d, 0.42);
  const h = 0.44;
  const shell = std(room.theme.night ? 0x2b3346 : 0xf1ede6, 0.7);
  g.add(at(box(f.w - 0.24, 0.06, d - 0.16, std(0x1b2230, 0.7), 0), 0, 0.03, 0));
  // Uzun nov bir necha bo‘limdan iborat
  const parts = Math.max(1, Math.round(f.w / 1.5));
  const pw = f.w / parts;
  for (let i = 0; i < parts; i++) {
    const x = -f.w / 2 + pw * (i + 0.5);
    g.add(at(tapered(box(pw - 0.03, h, d, shell, 0.025), 1 - 0.1 / pw, 0.76), x, 0.05 + h / 2, 0));
    g.add(at(box(pw - 0.11, 0.012, d - 0.08, std(0x3b2a1e, 1), 0), x, 0.05 + h + 0.004, 0));
  }
  // O‘simliklar guruh-guruh: baland sansevieriya orqada, butalar oldinda, orasida osilgan barglar
  const n = Math.max(3, Math.round(f.w / 0.2));
  for (let i = 0; i < n; i++) {
    const x = -f.w / 2 + 0.1 + ((f.w - 0.2) / n) * (i + 0.5);
    const k = (i * 5 + seed) % 7;
    const back = k % 3 === 0;
    const plant = back ? blades(0.5 + (k % 4) * 0.07, i + seed, 9) : k % 3 === 1 ? shrub(0.15 + (k % 2) * 0.03, 0.28 + (k % 4) * 0.03, 52, i + seed) : tuft(0.2, i + seed, 18);
    // Barglar novdan ozgina osiladi, lekin jihoz izidan chiqib ketmaydi
    const leaves = new THREE.Box3().setFromObject(plant);
    const edge = f.w / 2 + 0.05;
    const inside = Math.min(Math.max(x, -edge - leaves.min.x), edge - leaves.max.x);
    g.add(at(plant, inside, h + 0.03, back ? -d * 0.14 : d * 0.1 * ((i % 3) - 0.6)));
  }
  g.position.set(f.cx, 0, f.cz);
  return { object: shadowed(g) };
}
