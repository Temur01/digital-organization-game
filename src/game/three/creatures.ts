import * as THREE from 'three';

/**
 * Zararli dasturlarni ifodalovchi multfilm jonzotlari. Rasm emas — hammasi koddan yig‘iladi.
 * Har biri +z tomonga (o‘yinchiga) qaraydi va taxminan 1 birlik balandlikda.
 */
export type Species = 'virus' | 'worm' | 'trojan' | 'spy' | 'phisher';
export const SPECIES: readonly Species[] = ['virus', 'worm', 'trojan', 'spy', 'phisher'];
export type Mood = 'idle' | 'laugh' | 'hurt';

export interface Creature {
  group: THREE.Group;
  /** `t` — soniya. Harakat faqat `t` ga bog‘liq: vaqt to‘xtasa, jonzot ham qotadi */
  update(t: number, mood: Mood): void;
}

const skin = (color: number, glow = 0.22) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: 0.45, metalness: 0.05 });
const flat = (color: number) => new THREE.MeshBasicMaterial({ color });

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

interface Face {
  group: THREE.Group;
  update(t: number, mood: Mood): void;
}

/** Ko‘zlar, qovoqlar va tishli og‘iz: kayfiyatga qarab o‘zgaradi */
function buildFace(size: number, eyeGap: number, brow: number, withMouth = true): Face {
  const group = new THREE.Group();
  const eyes: { ball: THREE.Group; brow: THREE.Mesh; side: number }[] = [];
  for (const side of [-1, 1]) {
    const ball = new THREE.Group();
    ball.position.set(side * eyeGap, 0, 0);
    ball.add(mesh(new THREE.SphereGeometry(size, 18, 14), flat(0xffffff)), mesh(new THREE.SphereGeometry(size * 0.5, 14, 10), flat(0x10142b), -side * size * 0.18, -size * 0.08, size * 0.66));
    const lid = mesh(new THREE.BoxGeometry(size * 2.3, size * 0.55, size * 0.7), flat(brow), side * eyeGap, size * 0.95, size * 0.45);
    group.add(ball, lid);
    eyes.push({ ball, brow: lid, side });
  }
  const mouth = new THREE.Group();
  mouth.position.set(0, -size * 1.95, 0);
  if (withMouth) {
    const w = eyeGap * 1.9;
    const hole = mesh(new THREE.SphereGeometry(w * 0.5, 20, 12), flat(0x1b0b22));
    hole.scale.set(1, 0.5, 0.35);
    mouth.add(hole);
    const tooth = new THREE.ConeGeometry(w * 0.085, w * 0.2, 4);
    for (let i = -1; i <= 1; i++) {
      const top = mesh(tooth, flat(0xffffff), i * w * 0.24, w * 0.14, w * 0.17);
      top.rotation.x = Math.PI;
      mouth.add(top);
    }
    group.add(mouth);
  }
  return {
    group,
    update(t, mood) {
      const blink = mood === 'idle' && t % 3.4 < 0.12 ? 0.12 : 1;
      for (const e of eyes) {
        e.ball.scale.set(1, mood === 'laugh' ? 0.55 : mood === 'hurt' ? 1.3 : blink, 1);
        // Jahldor qosh; og‘riqda — yuqoriga ko‘tariladi
        e.brow.rotation.z = e.side * (mood === 'hurt' ? -0.45 : 0.42);
        e.brow.position.y = size * (mood === 'hurt' ? 1.5 : 0.95);
      }
      mouth.scale.y = mood === 'laugh' ? 1.25 + Math.sin(t * 16) * 0.45 : mood === 'hurt' ? 1.6 : 0.75 + Math.sin(t * 2) * 0.1;
    },
  };
}

function virus(): Creature {
  const group = new THREE.Group();
  const body = mesh(new THREE.IcosahedronGeometry(0.42, 3), skin(0xff4f74));
  const count = 26;
  const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.035, 0.2, 6), skin(0xc22d55), count);
  const knobs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.062, 10, 8), skin(0xffb14a, 0.5), count);
  const up = new THREE.Vector3(0, 1, 0);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    const dir = new THREE.Vector3(Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r);
    // Yuz oldidagi tikanlar ko‘zni to‘smasin
    const hidden = dir.z > 0.72;
    q.setFromUnitVectors(up, dir);
    stems.setMatrixAt(i, m.compose(dir.clone().multiplyScalar(hidden ? 0 : 0.5), q, one));
    knobs.setMatrixAt(i, m.compose(dir.clone().multiplyScalar(hidden ? 0 : 0.62), q, one));
  }
  const spikes = new THREE.Group();
  spikes.add(stems, knobs);
  const face = buildFace(0.11, 0.15, 0x7a1235);
  face.group.position.set(0, 0.09, 0.36);
  group.add(body, spikes, face.group);
  return {
    group,
    update(t, mood) {
      spikes.rotation.set(Math.sin(t * 0.9) * 0.18, 0, Math.sin(t * 0.7) * 0.35);
      spikes.scale.setScalar(1 + Math.sin(t * (mood === 'laugh' ? 14 : 3.2)) * 0.05);
      body.scale.set(1 + Math.sin(t * 3.2) * 0.03, 1 - Math.sin(t * 3.2) * 0.03, 1);
      face.update(t, mood);
    },
  };
}

