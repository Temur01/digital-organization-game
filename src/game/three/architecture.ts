import * as THREE from 'three';
import type { RoomDefinition, RoomTheme, SideFeature } from '../../types/models';
import { box, brickMaterial, cssHex, cyl, M, onWall, std, tiledPlane } from './kit';
import { pottedTuft } from './foliage';
import { floorDepth, ROOM_HALF_W, toX, toZ, WALL_HEIGHT_M } from './space';
import * as tex from './textures';

/** Devorlar kadrdan yuqoriga chiqib ketadi — tepada qora bo‘shliq ko‘rinmaydi */
const FULL_HEIGHT = 6.4;
const SOFFIT_DEPTH = 0.5;
/** createScene3D dagi kamera masofasi */
const CAMERA_Z = 13.9;
const W = ROOM_HALF_W * 2;
/** Deraza chuqurligi: rom devorning tashqi yuzasiga yaqin turadi */
const REVEAL = 0.24;
const SIDE_WINDOW = { h: 1.75, y: 1.95 };
const PLASTER_TILE = 0.9;

const darker = (color: string | number, amount: number) => new THREE.Color(color).multiplyScalar(amount).getHex();
const mixed = (color: string | number, other: number, k: number) => new THREE.Color(color).lerp(new THREE.Color(other), k).getHex();

function buildFloor(theme: RoomTheme, night: boolean, depth: number): THREE.Mesh {
  const surface = (map: THREE.Texture, bumpMap: THREE.Texture, roughness: number, bumpScale: number, mirror = 0, metalness = 0) => {
    const m = std(0xffffff, roughness, metalness, { map, bumpMap, bumpScale });
    // Silliq pollar xonani xira aks ettiradi (roomLight.ts)
    m.userData.mirror = mirror;
    return m;
  };
  const wood = night ? 'night' : theme.floorStyle === 'walnut' ? 'walnut' : 'oak';
  const make = (): THREE.Mesh => {
    switch (theme.floorStyle ?? 'oak') {
      case 'stone':
        return tiledPlane(W, depth, 2.4, surface(tex.stoneTiles(), tex.tileRelief(4, 3), 0.3, 1.2, 1));
      case 'terrazzo':
        return tiledPlane(W, depth, 2.4, surface(tex.terrazzo(), tex.tileRelief(2, 2), 0.32, 0.6, 0.8));
      case 'carpet': {
        const map = tex.carpet(theme.carpetColor ?? (night ? '#3a4560' : '#6b7a86'));
        return tiledPlane(W, depth, 2, surface(map, map, 0.98, 2.4));
      }
      case 'raised':
        return tiledPlane(W, depth, 2.4, surface(tex.raisedFloor(), tex.raisedFloor(), 0.42, 2.2, 0.7, 0.25));
      case 'walnut':
        return tiledPlane(W, depth, tex.PARQUET_TILE, surface(tex.parquet(wood), tex.parquetRelief(), 0.42, 0.9, 0.5), Math.PI / 4);
      default:
        // Taxtalar kameradan deraza tomon yo‘nalgan
        return tiledPlane(W, depth, tex.OAK_TILE, surface(tex.oakFloor(wood), tex.oakRelief(), 0.46, 1.6, 0.45), Math.PI / 2);
    }
  };
  const floor = make();
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = depth / 2;
  floor.receiveShadow = true;
  floor.name = 'floor';
  floor.userData.onFloor = true;
  return floor;
}

interface Hole {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Deraza o‘rinlari kesilgan devor; koordinatalar — metr, x o‘qi devor markazidan */
function wallWithHoles(width: number, holes: Hole[], mat: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape().moveTo(-width / 2, 0).lineTo(width / 2, 0).lineTo(width / 2, FULL_HEIGHT).lineTo(-width / 2, FULL_HEIGHT).closePath();
  for (const { x, y, w, h } of holes)
    shape.holes.push(
      new THREE.Path()
        .moveTo(x - w / 2, y - h / 2)
        .lineTo(x - w / 2, y + h / 2)
        .lineTo(x + w / 2, y + h / 2)
        .lineTo(x + w / 2, y - h / 2)
        .closePath(),
    );
  const geo = new THREE.ShapeGeometry(shape);
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / PLASTER_TILE, uv.getY(i) / PLASTER_TILE);
  const wall = new THREE.Mesh(geo, mat);
  wall.receiveShadow = true;
  return wall;
}

