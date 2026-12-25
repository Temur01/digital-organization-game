import * as THREE from 'three';
import type { DecorItem, HotspotVisualState, InteractiveObject, RoomDefinition } from '../../types/models';
import { buildWindow } from './architecture';
import { buildExtraDecor } from './decorExtra';
import { monsteraCrown, pot, seeded, shrub } from './foliage';
import { accentOf, buildCounter, buildMeetingTable, buildSofa, buildTaskChair, buildWorkSurface, tinted } from './furniture';
import { box, cssHex, cyl, footprint, M, mergeStatic, mug, onWall, pictureFrame, shadowed, std, SURFACE_Y, type Animator, type Built } from './kit';
import { toX, toZ, WALL_HEIGHT_M } from './space';
import { NpcRig } from './npcRig';
import { GRAIN, grained } from './surface';
import * as tex from './textures';

// ---------- Jihozlar ----------

/** Rasm va plakat devorga yopishadi; pastki panel bor joyda esa uning reykasidan oldinda osiladi */
function wallGap(p: { cy: number; h: number }, room: RoomDefinition): number {
  return room.theme.wainscot !== null && p.cy - p.h / 2 < 0.95 ? 0.075 : 0.012;
}

export function buildDecor(item: DecorItem, room: RoomDefinition, seed: number): Built | null {
  const night = room.theme.night ?? false;
  const r = item.rect;
  switch (item.kind) {
    case 'window': {
      const p = onWall(r, room);
      const win = buildWindow(p.w, p.h, room);
      win.position.set(p.cx, p.cy, 0);
      return { object: win };
    }
    case 'wallArt': {
      const p = onWall(r, room);
      const g = new THREE.Group();
      // Chuqur rom, oq paspartu va ichkaridagi surat
      const mount = box(p.w, p.h, 0.012, std(0xf6f2ea, 0.92), 0);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(p.w - 0.18, p.h - 0.18), std(0xffffff, 0.85, 0, { map: tex.abstractArt(seed) }));
      art.position.z = 0.009;
      g.add(pictureFrame(p.w, p.h, 0.035, 0.05, night ? M.woodDark() : std(0x2b2d36, 0.45)), mount, art);
      g.position.set(p.cx, p.cy, wallGap(p, room));
      return { object: shadowed(g) };
    }
    case 'clock': {
      const p = onWall(r, room);
      const g = new THREE.Group();
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(p.h / 2, p.h / 2, 0.06, 40), std(0x2b2d42, 0.35, 0.4));
      rim.rotation.x = Math.PI / 2;
      const face = new THREE.Mesh(new THREE.CircleGeometry(p.h / 2 - 0.03, 40), std(0xffffff, 0.6, 0, { map: tex.clockFace(room.id === 'home' || room.id === 'station' ? '' : 'KOMPANIYA') }));
      face.position.z = 0.031;
      const handMat = std(0x2b2d42, 0.4);
      const minute = new THREE.Group();
      const mHand = box(0.02, p.h * 0.36, 0.01, handMat, 0);
      mHand.position.y = p.h * 0.18;
      minute.add(mHand);
      const hour = new THREE.Group();
      const hHand = box(0.028, p.h * 0.24, 0.01, handMat, 0);
      hHand.position.y = p.h * 0.12;
      hour.add(hHand);
      const second = new THREE.Group();
      const sHand = box(0.008, p.h * 0.42, 0.01, std(0xd1495b, 0.4), 0);
      sHand.position.y = p.h * 0.17;
      second.add(sHand);
      for (const [hand, z] of [
        [hour, 0.04],
        [minute, 0.045],
        [second, 0.05],
      ] as const) {
        hand.position.z = z;
        hand.userData.moves = true;
        g.add(hand);
      }
      g.add(rim, face);
      g.position.set(p.cx, p.cy, 0.05);
      const start = night ? 21 * 60 + 47 : 9 * 60 + 3;
      return {
        object: shadowed(g, true, false),
        animate: (t, _dt, rm) => {
          const minutes = start + t / 6;
          second.rotation.z = rm ? 0 : -Math.floor(t) * ((Math.PI * 2) / 60);
          minute.rotation.z = -((minutes % 60) / 60) * Math.PI * 2;
          hour.rotation.z = -(((minutes / 60) % 12) / 12) * Math.PI * 2;
        },
      };
    }
    case 'shelf': {
      const p = onWall(r, room);
      const g = new THREE.Group();
      const d = 0.32;
      const wood = M.woodDark();
      const back = box(p.w, p.h, 0.03, wood, 0.01);
      back.position.z = 0.015;
      g.add(back);
      for (const y of [-p.h / 2, 0, p.h / 2]) {
        const s = box(p.w, 0.04, d, M.wood(), 0.01);
        s.position.set(0, y, d / 2);
        g.add(s);
      }
      for (const x of [-p.w / 2, p.w / 2]) {
        const s = box(0.04, p.h, d, M.wood(), 0.01);
        s.position.set(x, 0, d / 2);
        g.add(s);
      }
      const colors = [0xd1495b, 0x3d5a80, 0xf2b134, 0x2a9d8f, 0x7b5ea7, 0xe07a5f, 0xf4f1de];
      let k = seed;
      for (const row of [0, 1]) {
        let x = -p.w / 2 + 0.05;
        const baseY = row === 0 ? -p.h / 2 + 0.02 : 0.02;
        while (x < p.w / 2 - 0.07) {
          const bw = 0.04 + ((k * 13) % 4) * 0.012;
          const bh = p.h / 2 - 0.08 - ((k * 7) % 5) * 0.02;
          const b = box(bw, bh, d * 0.8, std(colors[k % colors.length]!, 0.7), 0.004);
          b.position.set(x + bw / 2, baseY + bh / 2, d * 0.45);
          if (k % 9 === 4) b.rotation.z = 0.18;
          g.add(b);
          x += bw + 0.008;
          k++;
        }
      }
      g.position.set(p.cx, p.cy, 0);
      return { object: shadowed(g) };
    }
    case 'lamp': {
      // Shiftdan osilgan chiroq — xona ichida, stollar ustida
      const g = new THREE.Group();
      const x = toX(r.x + r.width / 2);
      const z = 2.4;
      const y = 2.75;
      const cord = cyl(0.006, 0.006, WALL_HEIGHT_M + 2.4 - y, std(0x1d2433, 0.6));
      cord.position.set(0, (WALL_HEIGHT_M + 2.4 - y) / 2 + 0.18, 0);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.24, 32, 1, true), std(0x1d2433, 0.4, 0.3, { side: THREE.DoubleSide }));
      shade.position.y = 0.06;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff1c9, toneMapped: false }));
      bulb.position.y = -0.04;
      const light = new THREE.PointLight(0xffd59a, night ? 4.5 : 1.2, 7, 1.6);
      light.position.y = -0.12;
      g.userData.moves = true;
      g.add(cord, shade, bulb, light);
      g.position.set(x, y, z);
      return {
        object: g,
        animate: (t, _dt, rm) => {
          if (rm) return;
          g.rotation.z = Math.sin(t * 0.7 + seed) * 0.02;
          light.intensity = (night ? 4.5 : 1.2) * (0.97 + Math.sin(t * 3 + seed) * 0.03);
        },
      };
    }
    case 'rug': {
      const f = footprint(r, room);
      const accent = cssHex(accentOf(room));
      const style = room.theme.rug ?? 'ikat';
      const size = Math.min(f.w, f.d);
      const rug =
        style === 'round'
          ? new THREE.Mesh(new THREE.CircleGeometry(size / 2, 64), std(0xffffff, 0.98, 0, { map: tex.roundRug(accent), bumpMap: tex.pile(), bumpScale: 1.6 }))
          : new THREE.Mesh(
              new THREE.PlaneGeometry(f.w, f.d),
              std(0xffffff, 0.98, 0, { map: style === 'stripe' ? tex.stripeRug(accent) : tex.ikatRug(accent), bumpMap: tex.pile(), bumpScale: 1.6 }),
            );
      rug.rotation.x = -Math.PI / 2;
      rug.position.set(f.cx, 0.006, f.cz);
      rug.receiveShadow = true;
      const g = new THREE.Group();
      g.userData.onFloor = true;
      g.add(rug);
      // To‘rtburchak gilamning ikki chetida popuk iplari
      if (style !== 'round') {
        const yarn = std(0xe4dac8, 0.95);
        const random = seeded(seed);
        for (let z = f.cz - f.d / 2 + 0.02; z < f.cz + f.d / 2; z += 0.045)
          for (const s of [-1, 1]) {
            const len = 0.075 + random() * 0.03;
            const tassel = box(len, 0.006, 0.02, yarn, 0);
            tassel.rotation.y = (random() - 0.5) * 0.5;
            tassel.position.set(f.cx + s * (f.w / 2 + len / 2 - 0.005), 0.004, z);
            tassel.receiveShadow = true;
            g.add(tassel);
          }
      }
      return { object: g };
    }
    case 'desk':
    case 'table':
      return buildWorkSurface(item, room, seed);
    case 'counter':
      return buildCounter(item, room);
    case 'cabinet': {
      const f = footprint(r, room);
      const g = new THREE.Group();
      const h = 1.35;
      const kick = 0.08;
      const d = Math.min(f.d, 0.7);
      const plinth = box(f.w - 0.08, kick, d - 0.1, std(0x1b2230, 0.7), 0);
      plinth.position.y = kick / 2;
      const body = box(f.w, h - kick, d, std(0x7b8694, 0.5, 0.3), 0.02);
      body.position.y = kick + (h - kick) / 2;
      g.add(plinth, body);
      const rh = (h - kick - 0.05) / 3;
      for (let i = 0; i < 3; i++) {
        const y = kick + 0.025 + rh * (i + 0.5);
        const drawer = box(f.w - 0.06, rh - 0.03, 0.035, std(0x9aa5b1, 0.45, 0.3), 0.01);
        drawer.position.set(0, y, d / 2 + 0.012);
        const handle = box(0.2, 0.025, 0.035, M.chrome(), 0.008);
        handle.position.set(0, y + 0.04, d / 2 + 0.045);
        const tag = box(0.14, 0.06, 0.006, std(0xf4f1ea, 0.8), 0);
        tag.position.set(0, y + 0.12, d / 2 + 0.031);
        g.add(drawer, handle, tag);
      }
      const cup = mug(0xffffff);
      cup.object.position.set(0, h, 0);
      g.add(cup.object);
      g.position.set(f.cx, 0, Math.min(f.z0 + 0.36, f.cz));
      return { object: shadowed(g) };
    }
    case 'chair':
      return buildTaskChair(item, room, seed);
    case 'plant':
    case 'monstera': {
      const f = footprint(r, room);
      const g = new THREE.Group();
      const vessel = pot(0.25, 0.19, 0.48, seed % 2 ? 0xece6db : 0xb5633a);
      const crown = mergeStatic(item.kind === 'plant' ? shrub(0.36, 0.95, 150, seed) : monsteraCrown(seed));
      crown.position.y = 0.43;
      crown.userData.moves = true;
      g.add(vessel, crown);
      g.position.set(f.cx, 0, f.z1 - 0.35);
      return {
        object: g,
        animate: (t, _dt, rm) => {
          crown.rotation.z = rm ? 0 : Math.sin(t * 0.8 + seed) * 0.018;
          crown.rotation.x = rm ? 0 : Math.cos(t * 0.6 + seed) * 0.014;
        },
      };
    }
    case 'kitchen': {
      // Devorga taqalgan oshxona peshtaxtasi: shkafchalar, rakovina, choynak, yuqori javon
      const f = footprint(r, room);
      const g = new THREE.Group();
      const d = 0.64;
      const h = 0.9;
      const kick = 0.1;
      const plinth = box(f.w - 0.04, kick, d - 0.1, std(0x1b2230, 0.7), 0);
      plinth.position.set(0, kick / 2, -0.05);
      const base = box(f.w, h - kick, d, std(0xf4f1ea, 0.5), 0.02);
      base.position.y = kick + (h - kick) / 2;
      // Fartuk: peshtaxta va javon orasidagi yuviladigan panel
      const splash = box(f.w, 0.5, 0.02, std(0xf4f1ea, 0.25), 0);
      splash.position.set(0, h + 0.28, -d / 2 + 0.01);
      const top = box(f.w + 0.04, 0.05, d + 0.04, std(0x3b4252, 0.3, 0.1), 0.01);
      top.position.y = h + 0.02;
      g.add(plinth, base, splash, top);
      const doors = Math.max(2, Math.round(f.w / 0.6));
      for (let i = 0; i < doors; i++) {
        const dw = f.w / doors;
        const door = box(dw - 0.03, h - kick - 0.06, 0.03, std(tinted(accentOf(room), 0.8), 0.5), 0.01);
        door.position.set(-f.w / 2 + dw * (i + 0.5), kick + (h - kick) / 2 - 0.01, d / 2 + 0.01);
        const knob = box(0.1, 0.015, 0.02, M.chrome(), 0.005);
        knob.position.set(-f.w / 2 + dw * (i + 0.5), h - 0.12, d / 2 + 0.035);
        g.add(door, knob);
      }
      const sink = box(0.42, 0.02, 0.32, M.chrome(), 0.01);
      sink.position.set(f.w / 2 - 0.4, h + 0.05, 0);
      const basin = box(0.34, 0.012, 0.24, std(0x5b6675, 0.35, 0.7), 0);
      basin.position.set(f.w / 2 - 0.4, h + 0.057, 0.01);
      const tap = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 16, Math.PI), M.chrome());
      tap.position.set(f.w / 2 - 0.4, h + 0.06, -0.12);
      const kettle = cyl(0.07, 0.09, 0.2, std(0xd1495b, 0.3, 0.2));
      kettle.position.set(-f.w / 2 + 0.25, h + 0.14, -0.05);
      const spout = cyl(0.012, 0.02, 0.12, std(0xd1495b, 0.3, 0.2), 10);
      spout.position.set(-f.w / 2 + 0.36, h + 0.17, -0.05);
      spout.rotation.z = -0.8;
      const grip = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.011, 8, 16, Math.PI), std(0x1b2230, 0.5));
      grip.position.set(-f.w / 2 + 0.25, h + 0.23, -0.05);
      const shelf = box(f.w * 0.7, 0.04, 0.24, M.wood(), 0.01);
      shelf.position.set(-f.w * 0.1, h + 0.75, -d / 2 + 0.12);
      g.add(sink, basin, tap, kettle, spout, grip, shelf);
      for (const sx of [-1, 1]) {
        const bracket = box(0.03, 0.12, 0.2, M.metal(), 0);
        bracket.position.set(-f.w * 0.1 + sx * f.w * 0.3, h + 0.68, -d / 2 + 0.1);
        g.add(bracket);
      }
      [0xffffff, 0x2a9d8f, 0xf2b134, 0xffffff, 0xd1495b].forEach((c, i) => {
        const m = mug(c);
        m.object.position.set(-f.w * 0.1 - f.w * 0.3 + i * 0.16, h + 0.77, -d / 2 + 0.12);
        g.add(m.object);
      });
      g.position.set(f.cx, 0, f.z0 + d / 2);
      return { object: shadowed(g) };
    }
    case 'fridge': {
      const f = footprint(r, room);
      const g = new THREE.Group();
      const w = Math.min(f.w, 0.75);
      const steel = std(0xe5e9f0, 0.25, 0.4);
      const plinth = box(w - 0.06, 0.08, 0.56, std(0x1b2230, 0.7), 0);
      plinth.position.y = 0.04;
      // Korpus to‘q: eshiklar orasida zichlagich chizig‘i ko‘rinadi
      const body = box(w - 0.01, 1.77, 0.6, steel, 0.03);
      body.position.set(0, 0.965, -0.04);
      const gasket = box(w - 0.04, 1.72, 0.03, std(0x3a4354, 0.8), 0);
      gasket.position.set(0, 0.965, 0.265);
      g.add(plinth, body, gasket);
      for (const [dh, y] of [
        [1.15, 0.665],
        [0.58, 1.555],
      ] as const) {
        const door = box(w, dh, 0.075, steel, 0.025);
        door.position.set(0, y, 0.31);
        g.add(door);
      }
      const h1 = box(0.03, 0.34, 0.045, M.chrome(), 0.01);
      h1.position.set(w / 2 - 0.08, 1.5, 0.37);
      const h2 = h1.clone();
      h2.position.y = 0.98;
      const magnet = box(0.12, 0.09, 0.01, std(0xf2b134, 0.6), 0.005);
      magnet.position.set(-0.12, 1.55, 0.35);
      g.add(h1, h2, magnet);
      g.position.set(f.cx, 0, f.z0 + 0.36);
      return { object: shadowed(g) };
    }
    case 'bistro': {
      // Kafe stoli va ikkita kursi
      const f = footprint(r, room);
      const g = new THREE.Group();
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 40), std(0xf4f1ea, 0.35));
      top.position.y = 0.74;
      const pole = cyl(0.03, 0.03, 0.72, M.metal());
      pole.position.y = 0.37;
      const foot = cyl(0.22, 0.24, 0.03, M.metal());
      foot.position.y = 0.015;
      g.add(top, pole, foot);
      for (const sx of [-1, 1]) {
        const stool = new THREE.Group();
        const seat = cyl(0.17, 0.17, 0.05, std(0xd1495b, 0.5));
        seat.position.y = 0.48;
        const leg = cyl(0.02, 0.02, 0.46, M.metal());
        leg.position.y = 0.23;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.01, 6, 20), M.metal());
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.2;
        stool.add(seat, leg, ring);
        stool.position.set(sx * 0.6, 0, 0.05);
        g.add(stool);
      }
      const m = mug(0x2a9d8f);
      m.object.position.set(0.12, 0.76, 0.05);
      const croissant = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.025, 8, 12, Math.PI * 1.3), std(0xd9a15b, 0.6));
      croissant.rotation.x = -Math.PI / 2;
      croissant.position.set(-0.12, 0.775, 0);
      g.add(m.object, croissant);
      g.position.set(f.cx, 0, f.cz);
      return { object: shadowed(g) };
    }
    case 'sofa':
      return buildSofa(item, room);
    case 'pendant': {
      // Zamonaviy opal shar chiroq — rect ostidagi pol nuqtasi ustida osiladi
      const g = new THREE.Group();
      const x = toX(r.x + r.width / 2);
      const z = Math.max(0.6, toZ(r.y + r.height / 2, room));
      const y = 2.5;
      const cordLen = WALL_HEIGHT_M + 2.4 - y;
      const cord = cyl(0.005, 0.005, cordLen, std(0x1d2433, 0.6), 6);
      cord.position.y = cordLen / 2 + 0.16;
      const cap = cyl(0.05, 0.07, 0.06, std(0xb08d57, 0.3, 0.8), 20);
      cap.position.y = 0.16;
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 32, 20),
        std(0xfff6e5, 0.35, 0, { emissive: 0xffe2b0, emissiveIntensity: night ? 1.6 : 0.7 }),
      );
      const light = new THREE.PointLight(0xffd9a0, night ? 5 : 1.6, 6.5, 1.7);
      light.position.y = -0.2;
      g.userData.moves = true;
      g.add(cord, cap, globe, light);
      g.position.set(x, y, z);
      return {
        object: g,
        animate: (t, _dt, rm) => {
          if (!rm) g.rotation.z = Math.sin(t * 0.6 + seed) * 0.015;
        },
      };
    }
    case 'slats': {
      // Akustik yog‘och reykalar (zamonaviy ofis devori)
      const p = onWall(r, room);
      const g = new THREE.Group();
      const felt = box(p.w, p.h, 0.02, std(night ? 0x1f2533 : 0x2b2f36, 0.95), 0.005);
      g.add(felt);
      const wood = grained(std(night ? 0x8a6a4a : 0xb98a5a, 0.5), GRAIN.wood);
      const n = Math.floor(p.w / 0.075);
      for (let i = 0; i < n; i++) {
        const bat = box(0.042, p.h - 0.02, 0.045, wood, 0.006);
        bat.position.set(-p.w / 2 + 0.04 + i * (p.w / n), 0, 0.03);
        g.add(bat);
      }
      g.position.set(p.cx, p.cy, 0.02);
      return { object: shadowed(g, true, true) };
    }
    case 'tv': {
      const p = onWall(r, room);
      const g = new THREE.Group();
      const frame = box(p.w + 0.06, p.h + 0.06, 0.05, std(0x0b0f19, 0.3, 0.3), 0.012);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), new THREE.MeshBasicMaterial({ map: room.id === 'meeting' ? tex.tvSlide() : room.id === 'station' ? tex.departures() : tex.dashboard(), toneMapped: false }));
      screen.position.z = 0.027;
      const bar = box(p.w * 0.7, 0.06, 0.08, std(0x111827, 0.4), 0.02);
      bar.position.set(0, -p.h / 2 - 0.14, 0.03);
      g.add(frame, screen, bar);
      g.position.set(p.cx, p.cy, 0.04);
      return { object: shadowed(g, true, false) };
    }
    case 'balloons': {
      const f = footprint(r, room);
      const g = new THREE.Group();
      const colors = [0xf472b6, 0xa78bfa, 0xfbbf24, 0x34d399, 0x60a5fa];
      const weight = cyl(0.05, 0.06, 0.07, std(0x9ca3af, 0.3, 0.8), 16);
      weight.position.y = 0.035;
      g.add(weight);
      const items: { mesh: THREE.Group; base: THREE.Vector3; k: number }[] = [];
      colors.forEach((c, i) => {
        const b = new THREE.Group();
        b.userData.moves = true;
        const top = new THREE.Vector3(Math.cos(i * 1.3) * 0.22, 1.75 + (i % 3) * 0.22, Math.sin(i * 1.3) * 0.16);
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.17, 24, 18),
          new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 }),
        );
        ball.scale.set(1, 1.18, 1);
        const knot = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.04, 8), std(c, 0.4));
        knot.position.y = -0.21;
        knot.rotation.x = Math.PI;
        b.add(ball, knot);
        b.position.copy(top);
        const len = top.length() - 0.2;
        const string = cyl(0.002, 0.002, len, std(0xffffff, 0.6), 4);
        string.position.copy(
          top
            .clone()
            .multiplyScalar(0.5)
            .setY((top.y - 0.2) / 2 + 0.07),
        );
        string.lookAt(top.x, top.y, top.z);
        string.rotateX(Math.PI / 2);
        g.add(b, string);
        items.push({ mesh: b, base: top, k: i });
      });
      g.position.set(f.cx, 0, f.cz);
      return {
        object: shadowed(g, true, false),
        animate: (t, _dt, rm) => {
          if (rm) return;
          for (const it of items) {
            it.mesh.position.y = it.base.y + Math.sin(t * 1.1 + it.k) * 0.04;
            it.mesh.rotation.z = Math.sin(t * 0.7 + it.k) * 0.08;
          }
        },
      };
    }
    case 'meetingTable':
      return buildMeetingTable(item, room, seed);
    case 'glassWall': {
      // Xira shisha devor bo‘lagi (majlis xonasi va yo‘lak orasida)
      const p = onWall(r, room);
      const g = new THREE.Group();
      const corridor = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), std(night ? 0x1e2638 : 0xd7dee6, 0.9));
      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(p.w, p.h),
        new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.35, clearcoat: 1 }),
      );
      glass.position.z = 0.03;
      const frost = box(p.w, 0.16, 0.01, std(0xffffff, 0.9, 0, { transparent: true, opacity: 0.7 }), 0);
      frost.position.set(0, -p.h * 0.1, 0.035);
      g.add(corridor, glass, frost);
      const mullion = std(0x1f2937, 0.4, 0.6);
      const cols = Math.max(2, Math.round(p.w / 0.9));
      for (let i = 0; i <= cols; i++) {
        const m = box(0.035, p.h, 0.05, mullion, 0.005);
        m.position.set(-p.w / 2 + (p.w / cols) * i, 0, 0.04);
        g.add(m);
      }
      // Yuqori va pastki yo‘naltirgichlar, eshik tutqichi
      for (const y of [p.h / 2 - 0.03, -p.h / 2 + 0.04]) {
        const rail = box(p.w + 0.04, 0.07, 0.08, mullion, 0.005);
        rail.position.set(0, y, 0.05);
        g.add(rail);
      }
      const pull = cyl(0.014, 0.014, 0.5, M.chrome(), 10);
      pull.position.set(-p.w / 2 + p.w / cols - 0.1, -p.h * 0.15, 0.1);
      g.add(pull);
      g.position.set(p.cx, p.cy, 0.02);
      return { object: g };
    }
    case 'cooler': {
      const f = footprint(r, room);
      const g = new THREE.Group();
      const base = box(0.38, 0.95, 0.38, M.white(), 0.04);
      base.position.y = 0.475;
      const tap1 = box(0.04, 0.05, 0.05, std(0xd1495b, 0.4), 0.01);
      tap1.position.set(-0.07, 0.72, 0.2);
      const tap2 = tap1.clone();
      (tap2 as THREE.Mesh).material = std(0x3d5a80, 0.4);
      tap2.position.x = 0.07;
      const bottle = cyl(0.16, 0.16, 0.42, std(0x8ecae6, 0.1, 0, { transparent: true, opacity: 0.55 }));
      bottle.position.y = 1.17;
      const cap = cyl(0.06, 0.06, 0.06, std(0x3d5a80, 0.4));
      cap.position.y = 0.95;
      g.add(base, tap1, tap2, bottle, cap);
      const bubbles = Array.from({ length: 5 }, () => {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
        g.add(b);
        return b;
      });
      g.position.set(f.cx, 0, f.z1 - 0.3);
      return {
        object: shadowed(g),
        animate: (t, _dt, rm) => {
          bubbles.forEach((b, i) => {
            const k = rm ? 0.5 : (t * 0.3 + i / bubbles.length) % 1;
            b.position.set(Math.sin(i * 2.1) * 0.08, 0.99 + k * 0.36, Math.cos(i * 1.7) * 0.08);
            (b.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - k);
          });
        },
      };
    }
    default:
      return buildExtraDecor(item, room, seed);
  }
}