function worm(): Creature {
  const group = new THREE.Group();
  const even = skin(0x9be15d);
  const odd = skin(0x4fb85a);
  const parts = Array.from({ length: 8 }, (_, i) => {
    const s = mesh(new THREE.SphereGeometry(0.25 - i * 0.02, 18, 14), i % 2 ? odd : even);
    group.add(s);
    return s;
  });
  const face = buildFace(0.085, 0.1, 0x22602c);
  face.group.position.set(0, 0.07, 0.2);
  parts[0]!.add(face.group);
  const antennae = [-1, 1].map((side) => {
    const a = new THREE.Group();
    a.position.set(side * 0.1, 0.2, 0);
    a.add(mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.2, 6), odd, 0, 0.1, 0), mesh(new THREE.SphereGeometry(0.04, 10, 8), skin(0xffe066, 0.8), 0, 0.21, 0));
    a.rotation.z = -side * 0.4;
    parts[0]!.add(a);
    return a;
  });
  return {
    group,
    update(t, mood) {
      const speed = mood === 'idle' ? 3 : 9;
      parts.forEach((p, i) => {
        // Bosh tik turadi, tana ortida to‘lqinlanadi
        p.position.set(Math.sin(t * speed * 0.5 - i * 0.7) * 0.05 * (i + 1), 0.28 - i * 0.12 + Math.max(0, Math.sin(t * speed - i * 0.9)) * 0.1, -i * 0.13);
      });
      antennae.forEach((a, i) => (a.rotation.x = Math.sin(t * 5 + i) * 0.25));
      face.update(t, mood);
    },
  };
}

function trojan(): Creature {
  const group = new THREE.Group();
  const shell = skin(0x8b5cf6);
  const dark = skin(0x32206b);
  const wings = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    const w = mesh(new THREE.SphereGeometry(0.42, 22, 14, 0, Math.PI, 0, Math.PI / 2), shell);
    w.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2;
    w.scale.set(1.25, 0.95, 0.98);
    pivot.add(w);
    group.add(pivot);
    return { pivot, side };
  });
  const belly = mesh(new THREE.SphereGeometry(0.39, 20, 12), dark);
  belly.scale.set(0.95, 0.4, 1.2);
  const head = mesh(new THREE.SphereGeometry(0.25, 18, 14), dark, 0, 0.08, 0.46);
  const horn = mesh(new THREE.ConeGeometry(0.055, 0.3, 8), skin(0xffc857, 0.4), 0, 0.33, 0.52);
  horn.rotation.x = 0.4;
  const face = buildFace(0.08, 0.1, 0xc4b5fd);
  face.group.position.set(0, 0.12, 0.66);
  group.add(belly, head, horn, face.group);
  const legs: { pivot: THREE.Group; side: number; i: number }[] = [];
  const legGeo = new THREE.CapsuleGeometry(0.03, 0.3, 4, 8);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.3, -0.04, 0.26 - i * 0.27);
      const leg = mesh(legGeo, dark, side * 0.14, -0.1, 0);
      leg.rotation.z = side * 0.9;
      pivot.add(leg);
      group.add(pivot);
      legs.push({ pivot, side, i });
    }
  }
  return {
    group,
    update(t, mood) {
      const speed = mood === 'idle' ? 8 : 20;
      for (const l of legs) {
        const phase = t * speed + (l.i + (l.side > 0 ? 1 : 0)) * Math.PI;
        l.pivot.rotation.y = Math.sin(phase) * 0.35;
        l.pivot.rotation.z = Math.max(0, Math.cos(phase)) * 0.25 * l.side;
      }
      const open = mood === 'idle' ? Math.max(0, Math.sin(t * 0.8) - 0.8) * 1.2 : 0.4 + Math.sin(t * 30) * 0.12;
      for (const w of wings) w.pivot.rotation.z = -w.side * open;
      face.update(t, mood);
    },
  };
}