/** Haqiqiy deraza: devor ichiga kirgan o‘rin, qo‘sh rom, tutqich, tokcha va rulonli parda; orqada uzoqdagi shahar */
export function buildWindow(w: number, h: number, room: RoomDefinition, side = false): THREE.Group {
  const night = room.theme.night ?? false;
  const accent = room.theme.accent ?? (night ? 0x7589c7 : 0x3d9b91);
  const g = new THREE.Group();
  const add = (mesh: THREE.Mesh, x: number, y: number, z: number) => {
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(w + (side ? 0.3 : 1.1), h + 0.5), new THREE.MeshBasicMaterial({ map: tex.sky(night), toneMapped: false }));
  // Yon deraza juda qiya ko‘rinadi — manzara oynaga yaqin turadi
  add(sky, 0, 0.05, -REVEAL - (side ? 0.02 : 0.5));

  const plaster = std(mixed(room.theme.wallColor ?? '#e9eef2', 0xffffff, night ? 0.05 : 0.35), 0.9);
  for (const s of [-1, 1]) {
    add(box(0.02, h, REVEAL, plaster, 0), s * (w / 2 + 0.01), 0, -REVEAL / 2);
    if (s > 0) add(box(w + 0.04, 0.02, REVEAL, plaster, 0), 0, h / 2 + 0.01, -REVEAL / 2);
  }

  const frame = std(night ? 0x9aa4bd : 0xf1f2f1, 0.38);
  const z = -REVEAL + 0.07;
  const t = 0.055;
  // Tashqi rom, keyin ikki tavaqa — har biri o‘z hoshiyasi bilan
  for (const s of [-1, 1]) {
    add(box(t, h, 0.1, frame, 0.008), s * (w / 2 - t / 2), 0, z);
    add(box(w, t, 0.1, frame, 0.008), 0, s * (h / 2 - t / 2), z);
  }
  const panes = Math.max(2, Math.round(w / 1.05));
  const pw = (w - t * 2) / panes;
  for (let i = 0; i < panes; i++) {
    const cx = -w / 2 + t + pw * (i + 0.5);
    for (const s of [-1, 1]) {
      add(box(0.042, h - t * 2, 0.07, frame, 0.008), cx + s * (pw / 2 - 0.022), 0, z + 0.025);
      add(box(pw - 0.01, 0.042, 0.07, frame, 0.008), cx, s * (h / 2 - t - 0.02), z + 0.025);
    }
    add(box(0.018, 0.1, 0.03, M.chrome(), 0.006), cx + (i % 2 ? -1 : 1) * (pw / 2 - 0.022), -h * 0.06, z + 0.075);
  }
  const sill = add(box(w + 0.16, 0.035, REVEAL + 0.14, std(night ? 0xa9b2c9 : 0xf4f1ea, 0.3), 0.012), 0, -h / 2 + 0.012, -REVEAL / 2 + 0.07);
  sill.castShadow = true;

  const cloth = M.fabric(night ? 0x56617d : 0xe9e2d3);
  const drop = h * 0.16;
  add(cyl(0.032, 0.032, w - 0.06, cloth, 14), 0, h / 2 - 0.045, -0.06).rotation.z = Math.PI / 2;
  add(box(w - 0.08, drop - 0.05, 0.006, cloth, 0), 0, h / 2 - 0.045 - (drop - 0.05) / 2, -0.036);
  add(box(w - 0.07, 0.024, 0.02, std(accent, 0.5), 0.006), 0, h / 2 - drop, -0.036);
  add(cyl(0.004, 0.004, h * 0.5, frame, 5), w / 2 - 0.03, h / 2 - h * 0.25, -0.02);
  return g;
}

/** Devor va pol tutashgan joylardagi yumshoq soya — xonaga chuqurlik beradi */
function edgeShading(depth: number, night: boolean): THREE.Group {
  const g = new THREE.Group();
  const strip = (w: number, h: number, opacity: number) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex.edgeShade(), transparent: true, opacity: night ? opacity * 0.8 : opacity, depthWrite: false }),
    );
  const floorBack = strip(W, 1.1, 0.55);
  floorBack.rotation.x = -Math.PI / 2;
  floorBack.position.set(0, 0.004, 0.55);
  g.add(floorBack);
  for (const side of [-1, 1]) {
    const floorSide = strip(depth, 1.1, 0.5);
    floorSide.rotation.set(-Math.PI / 2, 0, (side * -Math.PI) / 2);
    floorSide.position.set(side * (ROOM_HALF_W - 0.55), 0.0045, depth / 2);
    const corner = strip(WALL_HEIGHT_M, 1.1, 0.4);
    corner.rotation.z = (side * -Math.PI) / 2;
    corner.position.set(side * (ROOM_HALF_W - 0.55), WALL_HEIGHT_M / 2, 0.008);
    g.add(floorSide, corner);
  }
  // Peshtaxta ostidagi soya
  const under = strip(W, 0.6, 0.5);
  under.position.set(0, WALL_HEIGHT_M - 0.3, 0.009);
  g.add(under);
  return g;
}