// ---------- Interaktiv obyektlar ----------

export interface BuiltHotspot extends Built {
  /** «!» belgisi uchun obyektning yuqori nuqtasi */
  top: THREE.Vector3;
  /** Holat o‘zgarganda chaqiriladi (telefon titrashini to‘xtatish, kofe qaynatish va h.k.) */
  setState?(state: HotspotVisualState): void;
  npc?: NpcRig;
}

/** Stol/peshtaxta ustidagi obyekt uchun sirt balandligi va chuqurligi */
function surfaceUnder(def: InteractiveObject, decor: DecorItem[], room: RoomDefinition) {
  const cx = def.bounds.x + def.bounds.width / 2;
  const surfaces = decor.filter(
    (d) =>
      d.kind in SURFACE_Y &&
      cx >= d.rect.x &&
      cx <= d.rect.x + d.rect.width,
  );
  const zWanted = toZ(def.bounds.y + def.bounds.height, room);
  let best: { y: number; z: number } | null = null;
  let bestDist = Infinity;
  for (const s of surfaces) {
    const f = footprint(s.rect, room);
    const y = SURFACE_Y[s.kind as keyof typeof SURFACE_Y];
    // Oshxona peshtaxtasi devorga taqalgan — chuqurligi kichik
    const z = s.kind === 'kitchen' ? f.z0 + 0.32 : Math.min(Math.max(zWanted, f.z0 + 0.25), f.z1 - 0.25);
    const dist = Math.abs(zWanted - z);
    if (dist < bestDist) {
      bestDist = dist;
      best = { y, z };
    }
  }
  return best ?? { y: 0.79, z: zWanted };
}