function spy(): Creature {
  const group = new THREE.Group();
  const cyan = skin(0x2fc6e8);
  const ball = new THREE.Group();
  const iris = new THREE.Group();
  iris.add(mesh(new THREE.SphereGeometry(0.19, 20, 14), flat(0xff8a3d), 0, 0, 0.27), mesh(new THREE.SphereGeometry(0.1, 16, 12), flat(0x10142b), 0, 0, 0.38), mesh(new THREE.SphereGeometry(0.03, 8, 8), flat(0xffffff), 0.07, 0.08, 0.45));
  ball.add(mesh(new THREE.SphereGeometry(0.39, 26, 18), flat(0xf4f7ff)), iris);
  // Yuqori va pastki qovoq — ko‘z soqqasini yopadigan yarim sharlar
  const lids = [1, -1].map((side) => {
    const lid = mesh(new THREE.SphereGeometry(0.43, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), cyan);
    lid.userData.side = side;
    group.add(lid);
    return lid;
  });
  group.add(ball);
  const tentacles = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return Array.from({ length: 5 }, (_, j) => {
      const s = mesh(new THREE.SphereGeometry(0.085 - j * 0.01, 10, 8), cyan);
      s.userData = { a, j };
      group.add(s);
      return s;
    });
  }).flat();
  return {
    group,
    update(t, mood) {
      const look = mood === 'idle' ? 1 : 0;
      iris.rotation.set(Math.sin(t * 0.9) * 0.25 * look, Math.sin(t * 1.4) * 0.45 * look, 0);
      const blink = mood === 'idle' && t % 2.8 < 0.14;
      const open = blink ? 0.05 : mood === 'laugh' ? 0.45 + Math.sin(t * 16) * 0.12 : mood === 'hurt' ? 1.25 : 0.8;
      for (const lid of lids) lid.rotation.x = lid.userData.side > 0 ? -open : Math.PI + open;
      const speed = mood === 'idle' ? 2.4 : 10;
      for (const s of tentacles) {
        const { a, j } = s.userData as { a: number; j: number };
        const wave = Math.sin(t * speed - j * 0.8 + a * 2) * 0.022 * j;
        s.position.set(Math.cos(a) * (0.2 + j * 0.02) + wave, -0.33 - j * 0.075, Math.sin(a) * (0.2 + j * 0.02) + wave);
      }
    },
  };
}

function phisher(): Creature {
  const group = new THREE.Group();
  const orange = skin(0xff8f3f);
  const deep = skin(0xc4531b);
  const body = mesh(new THREE.SphereGeometry(0.42, 24, 18), orange);
  body.scale.set(0.95, 0.9, 1.1);
  const tail = new THREE.Group();
  tail.position.z = -0.42;
  const fan = mesh(new THREE.ConeGeometry(0.28, 0.4, 4), deep, 0, 0, -0.2);
  fan.rotation.x = Math.PI / 2;
  fan.scale.x = 0.25;
  tail.add(fan);
  const fins = [-1, 1].map((side) => {
    const f = mesh(new THREE.ConeGeometry(0.13, 0.32, 4), deep, side * 0.46, -0.05, 0);
    f.rotation.z = side * 1.9;
    f.scale.z = 0.3;
    f.userData.side = side;
    return f;
  });
  const face = buildFace(0.12, 0.17, 0x7c2d12);
  face.group.position.set(0, 0.12, 0.38);
  // Peshonadagi qarmoq: aldov xati ham shunday «xo‘rak» bilan keladi
  const lure = new THREE.Group();
  lure.position.set(0, 0.34, 0.1);
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(0, 0.4, 0.05), new THREE.Vector3(0, 0.28, 0.42));
  const bulbMat = flat(0xfff3a0);
  lure.add(mesh(new THREE.TubeGeometry(curve, 14, 0.016, 6), deep), mesh(new THREE.SphereGeometry(0.075, 14, 10), bulbMat, 0, 0.24, 0.42));
  const hook = mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 18, Math.PI * 1.25), flat(0xdfe8ff), 0, 0.1, 0.42);
  hook.rotation.z = Math.PI * 0.85;
  lure.add(hook);
  group.add(body, tail, ...fins, face.group, lure);
  return {
    group,
    update(t, mood) {
      const speed = mood === 'idle' ? 4 : 14;
      tail.rotation.y = Math.sin(t * speed) * 0.5;
      group.children[0]!.rotation.y = Math.sin(t * speed + 0.6) * 0.05;
      for (const f of fins) f.rotation.x = Math.sin(t * speed * 0.8) * 0.4 * (f.userData.side as number);
      lure.rotation.set(Math.sin(t * 2.2) * 0.12, 0, Math.sin(t * 1.7) * 0.16);
      bulbMat.color.setScalar(0.75 + Math.sin(t * 5) * 0.25).multiply(new THREE.Color(0xfff3a0));
      face.update(t, mood);
    },
  };
}

const BUILDERS: Record<Species, () => Creature> = { virus, worm, trojan, spy, phisher };

export function buildCreature(species: Species): Creature {
  const creature = BUILDERS[species]();
  creature.update(0, 'idle');
  return creature;
}
