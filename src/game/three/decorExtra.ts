import * as THREE from 'three';
import type { DecorItem, RoomDefinition } from '../../types/models';
import { bentPanel, box, brickMaterial, cyl, footprint, M, mergeStatic, mug, onWall, shadowed, slab, std, tapered, tiledPlane, type Built } from './kit';
import { oliveTree, pot, pottedTuft, seeded, shrub, tuft } from './foliage';
import { buildPlanter, lyingBook } from './furniture';
import * as tex from './textures';

const BOOKS = [0xf4f1de, 0x3d5a80, 0xd9c3a0, 0x5c6b73, 0xb5573a, 0x2f6f73];

const tintOf = (accent: number) => new THREE.Color(accent).lerp(new THREE.Color(0x9a8f80), 0.3).getHex();

/** Tik kitob: muqova, tepadan ko‘rinadigan varaqlar va umurtqasidagi yorliq. Boshlanish nuqtasi — chap past burchak */
function standingBook(w: number, h: number, color: number): THREE.Group {
  const g = new THREE.Group();
  const cover = box(w, h, 0.22, std(color, 0.7), 0);
  cover.position.set(w / 2, h / 2, 0);
  const pages = box(w - 0.01, 0.004, 0.2, std(0xf0e8d8, 0.95), 0);
  pages.position.set(w / 2, h + 0.001, -0.004);
  const band = box(w * 0.98, 0.022, 0.002, std(0xe8d9b0, 0.5), 0);
  band.position.set(w / 2, h * 0.78, 0.111);
  g.add(cover, pages, band);
  return g;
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
      const wall = tiledPlane(p.w, p.h, tex.BRICK_TILE, brickMaterial(night));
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
      const random = seeded(seed);
      for (let i = 0; i < 22; i++) {
        const clump = i % 3 === 0 ? tuft(0.13 + random() * 0.05, i, 10) : shrub(0.11 + random() * 0.05, 0.16, 26, i + seed);
        clump.rotation.x = Math.PI / 2;
        clump.position.set((random() - 0.5) * (p.w - 0.3), (random() - 0.5) * (p.h - 0.3), 0.03);
        g.add(clump);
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
            const plant = pottedTuft(0.11, k + seed);
            plant.position.set(x + 0.08, y + 0.022, 0.13);
            g.add(plant);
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
      const rail = std(0x2f3a4d, 0.4, 0.6);
      const n = Math.max(1, Math.round(f.w / 0.75));
      const w = f.w / n;
      for (let i = 0; i < n; i++) {
        const x = -f.w / 2 + w * (i + 0.5);
        const body = box(w - 0.03, h - 0.06, d, frame, 0.015);
        body.position.set(x, h / 2 + 0.03, 0);
        // Eshik romi, yon ustunlar va oyoqchalar: old panel ichkarida qoladi
        for (const sx of [-1, 1]) {
          const post = box(0.045, h - 0.06, 0.05, rail, 0.008);
          post.position.set(x + sx * (w / 2 - 0.04), h / 2, d / 2 + 0.012);
          const foot = cyl(0.035, 0.045, 0.06, rail, 10);
          foot.position.set(x + sx * (w / 2 - 0.1), 0.03, d / 2 - 0.08);
          g.add(post, foot);
        }
        for (const y of [0.13, h - 0.055]) {
          const bar = box(w - 0.1, 0.05, 0.045, rail, 0.008);
          bar.position.set(x, y, d / 2 + 0.01);
          g.add(bar);
        }
        const latch = box(0.022, 0.24, 0.03, M.chrome(), 0.006);
        latch.position.set(x + w / 2 - 0.04, h * 0.5, d / 2 + 0.05);
        g.add(latch);
        const variant = (i + seed) % 3;
        const front = new THREE.Mesh(
          new THREE.PlaneGeometry(w - 0.12, h - 0.24),
          std(0xffffff, 0.35, 0.35, { map: tex.rackFront(variant, false), emissive: 0xffffff, emissiveMap: tex.rackFront(variant, true), emissiveIntensity: 1.6 }),
        );
        front.position.set(x, h / 2 + 0.04, d / 2 + 0.003);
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
        object: mergeStatic(shadowed(g)),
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
      } else {
        // Metall javon: orqa «X» tortqilar va oyoq taglamalari
        const span = f.w - 0.06;
        const rise = h - 0.3;
        for (const dir of [-1, 1]) {
          const brace = box(Math.hypot(span, rise), 0.025, 0.012, post, 0);
          brace.rotation.z = dir * Math.atan2(rise, span);
          brace.position.set(0, h / 2, -d / 2 + 0.01);
          g.add(brace);
          const pad = box(0.1, 0.02, d + 0.02, std(0x1b2230, 0.7), 0);
          pad.position.set(dir * (f.w / 2 - 0.02), 0.01, 0);
          g.add(pad);
        }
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
            // Qutilar balandligi har xil, ba’zilari ozgina burilgan
            const ch = 0.22 + ((k * 3) % 4) * 0.028;
            const turn = ((k % 5) - 2) * 0.03;
            const crate = box(0.3, ch, 0.33, std([0xc99a63, 0xb98a55, 0xd3aa76, 0x7d8ea3][k % 4]!, 0.85), 0);
            crate.position.set(-f.w / 2 + (f.w / n) * (i + 0.5), y + 0.02 + ch / 2, 0.01);
            crate.rotation.y = turn;
            const lid = box(0.315, 0.045, 0.345, crate.material as THREE.Material, 0);
            lid.position.set(crate.position.x, y + 0.02 + ch, 0.01);
            lid.rotation.y = turn;
            const label = box(0.14, 0.07, 0.004, std(0xffffff, 0.8), 0);
            label.position.set(crate.position.x + Math.sin(turn) * 0.17, y + 0.02 + ch * 0.45, 0.01 + 0.168);
            label.rotation.y = turn;
            g.add(crate, lid, label);
          }
        } else {
          const random = seeded(seed * 13 + row * 7);
          const end = f.w / 2 - 0.05;
          let x = -f.w / 2 + 0.05;
          while (x < end - 0.08) {
            const pick = random();
            if (pick < 0.14 && end - x > 0.32) {
              // Yotqizilgan uch-to‘rt kitob
              let top = y + 0.02;
              for (let i = 0; i < 3 + (k % 2); i++, k++) {
                const thick = 0.032 + random() * 0.018;
                const lying = lyingBook(0.25 - i * 0.012, thick, 0.2, BOOKS[k % BOOKS.length]!);
                lying.rotation.y = Math.PI + (random() - 0.5) * 0.16;
                lying.position.set(x + 0.14, top, 0.05);
                g.add(lying);
                top += thick;
              }
              x += 0.29;
            } else if (pick < 0.26 && end - x > 0.24) {
              const plant = pottedTuft(0.1, k + seed, k % 2 ? 0xf1ede6 : tintOf(accent));
              plant.position.set(x + 0.11, y + 0.02, 0.05);
              g.add(plant);
              x += 0.23;
              k++;
            } else {
              // Bir turkum: 2–5 ta bir xil jild, oxirgisi ba’zan qiyshayib turadi
              const color = BOOKS[k++ % BOOKS.length]!;
              const count = 2 + Math.floor(random() * 4);
              const bh = 0.25 + random() * 0.1;
              const w = 0.034 + random() * 0.03;
              for (let i = 0; i < count && x < end - w; i++) {
                const tall = bh - (count < 4 ? random() * 0.03 : 0);
                const lean = i === count - 1 && random() < 0.4 && x + w + 0.07 < end ? 0.2 : 0;
                const book = standingBook(w, tall, color);
                book.rotation.z = lean;
                book.position.set(x + (lean ? tall * Math.sin(lean) : 0), y + 0.02, 0.03);
                g.add(book);
                x += w + 0.003 + (lean ? tall * Math.sin(lean) : 0);
              }
              x += random() < 0.3 ? 0.05 : 0.004;
            }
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
        std(0xfff1d8, 0.85, 0, { side: THREE.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: night ? 0.6 : 0.35 }),
      );
      shade.position.y = 1.6;
      const light = new THREE.PointLight(0xffcf94, night ? 4 : 1.6, 4.5, 1.7);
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
      // Suyanchiq tanani quchib turadi, ichida alohida yostiq
      const back = bentPanel(0.84, 0.66, 0.12, 0.16, fabric);
      back.position.set(0, 0.7, -0.36);
      back.rotation.x = -0.16;
      const rest = box(0.5, 0.42, 0.13, fabric, 0.06);
      rest.position.set(0, 0.68, -0.25);
      rest.rotation.x = -0.18;
      g.add(seat, back, rest);
      for (const sx of [-1, 1]) {
        const arm = tapered(box(0.13, 0.32, 0.64, fabric, 0.06), 0.75, 0.85);
        arm.rotation.z = -sx * 0.08;
        arm.position.set(sx * 0.38, 0.48, 0);
        g.add(arm);
        for (const sz of [-1, 1]) {
          const leg = cyl(0.02, 0.014, 0.28, M.woodDark(), 8);
          leg.rotation.set(-sz * 0.14, 0, sx * 0.14);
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
    case 'planter':
      return buildPlanter(item, room, seed);
    case 'turnstile': {
      const f = footprint(item.rect, room);
      const steel = std(0xc7ccd4, 0.28, 0.75);
      const posts = Math.max(2, Math.round(f.w / 0.95) + 1);
      const gap = (f.w - 0.22) / (posts - 1);
      for (let i = 0; i < posts; i++) {
        const x = -f.w / 2 + 0.11 + gap * i;
        const body = slab(0.22, 0.95, Math.max(0.7, f.d), 0.1, steel);
        const plate = slab(0.3, 0.02, Math.max(0.7, f.d) + 0.06, 0.13, std(0x3a4354, 0.5, 0.5));
        plate.position.set(x, 0.01, 0);
        body.position.set(x, 0.475, 0);
        const top = slab(0.2, 0.03, Math.max(0.66, f.d - 0.04), 0.09, std(0x141925, 0.25, 0.3));
        top.position.set(x, 0.965, 0);
        const lamp = box(0.09, 0.012, 0.16, new THREE.MeshBasicMaterial({ color: i % 2 ? 0x34d399 : 0xfb7185, toneMapped: false }), 0);
        lamp.position.set(x, 0.985, 0.12);
        g.add(plate, body, top, lamp);
        if (i === posts - 1) break;
        for (const side of [0, 1]) {
          const wing = box(gap / 2 - 0.16, 0.5, 0.025, std(0x8fc3e0, 0.08, 0.1, { transparent: true, opacity: 0.62 }), 0.01);
          wing.position.set(x + 0.13 + (gap / 2 - 0.16) / 2 + side * (gap / 2 - 0.1), 0.68, 0);
          // Metall qirra: shisha qanot uzoqdan ham ko‘rinadi
          const edge = box(gap / 2 - 0.16, 0.025, 0.035, steel, 0.008);
          edge.position.set(wing.position.x, 0.94, 0);
          g.add(wing, edge);
        }
      }
      g.position.set(f.cx, 0, f.cz);
      return { object: shadowed(g) };
    }
    case 'curtains': {
      // Deraza yonidagi pardalar: rect — derazaning o‘zi
      const p = onWall(item.rect, room);
      const h = p.h + 0.75;
      const w = Math.min(0.55, p.w * 0.24);
      const cloth = M.fabric(new THREE.Color(accent).lerp(new THREE.Color(night ? 0x3a4260 : 0xf3ece0), night ? 0.45 : 0.62).getHex());
      cloth.side = THREE.DoubleSide;
      for (const side of [-1, 1]) {
        const geo = new THREE.PlaneGeometry(w, h, 28, 6);
        const pos = geo.getAttribute('position');
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const down = 0.5 - pos.getY(i) / h;
          pos.setZ(i, Math.sin((x / w) * Math.PI * 9 + side) * 0.035 * (0.6 + down * 0.7));
          pos.setX(i, x * (1 + down * 0.12));
        }
        geo.computeVertexNormals();
        const panel = new THREE.Mesh(geo, cloth);
        panel.position.set(side * (p.w / 2 + w * 0.28), -0.14, 0);
        g.add(panel);
      }
      const rod = cyl(0.018, 0.018, p.w + w * 2.1, std(0xb08d57, 0.35, 0.7), 12);
      rod.rotation.z = Math.PI / 2;
      rod.position.y = h / 2 - 0.12;
      g.add(rod);
      for (const side of [-1, 1]) {
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 10), std(0xb08d57, 0.35, 0.7));
        knob.position.set(side * (p.w / 2 + w * 1.05), h / 2 - 0.12, 0);
        g.add(knob);
      }
      g.position.set(p.cx, p.cy, 0.16);
      return { object: shadowed(g) };
    }
    case 'sideboard': {
      const f = footprint(item.rect, room);
      const d = 0.42;
      const wood = room.theme.desk === 'walnut' ? M.woodDark() : M.wood();
      const body = box(f.w, 0.6, d, wood, 0.02);
      body.position.y = 0.46;
      g.add(body);
      const doors = Math.max(2, Math.round(f.w / 0.6));
      for (let i = 0; i < doors; i++) {
        const dw = f.w / doors;
        const door = box(dw - 0.035, 0.52, 0.02, std(new THREE.Color(accent).lerp(new THREE.Color(0xf3ece0), night ? 0.15 : 0.7).getHex(), 0.6), 0.008);
        door.position.set(-f.w / 2 + dw * (i + 0.5), 0.46, d / 2 + 0.008);
        const pull = cyl(0.008, 0.008, 0.1, std(0xb08d57, 0.35, 0.7), 8);
        pull.position.set(-f.w / 2 + dw * (i + (i % 2 ? 0.14 : 0.86)), 0.52, d / 2 + 0.03);
        g.add(door, pull);
      }
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const leg = cyl(0.018, 0.012, 0.17, std(0x1f2937, 0.5, 0.4), 8);
          leg.position.set(sx * (f.w / 2 - 0.1), 0.085, sz * (d / 2 - 0.07));
          g.add(leg);
        }
      // Ustida: vaza, kitoblar va kichik ramka
      const vase = cyl(0.06, 0.085, 0.26, std(0xf1ede6, 0.5), 22);
      vase.position.set(-f.w / 2 + 0.25, 0.89, 0);
      g.add(vase);
      for (let i = 0; i < 5; i++) {
        const twig = cyl(0.004, 0.006, 0.36, std(0x7a624c, 0.9), 5);
        twig.position.set(-f.w / 2 + 0.25 + (i - 2) * 0.03, 1.16, (i % 2) * 0.03);
        twig.rotation.z = (2 - i) * 0.16;
        const tip = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 0), std(0xd9c3a0, 0.9));
        tip.position.set(-f.w / 2 + 0.25 + (i - 2) * 0.062, 1.33, (i % 2) * 0.03);
        g.add(twig, tip);
      }
      for (let i = 0; i < 3; i++) {
        const book = box(0.3 - i * 0.03, 0.045, 0.2, std(BOOKS[(seed + i) % BOOKS.length]!, 0.75), 0);
        book.rotation.y = i * 0.12;
        book.position.set(f.w / 2 - 0.35, 0.785 + i * 0.046, 0);
        g.add(book);
      }
      g.position.set(f.cx, 0, f.z0 + d / 2);
      return { object: shadowed(g) };
    }
    case 'coatRack': {
      const f = footprint(item.rect, room);
      const wood = M.woodDark();
      const pole = cyl(0.022, 0.026, 1.72, wood, 12);
      pole.position.y = 0.88;
      const foot = cyl(0.2, 0.22, 0.04, wood, 28);
      foot.position.y = 0.02;
      g.add(pole, foot);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const hook = cyl(0.011, 0.011, 0.24, wood, 8);
        hook.position.set(Math.cos(a) * 0.09, 1.64, Math.sin(a) * 0.09);
        hook.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
        g.add(hook);
      }
      // Palto: yelka, gavda va ikki yeng; ustida sharf
      const cloth = M.fabric(new THREE.Color(accent).lerp(new THREE.Color(0x2b3346), 0.55).getHex());
      const torso = box(0.34, 0.78, 0.13, cloth, 0.06);
      torso.position.set(0.03, 1.1, 0.13);
      const shoulders = box(0.42, 0.13, 0.15, cloth, 0.06);
      shoulders.position.set(0.03, 1.46, 0.13);
      g.add(torso, shoulders);
      for (const sx of [-1, 1]) {
        const sleeve = box(0.1, 0.6, 0.11, cloth, 0.045);
        sleeve.position.set(0.03 + sx * 0.215, 1.18, 0.13);
        sleeve.rotation.z = sx * 0.07;
        g.add(sleeve);
      }
      const seam = box(0.012, 0.74, 0.01, std(0x141925, 0.9), 0);
      seam.position.set(0.03, 1.1, 0.198);
      const scarf = box(0.075, 0.5, 0.03, M.fabric(0xd99a4a), 0.012);
      scarf.position.set(-0.03, 1.27, 0.215);
      g.add(seam, scarf);
      g.position.set(f.cx, 0, f.cz);
      return { object: shadowed(g) };
    }
    case 'bin': {
      const f = footprint(item.rect, room);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.115, 0.36, 28, 1, true), std(0x3a4354, 0.5, 0.35, { side: THREE.DoubleSide }));
      body.position.y = 0.18;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.01, 8, 28), M.chrome());
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.36;
      g.add(body, rim);
      for (let i = 0; i < 3; i++) {
        const paper = new THREE.Mesh(new THREE.IcosahedronGeometry(0.055, 0), std(0xf4f1ea, 0.95, 0, { flatShading: true }));
        paper.position.set((i - 1) * 0.06, 0.32 + (i % 2) * 0.03, (i % 2) * 0.05);
        g.add(paper);
      }
      g.position.set(f.cx, 0, f.cz);
      return { object: shadowed(g) };
    }
    case 'sconce': {
      // Devor chirog‘i: yuqoriga va pastga iliq nur
      const p = onWall(item.rect, room);
      const brass = std(0xb08d57, 0.35, 0.7);
      const plate = box(0.1, 0.24, 0.03, brass, 0.02);
      const shade = cyl(0.07, 0.07, 0.24, std(0xfff1d8, 0.8, 0, { emissive: 0xffd9a0, emissiveIntensity: night ? 1.1 : 0.4 }), 22);
      shade.position.z = 0.12;
      const arm = box(0.03, 0.03, 0.1, brass, 0);
      arm.position.z = 0.06;
      g.add(plate, arm, shade);
      for (const dir of [-1, 1]) {
        const glow = new THREE.Mesh(
          new THREE.PlaneGeometry(0.8, 1.2),
          new THREE.MeshBasicMaterial({ map: tex.wallWash(), transparent: true, opacity: night ? 0.5 : 0.28, depthWrite: false, blending: THREE.AdditiveBlending }),
        );
        glow.position.set(0, dir * 0.6, 0.012);
        if (dir > 0) glow.rotation.z = Math.PI;
        g.add(glow);
      }
      g.position.set(p.cx, p.cy, 0.02);
      return { object: g };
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
      const vessel = pot(0.27, 0.2, 0.46, night ? 0x39435a : 0xd9d1c4);
      const tree = oliveTree(seed);
      tree.trunk.position.y = 0.4;
      const crown = mergeStatic(tree.crown);
      crown.position.set(0.02, 1.26, 0);
      crown.userData.moves = true;
      g.add(vessel, tree.trunk, crown);
      g.position.set(f.cx, 0, f.z1 - 0.3);
      return {
        object: g,
        animate: (t, _dt, rm) => {
          crown.rotation.z = rm ? 0 : Math.sin(t * 0.9 + seed) * 0.014;
        },
      };
    }
    default:
      return null;
  }
}
