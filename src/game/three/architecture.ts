import * as THREE from 'three';
import type { RoomDefinition, RoomTheme, SideFeature } from '../../types/models';
import { box, cssHex, cyl, M, shadowed, std, tiledPlane } from './kit';
import { floorDepth, ROOM_HALF_W, toX, toZ, WALL_HEIGHT_M } from './space';
import * as tex from './textures';

/** Devorlar kadrdan yuqoriga chiqib ketadi — tepada qora bo‘shliq ko‘rinmaydi */
const FULL_HEIGHT = 6.4;
const SOFFIT_DEPTH = 0.5;
/** createScene3D dagi kamera masofasi */
const CAMERA_Z = 13.9;
const W = ROOM_HALF_W * 2;

const darker = (color: string | number, amount: number) => new THREE.Color(color).multiplyScalar(amount).getHex();

/** Naqshning o‘zi bo‘rtma vazifasini ham bajaradi: taxta tirqishi va plitka choki nur ostida seziladi */
const relief = (map: THREE.Texture, roughness: number, bumpScale: number, metalness = 0) =>
  std(0xffffff, roughness, metalness, { map, bumpMap: map, bumpScale });

function floorMaterial(theme: RoomTheme, night: boolean): THREE.MeshStandardMaterial {
  switch (theme.floorStyle ?? 'oak') {
    case 'stone':
      return relief(tex.stoneTiles(), 0.24, 0.6);
    case 'terrazzo':
      return relief(tex.terrazzo(), 0.3, 0.3);
    case 'carpet':
      return relief(tex.carpet(theme.carpetColor ?? (night ? '#3a4560' : '#6b7a86')), 0.98, 2.2);
    case 'raised':
      return relief(tex.raisedFloor(), 0.4, 2.4, 0.25);
    case 'walnut':
      return relief(tex.woodFloor(night, true), 0.46, 1.6);
    default:
      return relief(tex.woodFloor(night), 0.5, 1.6);
  }
}

/** Devor va pol tutashgan joylardagi yumshoq soya — xonaga chuqurlik beradi */
function edgeShading(depth: number, night: boolean): THREE.Group {
  const g = new THREE.Group();
  const strip = (w: number, h: number, opacity: number) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex.edgeShade(), transparent: true, opacity: night ? opacity * 0.8 : opacity, depthWrite: false }),
    );
  const floorBack = strip(W, 1.5, 0.9);
  floorBack.rotation.x = -Math.PI / 2;
  floorBack.position.set(0, 0.004, 0.75);
  g.add(floorBack);
  for (const side of [-1, 1]) {
    const floorSide = strip(depth, 1.3, 0.8);
    floorSide.rotation.set(-Math.PI / 2, 0, (side * -Math.PI) / 2);
    floorSide.position.set(side * (ROOM_HALF_W - 0.65), 0.0045, depth / 2);
    const corner = strip(WALL_HEIGHT_M, 1.1, 0.55);
    corner.rotation.z = (side * -Math.PI) / 2;
    corner.position.set(side * (ROOM_HALF_W - 0.55), WALL_HEIGHT_M / 2, 0.008);
    g.add(floorSide, corner);
  }
  // Peshtaxta ostidagi soya
  const under = strip(W, 0.7, 0.6);
  under.position.set(0, WALL_HEIGHT_M - 0.35, 0.009);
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