function quoted(text: string, fallback: string): string {
  return /«([^»]+)»/.exec(text)?.[1] ?? fallback;
}

/** Klaviatura: qiya korpus va alohida tugmalar qatori */
function keyboard(w: number, d: number, body: number, key: number): THREE.Group {
  const g = new THREE.Group();
  const base = box(w, 0.012, d, std(body, 0.5), 0.006);
  base.position.y = 0.008;
  g.add(base);
  const caps = std(key, 0.6);
  const rows = 5;
  const pitch = (d - 0.02) / rows;
  for (let row = 0; row < rows; row++) {
    const widths = row === rows - 1 ? [1.6, 1.2, 1.2, 5.4, 1.2, 1.2, 1.6] : Array.from({ length: 14 }, (_, i) => (i === 0 || i === 13 ? 1.2 : 0.92));
    const unit = (w - 0.024) / widths.reduce((a, b) => a + b, 0);
    let x = -w / 2 + 0.012;
    for (const k of widths) {
      const cap = box(unit * k - 0.0035, 0.007, pitch - 0.0035, caps, 0);
      cap.position.set(x + (unit * k) / 2, 0.0165, -d / 2 + 0.01 + pitch * (row + 0.5));
      g.add(cap);
      x += unit * k;
    }
  }
  g.rotation.x = 0.05;
  return g;
}