/** Xona nomi uchun joy: osma chiroqlarning simlari yozuvni kesib o‘tmasin (kamera istiqboli bilan) */
function signX(room: RoomDefinition): number {
  const cords = room.decor
    .filter((d) => d.kind === 'pendant')
    .map((d) => (toX(d.rect.x + d.rect.width / 2) * (CAMERA_Z - SOFFIT_DEPTH)) / (CAMERA_Z - toZ(d.rect.y + d.rect.height / 2, room)));
  const clearance = (x: number) => Math.min(9, ...cords.map((c) => Math.abs(c - x)));
  const spots = [0, -1.2, 1.2, -2.4, 2.4, -3.4, 3.4];
  return spots.find((x) => clearance(x) > 2) ?? spots.reduce((best, x) => (clearance(x) > clearance(best) ? x : best));
}

/** Osma shift peshtaxtasi: panel choklari, havo panjarasi, yashirin yorug‘lik, xona nomi va devorni yoritadigan chiroqlar */
function soffit(room: RoomDefinition, accentColor: number, night: boolean): THREE.Group {
  const g = new THREE.Group();
  const wall = room.theme.wallColor ?? '#e3e7e0';
  const h = FULL_HEIGHT - WALL_HEIGHT_M;
  const face = SOFFIT_DEPTH;
  const tone = mixed(darker(wall, night ? 0.62 : 0.8), accentColor, night ? 0.1 : 0.16);
  const body = box(W, h, face, std(tone, 0.85), 0);
  body.position.set(0, WALL_HEIGHT_M + h / 2 + 0.05, face / 2);
  g.add(body);
  const seam = std(darker(tone, 0.45), 0.95);
  const label = room.sign ? signX(room) : -99;
  for (let i = 1; i < 6; i++) {
    const x = -ROOM_HALF_W + i * 2;
    if (Math.abs(x - label) < 1.9) continue;
    const groove = box(0.014, h, 0.004, seam, 0);
    groove.position.set(x, WALL_HEIGHT_M + h / 2 + 0.05, face + 0.001);
    g.add(groove);
  }
  const led = box(W, 0.03, 0.03, new THREE.MeshBasicMaterial({ color: night ? accentColor : 0xfff0cf, toneMapped: false }), 0);
  led.position.set(0, WALL_HEIGHT_M + 0.02, face - 0.02);
  const lip = box(W, 0.055, 0.045, std(accentColor, 0.4, 0.1), 0.01);
  lip.position.set(0, WALL_HEIGHT_M + 0.075, face + 0.012);
  g.add(led, lip);

  const wash = new THREE.MeshBasicMaterial({
    map: tex.wallWash(),
    transparent: true,
    opacity: night ? 0.3 : 0.3,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const windows = room.decor.filter((d) => d.kind === 'window').map((d) => [toX(d.rect.x), toX(d.rect.x + d.rect.width)] as const);
  for (let i = 0; i < 5; i++) {
    const x = -ROOM_HALF_W + 1.2 + i * 2.4;
    // Nur deraza ochiqligida «havoda» osilib qolmasin
    if (windows.some(([x0, x1]) => x > x0 - 0.55 && x < x1 + 0.55)) continue;
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.3), wash);
    beam.position.set(x, WALL_HEIGHT_M - 1.15, 0.012);
    g.add(beam);
  }

  if (room.sign) {
    const color = night ? '#dfe7ff' : cssHex(darker(accentColor, 0.55));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.55), new THREE.MeshBasicMaterial({ map: tex.wallSign(room.sign, color), transparent: true }));
    sign.position.set(label, WALL_HEIGHT_M + 0.44, face + 0.012);
    g.add(sign);
  }
  return g;
}

