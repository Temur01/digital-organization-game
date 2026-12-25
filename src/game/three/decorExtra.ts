import * as THREE from 'three';
import type { DecorItem, RoomDefinition } from '../../types/models';
import { box, cyl, footprint, M, mergeStatic, mug, onWall, shadowed, std, tiledPlane, type Built } from './kit';
import * as tex from './textures';

const BOOKS = [0xf4f1de, 0x3d5a80, 0xd9c3a0, 0x5c6b73, 0xb5573a, 0x2f6f73];

/** Zaytun daraxti: ingichka tana va mayda barg to‘plamlari */
function oliveCrown(seed: number): THREE.Group {
  const crown = new THREE.Group();
  const greens = [0x6f8f62, 0x819e70, 0x5d7d55];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + seed;
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17 + (i % 3) * 0.035, 1), std(greens[i % 3]!, 0.85, 0, { flatShading: true }));
    const r = i === 0 ? 0 : 0.24;
    puff.position.set(Math.cos(a) * r, (i % 3) * 0.17, Math.sin(a) * r);
    crown.add(puff);
  }
  return mergeStatic(shadowed(crown));
}

/** Xonalarga o‘ziga xoslik beruvchi qo‘shimcha jihozlar */
export function buildExtraDecor(item: DecorItem, room: RoomDefinition, seed: number): Built | null {
  const night = room.theme.night ?? false;
  const accent = room.theme.accent ?? 0x3d9b91;
  const g = new THREE.Group();

  switch (item.kind) {
    // ---------- Devor ----------
    case 'brick': {
      const p = onWall(item.rect, room);
      const wall = tiledPlane(p.w, p.h, 1.3, std(0xffffff, 0.92, 0, { map: tex.brick(night ? '#5d4440' : '#b9694c') }));
      wall.receiveShadow = true;
      wall.position.set(p.cx, p.cy, 0.006);
      return { object: wall };
    }
    case 'panelWall': {
      // Rangli yog‘och panel: vertikal bo‘linmalar
      const p = onWall(item.rect, room);
      const mat = std(new THREE.Color(accent).multiplyScalar(night ? 0.45 : 0.62).getHex(), 0.65);
      const panel = box(p.w, p.h, 0.03, mat, 0);
      g.add(panel);
      const n = Math.max(2, Math.round(p.w / 0.55));
      for (let i = 1; i < n; i++) {
        const groove = box(0.018, p.h, 0.008, std(0x10151f, 0.9), 0);
        groove.position.set(-p.w / 2 + (p.w / n) * i, 0, 0.014);
        g.add(groove);
      }
      g.position.set(p.cx, p.cy, 0.01);
      return { object: shadowed(g, false, true) };
    }
    case 'mossWall': {
      const p = onWall(item.rect, room);
      const frame = box(p.w + 0.1, p.h + 0.1, 0.06, M.wood(), 0.01);
      const moss = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), std(0xffffff, 0.95, 0, { map: tex.moss() }));
      moss.position.z = 0.035;
      g.add(frame, moss);
      // Bo‘rtib chiqqan barglar — tekis rasm bo‘lib ko‘rinmasin
      for (let i = 0; i < 16; i++) {
        const leaf = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.07 + (i % 4) * 0.02, 1),
          std([0x4c8752, 0x639a5f, 0x3b7044][i % 3]!, 0.9, 0, { flatShading: true }),
        );
        leaf.scale.z = 0.5;
        leaf.position.set((((i * 47 + seed * 13) % 100) / 100 - 0.5) * (p.w - 0.2), (((i * 71) % 100) / 100 - 0.5) * (p.h - 0.2), 0.05);
        g.add(leaf);
      }
      g.position.set(p.cx, p.cy, 0.03);
      return { object: shadowed(g) };
    }
    case 'floatingShelf': {
      const p = onWall(item.rect, room);
      const rows = p.h > 0.9 ? 2 : 1;
      for (let row = 0; row < rows; row++) {
        const y = -p.h / 2 + row * (p.h / rows);
        const board = box(p.w, 0.045, 0.26, M.wood(), 0.01);
        board.position.set(0, y, 0.13);
        g.add(board);
        let k = seed + row * 3;
        for (let x = -p.w / 2 + 0.08; x < p.w / 2 - 0.14; k++) {
          if (k % 7 === 3) {
            const pot = cyl(0.065, 0.05, 0.11, std(0xf1ede6, 0.8), 14);
            pot.position.set(x + 0.08, y + 0.08, 0.13);
            const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 1), std(0x4c8752, 0.85, 0, { flatShading: true }));
            leaf.position.set(x + 0.08, y + 0.2, 0.13);
            g.add(pot, leaf);
            x += 0.26;
          } else {
            const w = 0.045 + (k % 3) * 0.012;
            const h = 0.22 + (k % 4) * 0.025;
            const book = box(w, h, 0.17, std(BOOKS[k % BOOKS.length]!, 0.75), 0);
            book.position.set(x + w / 2, y + 0.022 + h / 2, 0.12);
            g.add(book);
            x += w + 0.008;
          }
        }
      }
      g.position.set(p.cx, p.cy, 0.01);
      return { object: shadowed(g) };
    }
    case 'corkBoard': {
      const p = onWall(item.rect, room);
      const frame = box(p.w + 0.08, p.h + 0.08, 0.04, M.wood(), 0.01);
      const board = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), std(0xffffff, 0.95, 0, { map: tex.corkBoard() }));
      board.position.z = 0.025;
      g.add(frame, board);
      g.position.set(p.cx, p.cy, 0.03);
      return { object: shadowed(g, true, false) };
    }

    // ---------- Pol ----------
    case 'serverRack': {
      const f = footprint(item.rect, room);
      const h = 2.15;
      const d = 0.75;
      const frame = std(0x0d1118, 0.4, 0.5);
      const n = Math.max(1, Math.round(f.w / 0.75));
      const w = f.w / n;
      for (let i = 0; i < n; i++) {
        const x = -f.w / 2 + w * (i + 0.5);
        const body = box(w - 0.03, h, d, frame, 0.015);
        body.position.set(x, h / 2, 0);
        const variant = (i + seed) % 3;
        const front = new THREE.Mesh(
          new THREE.PlaneGeometry(w - 0.12, h - 0.16),
          std(0xffffff, 0.35, 0.35, { map: tex.rackFront(variant, false), emissive: 0xffffff, emissiveMap: tex.rackFront(variant, true), emissiveIntensity: 1.6 }),
        );
        front.position.set(x, h / 2, d / 2 + 0.003);
        g.add(body, front);
      }
      // Kabel novi
      const tray = box(f.w + 0.1, 0.09, 0.3, std(0x3a4354, 0.5, 0.6), 0);
      tray.position.set(0, h + 0.22, -0.1);
      g.add(tray);
      const cables = [0x46b8ff, 0xffb020, 0x3df0a0];
      for (let i = 0; i < n * 2; i++) {
        const cable = cyl(0.014, 0.014, 0.26, std(cables[i % 3]!, 0.6), 6);
        cable.position.set(-f.w / 2 + (f.w / (n * 2)) * (i + 0.5), h + 0.1, -0.05);
        g.add(cable);
      }
      const light = new THREE.PointLight(0x4cc3ff, night ? 2.6 : 1, 4.5, 1.7);
      light.position.set(0, 1.3, d / 2 + 0.7);
      g.add(light);
      g.position.set(f.cx, 0, f.z0 + d / 2);
      return {
        object: shadowed(g),
        animate: (t, _dt, rm) => {
          if (!rm) light.intensity = (night ? 2.6 : 1) * (0.94 + Math.sin(t * 5 + seed) * 0.06);
        },
      };
    }
    case 'bookcase':
    case 'archiveShelf': {
      const f = footprint(item.rect, room);
      const archive = item.kind === 'archiveShelf';
      const h = archive ? 2.1 : 1.95;
      const d = 0.42;
      const rows = 4;
      const post = archive ? std(0x5b6675, 0.45, 0.6) : room.theme.desk === 'walnut' ? M.woodDark() : M.wood();
      for (const x of [-f.w / 2, f.w / 2]) {
        const side = box(0.05, h, d, post, 0);
        side.position.set(x, h / 2, 0);
        g.add(side);
      }
      if (!archive) {
        const back = box(f.w, h, 0.02, std(0x3b2c22, 0.8), 0);
        back.position.set(0, h / 2, -d / 2 + 0.01);
        g.add(back);
      }
      for (let row = 0; row <= rows; row++) {
        const y = 0.06 + (row * (h - 0.09)) / rows;
        const board = box(f.w, 0.04, d, post, 0);
        board.position.set(0, y, 0);
        g.add(board);
        if (row === rows) break;
        let k = seed * 5 + row * 3;
        if (archive) {
          const n = Math.floor(f.w / 0.36);
          for (let i = 0; i < n; i++, k++) {
            if (k % 8 === 6) continue;
            const crate = box(0.31, 0.29, 0.34, std([0xc99a63, 0xb98a55, 0xd3aa76, 0x7d8ea3][k % 4]!, 0.85), 0.008);
            crate.position.set(-f.w / 2 + (f.w / n) * (i + 0.5), y + 0.165, 0.01);
            const label = box(0.14, 0.07, 0.004, std(0xffffff, 0.8), 0);
            label.position.set(crate.position.x, y + 0.18, 0.183);
            g.add(crate, label);
          }
        } else {
          for (let x = -f.w / 2 + 0.06; x < f.w / 2 - 0.1; k++) {
            if (k % 11 === 7) {
              const vase = cyl(0.05, 0.07, 0.2, std(accent, 0.5), 18);
              vase.position.set(x + 0.09, y + 0.12, 0);
              g.add(vase);
              x += 0.2;
              continue;
            }
            const w = 0.045 + (k % 3) * 0.014;
            const bh = 0.26 + (k % 5) * 0.022;
            const book = box(w, bh, 0.26, std(BOOKS[k % BOOKS.length]!, 0.75), 0);
            book.position.set(x + w / 2, y + 0.02 + bh / 2, 0.02);
            g.add(book);
            x += w + 0.007;
          }
        }
      }
      g.position.set(f.cx, 0, f.z0 + d / 2);
      return { object: shadowed(g) };
    }
    case 'floorLamp': {
      const f = footprint(item.rect, room);
      const base = cyl(0.15, 0.16, 0.03, M.metal(), 28);
      base.position.y = 0.015;
      const pole = cyl(0.014, 0.014, 1.5, std(0xb08d57, 0.35, 0.7), 10);
      pole.position.y = 0.77;
      const shade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.24, 0.3, 32, 1, true),
        std(0xfff1d8, 0.85, 0, { side: THREE.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: night ? 0.9 : 0.35 }),
      );
      shade.position.y = 1.6;
      const light = new THREE.PointLight(0xffcf94, night ? 6 : 1.6, 4, 1.8);
      light.position.y = 1.5;
      g.add(shadowed(base), shadowed(pole), shade, light);
      g.position.set(f.cx, 0, f.cz);
      return { object: g };
    }
    case 'armchair': {
      const f = footprint(item.rect, room);
      const fabric = M.fabric(new THREE.Color(accent).lerp(new THREE.Color(0xe9e2d6), 0.25).getHex());
      const seat = box(0.72, 0.2, 0.7, fabric, 0.08);
      seat.position.y = 0.38;
      const back = box(0.76, 0.62, 0.18, fabric, 0.09);
      back.position.set(0, 0.68, -0.3);
      back.rotation.x = -0.14;
      g.add(seat, back);
      for (const sx of [-1, 1]) {
        const arm = box(0.14, 0.34, 0.66, fabric, 0.07);
        arm.position.set(sx * 0.38, 0.48, 0);
        g.add(arm);
        for (const sz of [-1, 1]) {
          const leg = cyl(0.02, 0.014, 0.28, M.woodDark(), 8);
          leg.position.set(sx * 0.29, 0.14, sz * 0.26);
          g.add(leg);
        }
      }
      g.position.set(f.cx, 0, f.cz);
      // Kreslo xona markaziga qarab turadi
      g.rotation.y = f.cx > 0 ? -0.55 : 0.55;
      return { object: shadowed(g) };
    }
    case 'coffeeTable': {
      const f = footprint(item.rect, room);
      const h = 0.44;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 48), room.theme.desk === 'walnut' ? M.woodDark() : std(0xd9c3a0, 0.45));
      top.scale.set(f.w, 1, f.d);
      top.position.y = h - 0.025;
      g.add(top);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        const leg = cyl(0.022, 0.016, h - 0.04, M.metal(), 10);
        leg.position.set(Math.cos(a) * f.w * 0.32, (h - 0.04) / 2, Math.sin(a) * f.d * 0.32);
        g.add(leg);
      }
      const cup = mug(accent);
      cup.object.position.set(-f.w * 0.24, h, f.d * 0.08);
      const magazine = box(0.26, 0.018, 0.2, std(0xf4f1de, 0.6), 0);
      magazine.rotation.y = 0.35;
      magazine.position.set(-f.w * 0.05, h + 0.01, -f.d * 0.16);
      g.add(cup.object, magazine);
      g.position.set(f.cx, 0, f.cz);
      return { object: shadowed(g) };
    }
    case 'planter': {
      // Past yashil to‘siq: zonalarni ajratadi
      const f = footprint(item.rect, room);
      const d = Math.min(f.d, 0.42);
      const trough = box(f.w, 0.5, d, std(night ? 0x2b3346 : 0xf1ede6, 0.7), 0.03);
      trough.position.y = 0.25;
      g.add(trough);
      const leaves = new THREE.Group();
      const n = Math.max(3, Math.round(f.w / 0.2));
      for (let i = 0; i < n; i++) {
        const bush = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.17 + (i % 3) * 0.03, 1),
          std([0x4c8752, 0x639a5f, 0x3b7044][(i + seed) % 3]!, 0.9, 0, { flatShading: true }),
        );
        bush.position.set(-f.w / 2 + (f.w / n) * (i + 0.5), 0.6 + (i % 2) * 0.09, ((i % 3) - 1) * 0.05);
        leaves.add(bush);
      }
      g.add(leaves);
      g.position.set(f.cx, 0, f.cz);
      return { object: shadowed(g) };
    }
    case 'turnstile': {
      const f = footprint(item.rect, room);
      const steel = std(0xc7ccd4, 0.28, 0.75);
      const posts = Math.max(2, Math.round(f.w / 0.95) + 1);
      const gap = (f.w - 0.22) / (posts - 1);
      for (let i = 0; i < posts; i++) {
        const x = -f.w / 2 + 0.11 + gap * i;
        const body = box(0.22, 0.95, Math.max(0.7, f.d), steel, 0.05);
        body.position.set(x, 0.475, 0);
        const top = box(0.2, 0.03, Math.max(0.66, f.d - 0.04), std(0x141925, 0.25, 0.3), 0.01);
        top.position.set(x, 0.965, 0);
        const lamp = box(0.09, 0.012, 0.16, new THREE.MeshBasicMaterial({ color: i % 2 ? 0x34d399 : 0xfb7185, toneMapped: false }), 0);
        lamp.position.set(x, 0.985, 0.12);
        g.add(body, top, lamp);
        if (i === posts - 1) break;
        for (const side of [0, 1]) {
          const wing = box(gap / 2 - 0.16, 0.5, 0.025, std(0xbfe3f5, 0.08, 0.1, { transparent: true, opacity: 0.5 }), 0.01);
          wing.position.set(x + 0.13 + (gap / 2 - 0.16) / 2 + side * (gap / 2 - 0.1), 0.68, 0);
          g.add(wing);
        }
      }
      g.position.set(f.cx, 0, f.cz);
      return { object: shadowed(g) };
    }
    case 'benchRow': {
      // Kutish zali o‘rindiqlari: umumiy to‘sin ustida
      const f = footprint(item.rect, room);
      const n = Math.max(2, Math.round(f.w / 0.62));
      const step = f.w / n;
      const seatMat = std(new THREE.Color(accent).lerp(new THREE.Color(0xffffff), 0.12).getHex(), 0.5);
      const beam = box(f.w - 0.1, 0.06, 0.08, M.metal(), 0);
      beam.position.y = 0.36;
      g.add(beam);
      for (let i = 0; i < n; i++) {
        const x = -f.w / 2 + step * (i + 0.5);
        const seat = box(step - 0.07, 0.06, 0.46, seatMat, 0.025);
        seat.position.set(x, 0.43, 0.04);
        const back = box(step - 0.07, 0.48, 0.05, seatMat, 0.025);
        back.position.set(x, 0.72, -0.2);
        back.rotation.x = -0.14;
        g.add(seat, back);
      }
      for (let i = 0; i <= n; i++) {
        const arm = box(0.035, 0.22, 0.4, M.chrome(), 0.012);
        arm.position.set(-f.w / 2 + step * i, 0.52, 0.02);
        g.add(arm);
      }
      for (const sx of [-1, 1]) {
        const foot = box(0.06, 0.05, 0.56, M.metal(), 0.01);
        foot.position.set(sx * (f.w / 2 - 0.35), 0.025, 0);
        const post = box(0.06, 0.34, 0.07, M.metal(), 0);
        post.position.set(sx * (f.w / 2 - 0.35), 0.19, 0);
        g.add(foot, post);
      }
      g.position.set(f.cx, 0, f.cz);
      return { object: shadowed(g) };
    }
    case 'suitcase': {
      const f = footprint(item.rect, room);
      const shell = std([0xd1495b, 0x2a9d8f, 0xf2b134][seed % 3]!, 0.4);
      const body = box(0.42, 0.62, 0.25, shell, 0.06);
      body.position.y = 0.38;
      g.add(body);
      for (let i = 0; i < 4; i++) {
        const rib = box(0.018, 0.5, 0.262, std(0x1b2230, 0.6), 0.006);
        rib.position.set(-0.135 + i * 0.09, 0.38, 0);
        g.add(rib);
      }
      for (const sx of [-1, 1]) {
        const rod = cyl(0.009, 0.009, 0.34, M.chrome(), 8);
        rod.position.set(sx * 0.1, 0.84, -0.08);
        const wheel = cyl(0.035, 0.035, 0.04, M.metal(), 12);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx * 0.16, 0.035, 0.06);
        g.add(rod, wheel);
      }
      const grip = box(0.24, 0.03, 0.035, std(0x1b2230, 0.6), 0.01);
      grip.position.set(0, 1.01, -0.08);
      g.add(grip);
      g.position.set(f.cx, 0, f.cz);
      g.rotation.y = seed % 2 ? 0.4 : -0.3;
      return { object: shadowed(g) };
    }
    case 'olive': {
      const f = footprint(item.rect, room);
      const pot = cyl(0.25, 0.2, 0.46, std(night ? 0x39435a : 0xe4ddd1, 0.8), 32);
      pot.position.y = 0.23;
      const soil = cyl(0.23, 0.23, 0.02, std(0x3b2a1e, 1));
      soil.position.y = 0.455;
      const trunk = cyl(0.022, 0.035, 0.85, std(0x7a624c, 0.9), 8);
      trunk.position.y = 0.86;
      trunk.rotation.z = 0.06;
      const crown = oliveCrown(seed);
      crown.position.y = 1.3;
      g.add(pot, soil, trunk, crown);
      g.position.set(f.cx, 0, f.z1 - 0.3);
      return {
        object: shadowed(g),
        animate: (t, _dt, rm) => {
          crown.rotation.z = rm ? 0 : Math.sin(t * 0.9 + seed) * 0.02;
        },
      };
    }
    default:
      return null;
  }
}