function mouse(color: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 10), std(color, 0.35));
  m.scale.set(1, 0.55, 1.65);
  m.position.y = 0.013;
  return m;
}

/** Egiluvchan kabel: nuqtalar orqali o‘tadi */
function cable(points: [number, number, number][], radius = 0.0055): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 14, radius, 5), std(0x1b202b, 0.7));
}

/** Tungi ekspozitsiya yuqori: ekran oqarib, matni yo‘qolmasin */
const screenMaterial = (night: boolean) => new THREE.MeshBasicMaterial({ color: night ? 0xc4cddb : 0xffffff, map: tex.screenUi('mail'), toneMapped: false });

function monitor(withNote: boolean, night: boolean): { group: THREE.Group; cursor: THREE.Mesh } {
  const g = new THREE.Group();
  const dark = std(0x1a1f2a, 0.42, 0.2);
  const steel = std(0xaeb4bd, 0.3, 0.8);
  const still = new THREE.Group();
  // Yupqa ramkali panel, orqasida bo‘rtgan korpus
  const bezel = box(0.68, 0.42, 0.022, dark, 0.008);
  bezel.position.y = 0.37;
  const back = box(0.4, 0.24, 0.03, dark, 0.012);
  back.position.set(0, 0.36, -0.024);
  const chin = box(0.68, 0.018, 0.026, steel, 0.006);
  chin.position.set(0, 0.162, 0);
  const neck = box(0.06, 0.22, 0.022, steel, 0.008);
  neck.position.set(0, 0.13, -0.045);
  neck.rotation.x = -0.12;
  const foot = box(0.25, 0.012, 0.18, steel, 0.006);
  foot.position.set(0, 0.006, -0.03);
  const keys = keyboard(0.44, 0.145, 0xd9dce1, 0xf4f5f7);
  keys.position.set(0, 0, 0.24);
  const pointer = mouse(0xe9ebee);
  pointer.position.set(0.32, 0.013, 0.25);
  still.add(bezel, back, chin, neck, foot, keys, pointer, cable([[0.02, 0.28, -0.04], [0.03, 0.12, -0.09], [0.06, 0.015, -0.13], [0.2, 0.006, -0.2]]), cable([[0.32, 0.012, 0.2], [0.33, 0.006, 0.1], [0.27, 0.006, -0.05], [0.24, 0.006, -0.2]], 0.003));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.375), screenMaterial(night));
  screen.position.set(0, 0.376, 0.0115);
  const cursor = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.012), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
  cursor.position.set(-0.03, 0.3, 0.0125);
  g.add(mergeStatic(shadowed(still)), screen, cursor);
  if (withNote) {
    const note = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), std(0xffffff, 0.8, 0, { map: tex.stickyNote() }));
    note.position.set(0.25, 0.5, 0.0135);
    note.rotation.z = -0.12;
    g.add(note);
  }
  return { group: g, cursor };
}