/** Yon devor bezagi: guruhning +z o‘qi xona ichiga qaraydi */
function buildSide(f: SideFeature, room: RoomDefinition, accentColor: number): THREE.Group {
  const night = room.theme.night ?? false;
  const g = new THREE.Group();
  const w = f.width;
  switch (f.kind) {
    case 'window': {
      const win = buildWindow(w, SIDE_WINDOW.h, room, true);
      win.position.y = SIDE_WINDOW.y;
      g.add(win);
      break;
    }
    case 'slats': {
      const h = WALL_HEIGHT_M - 0.1;
      const felt = box(w, h, 0.02, std(night ? 0x1f2533 : 0x34383f, 0.95), 0);
      felt.position.set(0, h / 2, 0.01);
      g.add(felt);
      const n = Math.floor(w / 0.11);
      // Bitta chizish chaqiruvi: reykalar ko‘p, shakli bir xil
      const bats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, h, 0.05), std(night ? 0x8a6a4a : 0xb98a5a, 0.55), n);
      const m = new THREE.Matrix4();
      for (let i = 0; i < n; i++) bats.setMatrixAt(i, m.makeTranslation(-w / 2 + (i + 0.5) * (w / n), h / 2, 0.045));
      g.add(bats);
      break;
    }
    case 'panels': {
      const n = Math.max(1, Math.round(w / 1.1));
      const pw = w / n;
      const trim = std(darker(room.theme.wallColor ?? '#e3e7e0', night ? 1.35 : 0.93), 0.7);
      for (let i = 0; i < n; i++)
        for (const [ph, py] of [
          [1.75, 2.15],
          [0.75, 0.62],
        ] as const) {
          const cx = -w / 2 + pw * (i + 0.5);
          for (const [bw, bh, bx, by] of [
            [pw - 0.2, 0.035, 0, ph / 2],
            [pw - 0.2, 0.035, 0, -ph / 2],
            [0.035, ph, -(pw - 0.2) / 2, 0],
            [0.035, ph, (pw - 0.2) / 2, 0],
          ] as const) {
            const b = box(bw, bh, 0.03, trim, 0);
            b.position.set(cx + bx, py + by, 0.015);
            g.add(b);
          }
        }
      break;
    }
    case 'shelves': {
      const colors = [0xf4f1de, accentColor, 0x3d5a80, 0xd9c3a0, 0x5c6b73];
      for (const y of [1.25, 1.75, 2.25]) {
        const board = box(w, 0.045, 0.28, night ? M.woodDark() : M.wood(), 0.008);
        board.position.set(0, y, 0.14);
        g.add(board);
        let x = -w / 2 + 0.1;
        let k = Math.round(y * 10) + Math.round(f.z);
        while (x < w / 2 - 0.2) {
          if (k % 6 === 5) {
            const plant = pottedTuft(0.12, k);
            plant.position.set(x + 0.09, y + 0.022, 0.14);
            g.add(plant);
            x += 0.3;
          } else {
            const bw = 0.05 + (k % 3) * 0.015;
            const bh = 0.24 + (k % 4) * 0.03;
            const book = box(bw, bh, 0.2, std(colors[k % colors.length]!, 0.75), 0);
            book.position.set(x + bw / 2, y + 0.022 + bh / 2, 0.14);
            g.add(book);
            x += bw + 0.012;
          }
          k++;
        }
      }
      break;
    }
    case 'corkBoard': {
      const h = 1.15;
      const frame = box(w + 0.1, h + 0.1, 0.05, M.wood(), 0.01);
      const board = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(0xffffff, 0.95, 0, { map: tex.corkBoard() }));
      board.position.z = 0.03;
      const holder = new THREE.Group();
      holder.add(frame, board);
      holder.position.set(0, 1.85, 0.03);
      g.add(holder);
      break;
    }
    case 'brick': {
      const wall = tiledPlane(w, WALL_HEIGHT_M, tex.BRICK_TILE, brickMaterial(night));
      wall.position.set(0, WALL_HEIGHT_M / 2, 0.006);
      g.add(wall);
      break;
    }
    case 'glass': {
      const h = WALL_HEIGHT_M - 0.3;
      const beyond = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(night ? 0x24304a : 0xc4d3da, 0.9, 0, { emissive: night ? 0x1a2744 : 0x22303a, emissiveIntensity: 0.6 }));
      beyond.position.set(0, h / 2, 0.008);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(0xeaf6ff, 0.08, 0.1, { transparent: true, opacity: 0.28 }));
      glass.position.set(0, h / 2, 0.05);
      const frost = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.5), std(0xffffff, 0.95, 0, { transparent: true, opacity: 0.55 }));
      frost.position.set(0, 1.25, 0.055);
      g.add(beyond, glass, frost);
      const metal = std(0x1f2937, 0.45, 0.5);
      const cols = Math.max(2, Math.round(w / 1.1));
      for (let i = 0; i <= cols; i++) {
        const bar = box(0.05, h, 0.07, metal, 0);
        bar.position.set(-w / 2 + (w / cols) * i, h / 2, 0.06);
        g.add(bar);
      }
      for (const y of [0.03, h]) {
        const bar = box(w, 0.07, 0.07, metal, 0);
        bar.position.set(0, y, 0.06);
        g.add(bar);
      }
      break;
    }
    case 'art': {
      const n = Math.max(1, Math.round(w / 1.1));
      for (let i = 0; i < n; i++) {
        const holder = new THREE.Group();
        const frame = box(0.86, 1.1, 0.05, std(0x2b2d42, 0.5), 0.01);
        const mat = box(0.78, 1.02, 0.012, std(0xf7f4ee, 0.9), 0);
        mat.position.z = 0.025;
        const art = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.78), std(0xffffff, 0.85, 0, { map: tex.abstractArt(i + Math.round(f.z * 10)) }));
        art.position.z = 0.033;
        holder.add(frame, mat, art);
        holder.position.set(-w / 2 + (w / n) * (i + 0.5), 1.95, 0.03);
        g.add(holder);
      }
      break;
    }
    case 'lightBars': {
      const n = Math.max(1, Math.round(w / 1.2));
      const glow = new THREE.MeshBasicMaterial({ color: accentColor, toneMapped: false });
      for (let i = 0; i < n; i++) {
        const channel = box(0.14, 2.7, 0.03, std(0x141925, 0.6, 0.3), 0);
        const bar = box(0.035, 2.5, 0.02, glow, 0);
        const x = -w / 2 + (w / n) * (i + 0.5);
        channel.position.set(x, 1.6, 0.015);
        bar.position.set(x, 1.6, 0.035);
        g.add(channel, bar);
      }
      break;
    }
  }
  g.traverse((o) => ((o as THREE.Mesh).receiveShadow = true));
  const dir = f.side === 'left' ? -1 : 1;
  g.position.set(dir * ROOM_HALF_W, 0, f.z);
  g.rotation.y = (-dir * Math.PI) / 2;
  return g;
}