/** Osma shift peshtaxtasi: yashirin yorug‘lik, xona nomi va devorni yoritadigan chiroqlar */
function soffit(room: RoomDefinition, accentColor: number, night: boolean): THREE.Group {
  const g = new THREE.Group();
  const wall = room.theme.wallColor ?? '#e3e7e0';
  const h = FULL_HEIGHT - WALL_HEIGHT_M;
  const body = box(W, h, SOFFIT_DEPTH, std(darker(wall, night ? 0.75 : 0.9), 0.9), 0);
  body.position.set(0, WALL_HEIGHT_M + h / 2, SOFFIT_DEPTH / 2);
  g.add(body);
  const led = box(W, 0.035, 0.03, new THREE.MeshBasicMaterial({ color: night ? accentColor : 0xfff0cf, toneMapped: false }), 0);
  led.position.set(0, WALL_HEIGHT_M + 0.02, SOFFIT_DEPTH + 0.01);
  const lip = box(W, 0.07, 0.04, std(accentColor, 0.45, 0.1), 0);
  lip.position.set(0, WALL_HEIGHT_M + 0.08, SOFFIT_DEPTH + 0.015);
  g.add(led, lip);

  const wash = new THREE.MeshBasicMaterial({
    map: tex.wallWash(),
    transparent: true,
    opacity: night ? 0.26 : 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (let i = 0; i < 5; i++) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.3), wash);
    beam.position.set(-ROOM_HALF_W + 1.2 + i * 2.4, WALL_HEIGHT_M - 1.15, 0.011);
    g.add(beam);
  }

  if (room.sign) {
    const color = night ? '#dfe7ff' : cssHex(darker(accentColor, 0.72));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.55), new THREE.MeshBasicMaterial({ map: tex.wallSign(room.sign, color), transparent: true }));
    sign.position.set(signX(room), WALL_HEIGHT_M + 0.44, SOFFIT_DEPTH + 0.01);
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
      const h = 1.75;
      const y = 1.95;
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex.sky(night), toneMapped: false }));
      glass.position.set(0, y, 0.012);
      g.add(glass);
      const frame = std(night ? 0x8e99b5 : 0xf6f7f8, 0.4);
      const bars = Math.max(2, Math.round(w / 0.9));
      for (let i = 0; i <= bars; i++) {
        const bar = box(0.05, h + 0.1, 0.08, frame, 0);
        bar.position.set(-w / 2 + (w / bars) * i, y, 0.04);
        g.add(bar);
      }
      for (const dy of [-h / 2, h / 2]) {
        const bar = box(w + 0.05, 0.06, 0.09, frame, 0);
        bar.position.set(0, y + dy, 0.045);
        g.add(bar);
      }
      const sill = box(w + 0.2, 0.05, 0.24, frame, 0.01);
      sill.position.set(0, y - h / 2 - 0.05, 0.12);
      g.add(sill);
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
            const pot = cyl(0.07, 0.05, 0.12, std(0xf1ede6, 0.8), 14);
            pot.position.set(x + 0.09, y + 0.08, 0.14);
            const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), std(0x4c8752, 0.8, 0, { flatShading: true }));
            leaf.position.set(x + 0.09, y + 0.22, 0.14);
            g.add(pot, leaf);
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
      const wall = tiledPlane(w, WALL_HEIGHT_M, 1.3, std(0xffffff, 0.92, 0, { map: tex.brick(night ? '#5d4440' : '#b9694c') }));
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
  shadowed(g, false, true);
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

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, depth), floorMaterial(theme, night));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, depth / 2);
  floor.receiveShadow = true;
  floor.name = 'floor';
  g.add(floor);

  const wallColor = theme.wallColor ?? (night ? '#4a5573' : '#e9eef2');
  const wallMat = std(0xffffff, 0.92, 0, { map: tex.wallPaint(wallColor, wallColor) });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, FULL_HEIGHT), wallMat);
  back.position.set(0, FULL_HEIGHT / 2, 0);
  back.receiveShadow = true;
  g.add(back);
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(depth, FULL_HEIGHT), wallMat);
    wall.position.set(side * ROOM_HALF_W, FULL_HEIGHT / 2, depth / 2);
    wall.rotation.y = -side * (Math.PI / 2);
    wall.receiveShadow = true;
    g.add(wall);
  }

  // Pastki panel (wainscoting) yoki faqat plintus — uch devor bo‘ylab
  const wainscot = theme.wainscot === undefined ? (night ? 0x37415c : 0x2f6f73) : theme.wainscot;
  const baseH = wainscot === null ? 0.11 : 0.9;
  const baseMat = std(wainscot ?? (night ? darker(wallColor, 0.7) : 0xf7f7f5), 0.6);
  const railMat = std(night ? darker(wallColor, 1.5) : 0xf4f1ea, 0.5);
  const addBase = (length: number, place: (o: THREE.Object3D, inset: number) => void) => {
    const panel = box(length, baseH, 0.04, baseMat, 0);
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