/** Noutbuk (tungi ofis, kafe): ochiq qopqoq, ekran va klaviatura */
function laptop(night: boolean): { group: THREE.Group; cursor: THREE.Mesh } {
  const g = new THREE.Group();
  const alu = std(0xb9bfc8, 0.32, 0.75);
  const still = new THREE.Group();
  const base = box(0.4, 0.014, 0.27, alu, 0.006);
  base.position.y = 0.009;
  const deck = keyboard(0.34, 0.115, 0x1b2029, 0x2f3642);
  deck.scale.y = 0.35;
  deck.rotation.x = 0;
  deck.position.set(0, 0.0125, -0.045);
  const pad = box(0.13, 0.002, 0.075, std(0xa3aab4, 0.35, 0.6), 0);
  pad.position.set(0, 0.0165, 0.08);
  still.add(base, deck, pad);
  const lid = new THREE.Group();
  lid.position.set(0, 0.016, -0.135);
  lid.rotation.x = -0.24;
  const shell = box(0.4, 0.262, 0.008, alu, 0.004);
  shell.position.y = 0.131;
  const bezel = box(0.388, 0.25, 0.002, std(0x0c0f15, 0.35), 0);
  bezel.position.set(0, 0.131, 0.0045);
  const stillLid = new THREE.Group();
  stillLid.add(shell, bezel);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.368, 0.222), screenMaterial(night));
  screen.position.set(0, 0.136, 0.0062);
  const cursor = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.008), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
  cursor.position.set(-0.02, 0.1, 0.0072);
  lid.add(shadowed(stillLid), screen, cursor);
  g.add(mergeStatic(shadowed(still)), lid);
  return { group: g, cursor };
}