/** Xona qobig‘i: pol, devorlar, peshtaxta va yon devor bezaklari */
export function buildShell(room: RoomDefinition): THREE.Group {
  const g = new THREE.Group();
  const theme = room.theme;
  const night = theme.night ?? false;
  const depth = floorDepth(room) + 0.4;
  const accentColor = theme.accent ?? (night ? 0x7589c7 : 0x3d9b91);

  g.add(buildFloor(theme, night, depth));

  const wallColor = theme.wallColor ?? (night ? '#4a5573' : '#e9eef2');
  const wallMat = std(wallColor, 0.9, 0, { bumpMap: tex.plaster(), bumpScale: 0.7 });
  const backHoles = room.decor.filter((d) => d.kind === 'window').map((d) => {
    const p = onWall(d.rect, room);
    return { x: p.cx, y: p.cy, w: p.w, h: p.h };
  });
  g.add(wallWithHoles(W, backHoles, wallMat));
  for (const side of [-1, 1]) {
    const holes = (room.sides ?? [])
      .filter((f) => f.kind === 'window' && f.side === (side < 0 ? 'left' : 'right'))
      .map((f) => ({ x: side * (f.z - depth / 2), y: SIDE_WINDOW.y, w: f.width, h: SIDE_WINDOW.h }));
    const wall = wallWithHoles(depth, holes, wallMat);
    wall.position.set(side * ROOM_HALF_W, 0, depth / 2);
    wall.rotation.y = -side * (Math.PI / 2);
    g.add(wall);
  }

  // Pastki panel (wainscoting) yoki faqat plintus — uch devor bo‘ylab
  const wainscot = theme.wainscot === undefined ? (night ? 0x37415c : 0x2f6f73) : theme.wainscot;
  const baseH = wainscot === null ? 0.11 : 0.9;
  const baseMat = std(wainscot ?? (night ? darker(wallColor, 0.7) : 0xf7f7f5), 0.6);
  const railMat = std(night ? darker(wallColor, 1.5) : 0xf4f1ea, 0.5);
  const addBase = (length: number, place: (o: THREE.Object3D, inset: number) => void) => {
    const panel = box(length, baseH, 0.036, baseMat, 0.01);
    panel.position.y = baseH / 2;
    place(panel, 0.02);
    g.add(panel);
    if (wainscot === null) return;
    const rail = box(length, 0.05, 0.06, railMat, 0);
    rail.position.y = baseH + 0.02;
    place(rail, 0.035);
    g.add(rail);
  };
  addBase(W, (o, inset) => (o.position.z = inset));
  for (const side of [-1, 1])
    addBase(depth, (o, inset) => {
      o.rotation.y = Math.PI / 2;
      o.position.x = side * (ROOM_HALF_W - inset);
      o.position.z = depth / 2;
    });

  g.add(soffit(room, accentColor, night), edgeShading(depth, night));
  for (const f of room.sides ?? []) g.add(buildSide(f, room, accentColor));
  return g;
}