/** «Hammasi bittada» kompyuter (qabulxona, laboratoriya): ingichka oq korpus */
function allInOne(night: boolean): { group: THREE.Group; cursor: THREE.Mesh } {
  const g = new THREE.Group();
  const white = std(0xf0f1f3, 0.35, 0.05);
  const steel = std(0xb9bfc8, 0.3, 0.8);
  const still = new THREE.Group();
  const body = box(0.64, 0.45, 0.02, white, 0.008);
  body.position.y = 0.385;
  const bezel = box(0.612, 0.366, 0.002, std(0x0c0f15, 0.35), 0);
  bezel.position.set(0, 0.413, 0.0105);
  const stand = box(0.16, 0.25, 0.012, steel, 0.005);
  stand.position.set(0, 0.12, -0.06);
  stand.rotation.x = 0.28;
  const foot = box(0.2, 0.01, 0.17, steel, 0.005);
  foot.position.set(0, 0.005, -0.05);
  const keys = keyboard(0.4, 0.12, 0xc9ced5, 0xfafbfc);
  keys.position.set(0, 0, 0.22);
  const pointer = mouse(0xf4f5f6);
  pointer.position.set(0.28, 0.013, 0.23);
  still.add(body, bezel, stand, foot, keys, pointer, cable([[0.05, 0.1, -0.07], [0.1, 0.02, -0.14], [0.2, 0.006, -0.2]], 0.004));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.59, 0.344), screenMaterial(night));
  screen.position.set(0, 0.413, 0.012);
  const cursor = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.012), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
  cursor.position.set(-0.03, 0.345, 0.013);
  g.add(mergeStatic(shadowed(still)), screen, cursor);
  return { group: g, cursor };
}

export function buildHotspot(def: InteractiveObject, room: RoomDefinition, decor: DecorItem[], npcTexture?: THREE.Texture, tint = 0xffffff): BuiltHotspot {
  const b = def.bounds;
  const cx = toX(b.x + b.width / 2);
  const night = room.theme.night ?? false;
  const g = new THREE.Group();
  let animate: Animator | undefined;
  let setState: ((state: HotspotVisualState) => void) | undefined;
  let npc: NpcRig | undefined;
  let lastState: HotspotVisualState | null = null;

  switch (def.kind) {
    case 'computer':
    case 'note': {
      const s = surfaceUnder(def, decor, room);
      // Har bir xonada o‘z kompyuteri: ofisda monitor, kechqurun va kafeda noutbuk, qabulxonada «hammasi bittada»
      const look = def.kind === 'note' ? 'monitor' : (room.theme.computer ?? 'monitor');
      const { group, cursor } = look === 'laptop' ? laptop(night) : look === 'allInOne' ? allInOne(night) : monitor(def.kind === 'note', night);
      g.add(group);
      g.position.set(cx, s.y, s.z - (look === 'laptop' ? 0.05 : 0.15));
      if (night) {
        const glow = new THREE.PointLight(0x8fd3ff, 2.2, 3, 1.8);
        glow.position.set(0, 0.4, 0.4);
        g.add(glow);
      }
      animate = (t) => {
        cursor.visible = Math.floor(t * 2) % 2 === 0;
      };
      break;
    }
    case 'phone': {
      const s = surfaceUnder(def, decor, room);
      const body = box(0.09, 0.012, 0.18, std(0x111827, 0.3, 0.4), 0.008);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.16), new THREE.MeshBasicMaterial({ map: tex.phoneScreen(), toneMapped: false }));
      screen.rotation.x = -Math.PI / 2;
      screen.position.y = 0.007;
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex.radialGlow('239,68,68'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      // Nur doirasi kamera tomon surilgan: stol yuzasiga kirib, kesilib qolmasin
      halo.scale.set(0.38, 0.38, 1);
      halo.position.set(-0.08, 0.13, 0.24);
      g.add(shadowed(body), screen, halo);
      g.position.set(cx, s.y, s.z);
      g.rotation.y = 0.3;
      let ringing = true;
      setState = (state) => {
        ringing = state === 'idle';
        halo.visible = ringing;
      };
      animate = (t, _dt, rm) => {
        const buzz = ringing && !rm && t % 2.2 < 0.5;
        g.position.x = cx + (buzz ? Math.sin(t * 90) * 0.006 : 0);
        g.rotation.y = 0.3 + (buzz ? Math.sin(t * 70) * 0.05 : 0);
        halo.material.opacity = ringing ? 0.5 + Math.sin(t * 6) * 0.3 : 0;
      };
      break;
    }
    case 'device': {
      const z = toZ(b.y + b.height, room);
      const body = box(0.1, 0.025, 0.04, std(0x2563eb, 0.35), 0.008);
      const cap = box(0.035, 0.018, 0.03, M.chrome(), 0.004);
      cap.position.x = 0.065;
      const tag = box(0.03, 0.026, 0.042, std(0xffd166, 0.5), 0.004);
      tag.position.x = -0.03;
      const glint = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex.sparkleStar(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      glint.position.set(0.05, 0.08, 0);
      g.add(shadowed(body), cap, tag, glint);
      g.position.set(cx, 0.0125, z);
      g.rotation.y = 0.6;
      animate = (t, _dt, rm) => {
        const k = rm ? 0.6 : Math.abs(Math.sin(t * 2.4));
        glint.scale.setScalar(0.08 + k * 0.14);
        glint.material.rotation = rm ? 0 : t;
      };
      break;
    }
    case 'poster': {
      const p = onWall(b, room);
      if (/doska/i.test(def.label)) {
        // Oq doska: alyuminiy ramka, marker yozuvlari va marker tokchasi
        const frame = box(p.w + 0.08, p.h + 0.08, 0.035, std(0xc7ccd4, 0.3, 0.8), 0.01);
        const surface = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), std(0xffffff, 0.25, 0, { map: tex.whiteboard() }));
        surface.position.z = 0.02;
        const tray = box(p.w * 0.6, 0.03, 0.08, std(0xc7ccd4, 0.3, 0.8), 0.008);
        tray.position.set(0, -p.h / 2 - 0.05, 0.05);
        g.add(frame, surface, tray);
        [0x1d4ed8, 0xdc2626, 0x111827].forEach((c, i) => {
          const marker = cyl(0.012, 0.012, 0.12, std(c, 0.4), 8);
          marker.rotation.z = Math.PI / 2;
          marker.position.set(-0.12 + i * 0.12, -p.h / 2 - 0.025, 0.06);
          g.add(marker);
        });
        g.position.set(p.cx, p.cy, 0.05);
        break;
      }
      const title = quoted(def.ariaLabel, def.label);
      const accent = /IT|kalit/i.test(title) ? '#2f4f7a' : '#c23b4e';
      const frame = pictureFrame(p.w, p.h, 0.035, 0.035, std(0x2a2f3a, 0.35, 0.3));
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), std(0xffffff, 0.7, 0, { map: tex.poster(title, accent) }));
      paper.position.z = 0.012;
      g.add(frame, paper);
      shadowed(g);
      g.position.set(p.cx, p.cy, wallGap(p, room));
      break;
    }
    case 'door': {
      const p = onWall(b, room);
      const wood = grained(std(0x8a5a38, 0.42), GRAIN.wood);
      const panelWood = grained(std(0x9a6741, 0.42), GRAIN.wood);
      const casing = std(night ? 0x9aa4bd : 0xf1eee7, 0.45);
      const steel = std(0xb9bfc7, 0.28, 0.85);
      // Nalichnik va eshik o‘rni
      for (const sx of [-1, 1]) {
        const jamb = box(0.1, p.h + 0.1, 0.06, casing, 0.012);
        jamb.position.set(sx * (p.w / 2 + 0.05), 0.05, 0);
        g.add(jamb);
      }
      const head = box(p.w + 0.24, 0.12, 0.075, casing, 0.012);
      head.position.set(0, p.h / 2 + 0.06, 0.004);
      const opening = box(p.w, p.h, 0.01, std(0x0d1017, 1), 0);
      opening.position.z = -0.035;
      g.add(head, opening);
      // Tavaqa: chap qirrasidagi oshiq-moshiqda; matnda «qiya ochiq» bo‘lsa, haqiqatan ochiq turadi
      const leaf = new THREE.Group();
      leaf.position.set(-p.w / 2 + 0.01, 0, 0);
      leaf.rotation.y = /ochiq/i.test(def.ariaLabel) ? -0.3 : 0;
      const w = p.w - 0.02;
      const slab = box(w, p.h - 0.015, 0.045, wood, 0.006);
      slab.position.set(w / 2, 0, 0);
      leaf.add(slab);
      for (const [ph, y] of [
        [p.h * 0.36, p.h * 0.255],
        [p.h * 0.4, -p.h * 0.21],
      ] as const) {
        const pw = w * 0.68;
        const recess = box(pw, ph, 0.004, std(0x4a2d1a, 0.7), 0);
        recess.position.set(w / 2, y, 0.0225);
        const field = box(pw - 0.05, ph - 0.05, 0.018, panelWood, 0.008);
        field.position.set(w / 2, y, 0.026);
        leaf.add(recess, field);
      }
      const kick = box(w - 0.08, 0.16, 0.004, steel, 0);
      kick.position.set(w / 2, -p.h / 2 + 0.11, 0.024);
      const rose = box(0.045, 0.17, 0.012, steel, 0.005);
      rose.position.set(w - 0.07, -0.03, 0.028);
      const neck = cyl(0.01, 0.01, 0.05, steel, 10);
      neck.rotation.x = Math.PI / 2;
      neck.position.set(w - 0.07, 0, 0.055);
      const lever = box(0.13, 0.02, 0.018, steel, 0.008);
      lever.position.set(w - 0.125, 0, 0.082);
      leaf.add(kick, rose, neck, lever);
      for (const y of [p.h * 0.38, 0, -p.h * 0.38]) {
        const hinge = cyl(0.011, 0.011, 0.09, steel, 8);
        hinge.position.set(0, y, 0.026);
        leaf.add(hinge);
      }
      g.add(leaf);
      const title = def.label.split(' ')[0]?.toUpperCase() ?? 'XONA';
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshBasicMaterial({ map: tex.label(title, '#1e3a5f'), transparent: true }));
      sign.position.set(0, p.h / 2 + 0.25, 0.04);
      g.add(sign);
      shadowed(g);
      g.position.set(p.cx, p.cy, 0.035);
      break;
    }
    case 'printer': {
      // Tarmoq printeri: patnisda unutilgan varaqlar, ekrani «tayyor» deb miltillaydi
      const shell = std(0xe8ebef, 0.5);
      const cabinet = box(0.72, 0.62, 0.6, std(0x3a4354, 0.55), 0.02);
      cabinet.position.y = 0.31;
      const body = box(0.74, 0.4, 0.62, shell, 0.03);
      body.position.y = 0.83;
      const mouth = box(0.54, 0.1, 0.04, std(0x141925, 0.7), 0);
      mouth.position.set(0, 0.84, 0.3);
      const tray = box(0.52, 0.02, 0.26, std(0x3a4354, 0.5), 0.005);
      tray.position.set(0, 0.79, 0.4);
      const lid = box(0.72, 0.09, 0.58, std(0x2a3342, 0.5), 0.02);
      lid.position.y = 1.08;
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), new THREE.MeshBasicMaterial({ color: 0x46b8ff, toneMapped: false }));
      panel.position.set(0.23, 0.97, 0.313);
      const papers = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const sheet = box(0.4, 0.004, 0.27, std(0xffffff, 0.8), 0);
        sheet.position.set((i - 1.5) * 0.012, 0.806 + i * 0.006, 0.42);
        sheet.rotation.y = (i - 1.5) * 0.05;
        papers.add(sheet);
      }
      g.add(cabinet, body, mouth, tray, lid, panel, papers);
      shadowed(g);
      g.position.set(cx, 0, toZ(b.y + b.height, room));
      setState = (state) => {
        papers.visible = state !== 'done';
      };
      animate = (t, _dt, rm) => panel.material.color.setHex(rm || Math.floor(t * 1.5) % 2 ? 0x46b8ff : 0x1f5f8a);
      break;
    }
    case 'box': {
      const s = surfaceUnder(def, decor, room);
      const cardboard = std(0xc99a63, 0.85);
      const body = box(0.46, 0.3, 0.34, cardboard, 0.01);
      body.position.y = 0.15;
      for (const side of [-1, 1]) {
        const flap = box(0.46, 0.012, 0.17, cardboard, 0.004);
        flap.position.set(0, 0.3, side * 0.2);
        flap.rotation.x = side * 0.9;
        g.add(flap);
      }
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.12), new THREE.MeshBasicMaterial({ map: tex.label('IT', '#1e3a5f'), transparent: true }));
      lbl.position.set(0, 0.16, 0.172);
      g.add(shadowed(body), lbl);
      g.position.set(cx, s.y, s.z);
      break;
    }
    case 'qr': {
      // «Bepul kofe!» QR plakati — devorda
      const p = onWall(b, room);
      const frame = box(p.w + 0.05, p.h + 0.05, 0.02, std(0xffffff, 0.6), 0.01);
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), std(0xffffff, 0.6, 0, { map: tex.qrPoster() }));
      paper.position.z = 0.015;
      const tapeMat = std(0xf8e7a1, 0.8, 0, { transparent: true, opacity: 0.85 });
      for (const sx of [-1, 1]) {
        const tape = box(0.14, 0.04, 0.005, tapeMat, 0);
        tape.position.set(sx * (p.w / 2 - 0.03), p.h / 2 - 0.01, 0.025);
        tape.rotation.z = sx * 0.5;
        g.add(tape);
      }
      g.add(frame, paper);
      g.position.set(p.cx, p.cy, 0.04);
      g.rotation.z = 0.03;
      break;
    }
    case 'coffee': {
      // Espresso mashinasi: tayyorlanganda — qahva oqimi, finjon to‘ladi, bug‘ ko‘tariladi
      const s = surfaceUnder(def, decor, room);
      const body = box(0.42, 0.46, 0.36, std(0x1f2937, 0.35, 0.5), 0.04);
      body.position.y = 0.23;
      const top = box(0.44, 0.06, 0.38, M.chrome(), 0.02);
      top.position.y = 0.48;
      const head = cyl(0.05, 0.06, 0.06, M.chrome());
      head.position.set(0, 0.3, 0.2);
      const tray = box(0.32, 0.03, 0.14, M.chrome(), 0.01);
      tray.position.set(0, 0.015, 0.24);
      const display = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.07), new THREE.MeshBasicMaterial({ map: tex.coffeeDisplay(false), toneMapped: false }));
      display.position.set(0, 0.4, 0.182);
      const cup = new THREE.Group();
      const cupBody = cyl(0.045, 0.036, 0.08, std(0xffffff, 0.3));
      cupBody.position.y = 0.04;
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 16, Math.PI), std(0xffffff, 0.3));
      handle.rotation.z = -Math.PI / 2;
      handle.position.set(0.05, 0.045, 0);
      const coffee = cyl(0.04, 0.04, 0.004, std(0x5a3418, 0.25));
      coffee.position.y = 0.01;
      cup.add(cupBody, handle, coffee);
      cup.position.set(0, 0.03, 0.24);
      const stream = cyl(0.006, 0.006, 0.17, new THREE.MeshBasicMaterial({ color: 0x5a3418 }));
      stream.position.set(0, 0.19, 0.24);
      stream.visible = false;
      const beans = new THREE.Group();
      for (let i = 0; i < 7; i++) {
        const bean = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), std(0x4a2c17, 0.5));
        bean.scale.set(1, 0.6, 1.3);
        bean.position.set(-0.32 + (i % 4) * 0.035, 0.012, 0.18 + Math.floor(i / 4) * 0.04);
        bean.rotation.y = i;
        beans.add(bean);
      }
      const steam = Array.from({ length: 6 }, (_, i) => {
        const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.radialGlow('255,255,255'), transparent: true, depthWrite: false, opacity: 0 }));
        puff.userData.seed = i / 6;
        return puff;
      });
      const light = new THREE.PointLight(0xffb36b, 0, 1.6, 2);
      light.position.set(0, 0.25, 0.35);
      g.add(shadowed(body), shadowed(top), head, tray, display, shadowed(cup), stream, beans, light, ...steam);
      g.position.set(cx, s.y, s.z);

      let brewAt = -1;
      let brewed = false;
      setState = (state) => {
        if (state === 'done' && !brewed) {
          brewed = true;
          brewAt = -2; // keyingi kadrda boshlanadi
          (display.material as THREE.MeshBasicMaterial).map = tex.coffeeDisplay(true);
        }
      };
      animate = (t, _dt, rm) => {
        if (brewAt === -2) brewAt = t;
        const since = brewAt >= 0 ? t - brewAt : -1;
        const pouring = since >= 0 && since < 2.2;
        stream.visible = pouring && !rm;
        if (pouring) stream.scale.y = 0.9 + Math.sin(t * 40) * 0.1;
        const fill = brewed ? (rm ? 1 : Math.min(1, Math.max(0, since) / 2.2)) : 0;
        coffee.position.y = 0.01 + fill * 0.06;
        coffee.scale.setScalar(0.85 + fill * 0.15);
        light.intensity = pouring ? 1.2 + Math.sin(t * 9) * 0.3 : brewed ? 0.4 : 0;
        steam.forEach((puff) => {
          const k = (t * 0.45 + (puff.userData.seed as number)) % 1;
          const active = brewed && since > 1 && !rm;
          puff.visible = active;
          if (!active) return;
          puff.position.set(Math.sin(t + k * 6) * 0.03, 0.12 + k * 0.45, 0.24);
          puff.scale.setScalar(0.06 + k * 0.16);
          puff.material.opacity = 0.35 * (1 - k);
        });
      };
      break;
    }
    case 'npc': {
      const z0 = toZ(b.y + b.height, room);
      // Agar NPC jihoz izi ichida qolsa — orqasiga suramiz
      let z = z0;
      for (const d of decor) {
        if (!d.solid) continue;
        const f = footprint(d.rect, room);
        if (cx > f.x0 && cx < f.x1 && z > f.z0 - 0.1 && z < f.z1) z = f.z0 - 0.3;
      }
      npc = new NpcRig(def, npcTexture, tint);
      g.add(npc.root);
      g.position.set(cx, 0, z);
      const rig = npc;
      animate = (t, dt, rm) => rig.animate(t, dt, rm);
      setState = (state) => {
        // Suhbat yaxshi yakunlandi — hamkasb xursand
        if (state === 'done' && lastState !== null && lastState !== 'done') rig.greet(1.8);
        lastState = state;
      };
      break;
    }
  }

  const bbox = new THREE.Box3().setFromObject(g);
  if (npc) {
    // Rasm yuklanguncha ham balandlik ma’lum
    bbox.max.y = Math.max(bbox.max.y, npc.height);
  }
  const top = new THREE.Vector3((bbox.min.x + bbox.max.x) / 2, bbox.max.y + 0.32, (bbox.min.z + bbox.max.z) / 2);
  return { object: g, animate, top, setState, npc };
}
