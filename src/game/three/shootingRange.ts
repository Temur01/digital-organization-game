import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { isLowPowerDevice } from '../../app/device';
import { buildCreature, SPECIES, type Creature, type Mood, type Species } from './creatures';
import { FrameGovernor, qualityLadder, shouldRenderFrame } from './quality';
import * as tex from './textures';

/**
 * 3D nishonlar zali. Sahna faqat chizadi va «urildi» / «yetib keldi» deb xabar beradi:
 * to‘g‘ri-noto‘g‘rini quiz/engine.ts va quiz/hunt.ts hal qiladi.
 */
export interface RangeTarget {
  id: string;
  text: string;
  /** Kichik yorliq (tur). Bo‘lmasa — faqat raqam */
  tag?: string;
}

export interface RangeEvents {
  onHit(id: string): void;
  onPass(id: string): void;
  onShot(): void;
}

export interface Range {
  /** Joyida suzib turadigan javob taxtalari */
  showBoard(targets: RangeTarget[]): void;
  /** Ketma-ket uchib keladigan nishonlar */
  launchWave(targets: RangeTarget[], pace: { travel: number; interval: number }): void;
  mark(id: string, tone: 'good' | 'bad' | 'dim'): void;
  /** Qalqon chaqnashi va uchqunlar. `hidden` — nishon ichidan chiqadigan jonzot (faqat qarordan keyin aytiladi) */
  feedback(id: string, good: boolean, hidden?: Species): void;
  /** Javob taxtalari yonidagi raqib: to‘g‘ri javobda yo‘q qilinadi, xatoda kuladi */
  setRival(species: Species): void;
  rivalReact(good: boolean): void;
  shootSlot(slot: number): void;
  setPaused(paused: boolean): void;
  dispose(): void;
}

const LANES = 3;
/** Tor ekranda ikki yo‘lak: pastki qism izoh uchun bo‘sh qoladi */
const LANES_PORTRAIT = 2;
const PORTRAIT_ASPECT = 1.15;
const FAR = -13.5;
const NEAR = -5;
const BOARD_Z = -7;
const SHOT_SECONDS = 0.13;
const MUZZLE = new THREE.Vector3(0, -1.42, -3.3);
const COLORS = { idle: 0x38bdf8, good: 0x34d399, bad: 0xfb7185 };

interface Entry {
  id: string;
  group: THREE.Group;
  edge: THREE.MeshBasicMaterial;
  face: THREE.MeshBasicMaterial;
  body: THREE.MeshStandardMaterial;
  slot: number;
  moving: boolean;
  age: number;
  locked: boolean;
  spin: number;
  shake: number;
  opacity: number;
}

interface Effect {
  obj: THREE.Object3D;
  age: number;
  life: number;
  update(k: number, dt: number): void;
}

function wrap(g: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && g.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return line ? [...lines, line] : lines;
}

/** Nishon yuzi: raqam, tur va o‘zi sig‘adigan matn */
function faceTexture(t: RangeTarget, slot: number, w: number, h: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const font = (size: number) => `800 ${size}px "Manrope Variable", system-ui, sans-serif`;
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#16264f');
  grad.addColorStop(1, '#0b1430');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(127,240,228,0.09)';
  g.lineWidth = 3;
  for (const r of [0.3, 0.55, 0.8]) {
    g.beginPath();
    g.arc(w / 2, h / 2, h * r, 0, Math.PI * 2);
    g.stroke();
  }

  const badge = 74;
  const pad = 34;
  g.fillStyle = '#7ff0e4';
  g.beginPath();
  g.roundRect(pad, t.tag ? pad - 6 : h / 2 - badge / 2, badge, badge, 20);
  g.fill();
  g.fillStyle = '#07122b';
  g.font = font(48);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(slot + 1), pad + badge / 2, (t.tag ? pad - 6 : h / 2 - badge / 2) + badge / 2 + 3);

  const left = t.tag ? pad : pad + badge + 28;
  const top = t.tag ? pad + badge + 4 : 20;
  const width = w - left - pad;
  const height = h - top - 22;
  g.textAlign = 'left';
  if (t.tag) {
    g.fillStyle = '#b6d8f5';
    g.font = font(36);
    g.fillText(t.tag, pad + badge + 20, pad + badge / 2 - 2);
  }
  let size = 60;
  let lines: string[] = [];
  for (; size >= 30; size -= 3) {
    g.font = font(size);
    lines = wrap(g, t.text, width);
    if (lines.length * size * 1.18 <= height && lines.every((l) => g.measureText(l).width <= width)) break;
  }
  g.fillStyle = '#ffffff';
  const y0 = top + (height - lines.length * size * 1.18) / 2 + size * 0.6;
  lines.forEach((l, i) => g.fillText(l, left, y0 + i * size * 1.18, width));

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function gridTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#050a1c';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#2b7fa8';
  g.lineWidth = 3;
  g.strokeRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(12, 24);
  t.anisotropy = 4;
  return t;
}

/** Zal: server javonlari, yorug‘ arkalar, panjarali pol va oxiridagi qalqon belgisi */
function buildHall(scene: THREE.Scene, low: boolean): (t: number, dt: number) => void {
  const grid = gridTexture();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 48), new THREE.MeshBasicMaterial({ map: grid }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -3.1, -18);
  const ceiling = floor.clone();
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 5.2;
  scene.add(floor, ceiling);

  const cabinetMat = new THREE.MeshStandardMaterial({ color: 0x3a4a80, roughness: 0.7 });
  const stripA = new THREE.MeshBasicMaterial({ color: 0x3dd6c6 });
  const stripB = new THREE.MeshBasicMaterial({ color: 0x8b7bf5 });
  for (let i = 0; i < 8; i++) {
    for (const side of [-1, 1]) {
      const rack = new THREE.Mesh(
        new THREE.PlaneGeometry(3.5, 6.4),
        new THREE.MeshBasicMaterial({ map: tex.rackFront(i % 3, true), color: 0x9db4e8 }),
      );
      rack.position.set(side * 8.6, 0, -3 - i * 4);
      rack.rotation.y = -side * Math.PI * 0.5;
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.8, 3.8), cabinetMat);
      cabinet.position.set(side * 8.92, 0, rack.position.z);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 3.5), side < 0 ? stripA : stripB);
      strip.position.set(side * 8.58, 3.3, rack.position.z);
      scene.add(rack, cabinet, strip);
    }
  }

  const arches: THREE.MeshBasicMaterial[] = [];
  const bar = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < 7; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? 0x8b7bf5 : 0x3dd6c6, transparent: true });
    arches.push(mat);
    const z = -5 - i * 4;
    const parts: [number, number, number, number][] = [
      [-8.2, 0.9, 0.1, 8],
      [8.2, 0.9, 0.1, 8],
      [0, 4.9, 16.5, 0.1],
    ];
    for (const [x, y, sx, sy] of parts) {
      const m = new THREE.Mesh(bar, mat);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, 0.12);
      scene.add(m);
    }
  }

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.radialGlow('61,150,220'), transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
  glow.scale.set(26, 20, 1);
  glow.position.set(0, 1, -33);
  scene.add(glow);

  const shape = new THREE.Shape();
  shape.moveTo(0, 2.6);
  shape.quadraticCurveTo(1.2, 2, 2.3, 1.9);
  shape.quadraticCurveTo(2.4, -1.2, 0, -2.6);
  shape.quadraticCurveTo(-2.4, -1.2, -2.3, 1.9);
  shape.quadraticCurveTo(-1.2, 2, 0, 2.6);
  const emblem = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(shape.getPoints(24)), new THREE.LineBasicMaterial({ color: 0x7ff0e4, fog: false }));
  const core = new THREE.Mesh(new THREE.ShapeGeometry(shape, 16), new THREE.MeshBasicMaterial({ color: 0x1b5f86, transparent: true, opacity: 0.55, fog: false }));
  emblem.add(core);
  emblem.position.set(0, 1.2, -31);
  emblem.scale.setScalar(1.7);
  scene.add(emblem);

  const count = low ? 60 : 160;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) pos.set([(Math.random() - 0.5) * 16, Math.random() * 7.6 - 2.8, -Math.random() * 30], i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ map: tex.radialGlow('127,240,228'), size: 0.09, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })));

  return (t, dt) => {
    grid.offset.y += dt * 0.12;
    arches.forEach((m, i) => (m.opacity = 0.55 + 0.35 * Math.sin(t * 1.6 - i * 0.8)));
    for (let i = 0; i < count; i++) {
      const z = pos[i * 3 + 2]! + dt * 1.1;
      pos[i * 3 + 2] = z > 0 ? -30 : z;
    }
    geo.attributes.position!.needsUpdate = true;
  };
}

interface Roamer {
  creature: Creature;
  seed: number;
  side: number;
  floor: boolean;
}

/** Zal oxirida kezib yuradigan jonzotlar: nishonlardan uzoqda, matnni to‘smaydi */
function buildRoamers(scene: THREE.Scene, low: boolean): (t: number) => void {
  const list = SPECIES.slice(0, low ? 2 : 5).map((species, i): Roamer => {
    const creature = buildCreature(species);
    creature.group.scale.setScalar(1.5);
    scene.add(creature.group);
    return { creature, seed: i * 1.9, side: i % 2 ? 1 : -1, floor: species === 'worm' || species === 'trojan' };
  });
  return (t) => {
    list.forEach((r, i) => {
      const { group } = r.creature;
      const x = r.side * (5.4 + Math.sin(t * 0.35 + r.seed) * 1.3);
      const z = -13 - i * 1.9 + Math.sin(t * 0.22 + r.seed) * 1.5;
      group.position.set(x, r.floor ? -2.6 : -0.6 + Math.sin(t * 0.8 + r.seed) * 0.7 + (i % 3), z);
      group.rotation.y = Math.cos(t * 0.35 + r.seed) * 0.7 * r.side;
      r.creature.update(t + r.seed, 'idle');
    });
  };
}

/** Qalqon nuri qurilmasi: qurol emas — aylanuvchi halqali energiya manbai */
function buildEmitter(): { group: THREE.Group; ring: THREE.Mesh; core: THREE.MeshBasicMaterial } {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x9fb4e6, metalness: 0.15, roughness: 0.4 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 0.42, 24), metal);
  barrel.rotation.x = -Math.PI / 2;
  barrel.position.z = -0.2;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.16, 6), metal);
  base.rotation.x = -Math.PI / 2;
  base.position.z = 0.06;
  const core = new THREE.MeshBasicMaterial({ color: 0x7ff0e4 });
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), core);
  tip.position.z = -0.42;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.022, 10, 40), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  ring.position.z = -0.3;
  group.add(barrel, base, tip, ring);
  group.position.copy(MUZZLE);
  return { group, ring, core };
}

export function createRange(container: HTMLElement, events: RangeEvents, reducedMotion: boolean): Range | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  } catch (err) {
    console.error('[range] WebGL ishga tushmadi', err);
    return null;
  }
  const low = isLowPowerDevice();
  const ratio = Math.min(window.devicePixelRatio || 1, low ? 1.5 : 2);
  const governor = new FrameGovernor(qualityLadder(ratio), low ? 1 : 0);
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.NoToneMapping;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.display = 'block';
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050a1c);
  scene.fog = new THREE.Fog(0x050a1c, 12, 34);
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 60);
  scene.add(new THREE.HemisphereLight(0xbfe3ff, 0x1a2040, 2.4));
  const key = new THREE.DirectionalLight(0xffffff, 2);
  key.position.set(2, 4, 5);
  scene.add(key);
  const animateHall = buildHall(scene, low);
  const animateRoamers = buildRoamers(scene, low);
  const emitter = buildEmitter();
  scene.add(emitter.group);

  const shield = new THREE.Mesh(
    new THREE.SphereGeometry(4.6, 40, 24, 0, Math.PI * 2, 0, Math.PI),
    new THREE.MeshBasicMaterial({ color: COLORS.good, wireframe: true, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false }),
  );
  scene.add(shield);

  const reticle = new THREE.Group();
  const reticleMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthTest: false, fog: false });
  reticle.add(new THREE.Mesh(new THREE.RingGeometry(0.1, 0.115, 40), reticleMat), new THREE.Mesh(new THREE.CircleGeometry(0.014, 16), reticleMat));
  reticle.traverse((o) => (o.renderOrder = 999));
  reticle.visible = false;
  scene.add(reticle);

  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: low ? 0 : 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  // Chegara yuqori: matnli yuzalar porlab ketmasin, faqat chiziqlar va nur porlaydi
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.5, 0.9);
  bloom.enabled = governor.current.bloom;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const entries = new Map<string, Entry>();
  const slots: (string | null)[] = [];
  let effects: Effect[] = [];
  let queue: RangeTarget[] = [];
  let pace = { travel: 8, interval: 2.5 };
  let sinceLaunch = Infinity;
  let paused = false;
  let rival: { creature: Creature; mood: Mood; age: number; dead: boolean } | null = null;
  let shieldFlash = 0;
  let recoil = 0;
  let time = 0;
  const muzzle = MUZZLE.clone();
  const aim = new THREE.Vector3(0, 0, -8);
  const pointer = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();

  const disposeOf = (root: THREE.Object3D) => {
    scene.remove(root);
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      for (const mat of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
        (mat as THREE.MeshBasicMaterial).map?.dispose();
        mat.dispose();
      }
    });
  };

  const addEffect = (obj: THREE.Object3D, life: number, update: Effect['update']) => {
    scene.add(obj);
    effects.push({ obj, age: 0, life, update });
  };

  const add = (t: RangeTarget, slot: number, moving: boolean) => {
    const [w, h, cw, ch] = moving ? [2.8, 1.5, 640, 343] : [5.4, 1.9, 1024, 360];
    const group = new THREE.Group();
    const body = new THREE.MeshStandardMaterial({ color: 0x24345f, metalness: 0.45, roughness: 0.35, transparent: true });
    const edge = new THREE.MeshBasicMaterial({ color: COLORS.idle, transparent: true });
    const face = new THREE.MeshBasicMaterial({ map: faceTexture(t, slot, cw, ch), transparent: true, fog: false });
    const slab = new THREE.Mesh(new RoundedBoxGeometry(w + 0.14, h + 0.14, 0.22, 4, 0.1), body);
    slab.position.z = -0.13;
    const rim = new THREE.Mesh(new RoundedBoxGeometry(w + 0.24, h + 0.24, 0.06, 4, 0.03), edge);
    rim.position.z = -0.17;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), face);
    front.position.z = 0.01;
    group.add(slab, rim, front);
    group.userData.id = t.id;
    entries.set(t.id, { id: t.id, group, body, edge, face, slot, moving, age: 0, locked: false, spin: 0, shake: 0, opacity: 1 });
    scene.add(group);
    slots[slot] = t.id;
  };

  const remove = (e: Entry) => {
    entries.delete(e.id);
    if (slots[e.slot] === e.id) slots[e.slot] = null;
    disposeOf(e.group);
  };

  const reset = () => {
    queue = [];
    [...entries.values()].forEach(remove);
    slots.length = 0;
  };

  /** Ekran nisbatiga mos joylashuv: keng ekranda yonma-yon, tor ekranda ustma-ust */
  const place = (e: Entry) => {
    const portrait = camera.aspect < PORTRAIT_ASPECT;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const sway = reducedMotion ? 0 : 1;
    let x: number, y: number, z: number, scale: number;
    if (e.moving) {
      const k = Math.min(1, e.age / pace.travel);
      z = FAR + (NEAR - FAR) * k;
      const room = half * -NEAR;
      scale = portrait ? Math.min(1, room / 1.65) : Math.min(1, room / 4.7);
      // Uzoqda yo‘laklar kengroq: yaqindagi nishon orqadagisini to‘smasin
      x = portrait ? 0 : (e.slot - 1) * 3.1 * scale * (1 + (1 - k) * 0.7);
      y = (portrait ? 1.6 - e.slot * 1.75 : 0.35) + Math.sin(time * 1.3 + e.slot * 2) * 0.08 * sway;
    } else {
      const n = slots.length;
      const room = half * -BOARD_Z;
      z = BOARD_Z;
      if (portrait) {
        scale = Math.min(0.78, room / 2.95);
        x = 0;
        y = 0.5 + ((n - 1) / 2 - e.slot) * 1.56;
      } else {
        const rows = Math.ceil(n / 2);
        scale = Math.min(1, room / 6.1);
        x = (e.slot % 2 ? 1 : -1) * 2.98 * scale;
        y = 0.5 + ((rows - 1) / 2 - Math.floor(e.slot / 2)) * 2.3 * scale;
      }
      x += Math.sin(time * 0.8 + e.slot * 1.7) * 0.1 * sway;
      y += Math.sin(time * 1.1 + e.slot * 2.3) * 0.08 * sway;
    }
    const intro = Math.min(1, e.age / 0.35);
    e.group.position.set(x + Math.sin(e.shake * 45) * e.shake * 0.35 * sway, y, z);
    e.group.scale.setScalar(scale * (0.6 + 0.4 * intro));
    e.group.rotation.set(0, e.spin + (e.moving || !sway ? 0 : -x * 0.035), 0);
    e.face.opacity = e.body.opacity = e.edge.opacity = e.opacity * intro;
  };

  const shards = (at: THREE.Vector3, color: number) => {
    const geo = new THREE.BoxGeometry(0.16, 0.11, 0.04);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true });
    const group = new THREE.Group();
    group.position.copy(at);
    const parts = Array.from({ length: reducedMotion ? 6 : 26 }, () => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set((Math.random() - 0.5) * 2, (Math.random() - 0.5), 0);
      group.add(m);
      return { m, v: new THREE.Vector3(m.position.x * 2.4, m.position.y * 3 + 1.2, Math.random() * 3), r: Math.random() * 9 };
    });
    addEffect(group, 0.8, (k, dt) => {
      mat.opacity = 1 - k * k;
      for (const p of parts) {
        p.v.y -= dt * 6;
        p.m.position.addScaledVector(p.v, dt);
        p.m.rotation.x += p.r * dt;
        p.m.rotation.y += p.r * dt;
      }
    });
  };

  /** Nishondan sakrab chiqqan jonzot: urilgan bo‘lsa — nur ichida yo‘q bo‘ladi, o‘tib ketgan bo‘lsa — kulib qochadi */
  const release = (species: Species, at: THREE.Vector3, defeated: boolean) => {
    const creature = buildCreature(species);
    const start = at.clone();
    start.z += 0.7;
    let popped = false;
    addEffect(creature.group, defeated ? 1 : 1.5, (k) => {
      const t = time;
      const calm = reducedMotion ? 0 : 1;
      if (defeated) {
        creature.group.position.set(start.x + Math.sin(t * 55) * 0.07 * calm, start.y + k * 0.35, start.z);
        creature.group.rotation.z = Math.sin(t * 40) * 0.15 * calm;
        creature.group.scale.setScalar(k < 0.2 ? 0.3 + k * 6 : k < 0.72 ? 1.5 : Math.max(0.001, 1.5 * (1 - (k - 0.72) / 0.28)));
        if (k > 0.72 && !popped) {
          popped = true;
          shards(creature.group.position, COLORS.good);
        }
      } else {
        // Qalqonga uriladi, kuladi va yuqoriga qochadi — pastdagi izohni to‘smaydi
        const leave = Math.max(0, (k - 0.55) / 0.45);
        creature.group.position.set(start.x * (1 - leave * 0.4), start.y + Math.abs(Math.sin(k * 14)) * 0.16 * calm + leave * leave * 4, start.z);
        creature.group.rotation.y = leave * 5 * calm;
        creature.group.scale.setScalar(Math.min(1, k * 8) * 1.15);
      }
      creature.update(reducedMotion ? 0 : t, defeated ? 'hurt' : 'laugh');
    });
  };

  const dropRival = () => {
    if (rival) disposeOf(rival.creature.group);
    rival = null;
  };

  const animateRival = (dt: number) => {
    if (!rival) return;
    rival.age += dt;
    const { group } = rival.creature;
    const portrait = camera.aspect < PORTRAIT_ASPECT;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * -BOARD_Z;
    const calm = reducedMotion ? 0 : 1;
    const size = (portrait ? 0.62 : Math.min(1.5, Math.max(0.9, (half - 5.2) * 1.4))) * Math.min(1, rival.age * 3 + 0.1);
    // Keng ekranda taxtalarning chap yonida, tor ekranda pastki burchakda
    if (portrait) group.position.set(-half + 0.6, -3.05, BOARD_Z + 0.4);
    else group.position.set(-(half + 5.85) / 2, -0.2, BOARD_Z);
    group.position.y += Math.sin(time * 1.6) * 0.14 * calm;
    if (rival.mood === 'laugh') group.position.y += Math.abs(Math.sin(time * 9)) * 0.18 * calm;
    if (rival.mood === 'hurt') group.position.x += Math.sin(time * 55) * 0.07 * calm;
    const grow = rival.mood === 'laugh' ? 1.18 : 1;
    const dying = rival.dead ? Math.max(0.001, 1 - rival.age / 0.9) : 1;
    group.scale.setScalar(size * grow * dying);
    group.rotation.y = portrait ? 0.3 : 0.45;
    rival.creature.update(reducedMotion ? 0 : time, rival.mood);
    if (rival.dead && rival.age >= 0.9) {
      shards(group.position, COLORS.good);
      dropRival();
    }
  };

  const shoot = (point: THREE.Vector3, entry: Entry | null) => {
    aim.copy(point);
    recoil = 1;
    events.onShot();
    if (entry) entry.locked = true;
    const bolt = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.7, 6, 12), new THREE.MeshBasicMaterial({ color: 0xaefcf3, fog: false }));
    const from = muzzle.clone();
    bolt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), point.clone().sub(from).normalize());
    let landed = false;
    addEffect(bolt, SHOT_SECONDS, (k) => {
      bolt.position.lerpVectors(from, point, k);
      if (k < 1 || landed) return;
      landed = true;
      if (entry && entries.has(entry.id)) events.onHit(entry.id);
    });
  };

  const entryAt = (): { entry: Entry | null; point: THREE.Vector3 } => {
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects([...entries.values()].filter((e) => !e.locked).map((e) => e.group))[0];
    return {
      entry: hit ? (entries.get(hit.object.parent!.userData.id as string) ?? null) : null,
      point: hit?.point.clone() ?? raycaster.ray.at(20, new THREE.Vector3()),
    };
  };

  const track = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    raycaster.ray.at(3.4, reticle.position);
    raycaster.ray.at(12, aim);
    reticle.visible = e.pointerType !== 'touch';
  };
  const onDown = (e: PointerEvent) => {
    if (paused || e.button !== 0) return;
    track(e);
    const { entry, point } = entryAt();
    shoot(point, entry);
  };
  const onLeave = () => (reticle.visible = false);
  canvas.addEventListener('pointermove', track);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerleave', onLeave);

  const resize = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Tor ekranda qurilma kichikroq va pastroq: javobni to‘smaydi
    const portrait = camera.aspect < PORTRAIT_ASPECT;
    muzzle.y = portrait ? -1.62 : MUZZLE.y;
    emitter.group.scale.setScalar(portrait ? 0.55 : 1);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  const step = (dt: number) => {
    time += dt;
    animateHall(time, reducedMotion ? 0 : dt);
    animateRoamers(reducedMotion ? 0 : time);
    animateRival(dt);

    if (queue.length > 0) {
      sinceLaunch += dt;
      const free = Array.from({ length: camera.aspect < PORTRAIT_ASPECT ? LANES_PORTRAIT : LANES }, (_, i) => i).filter((i) => !slots[i]);
      // Zal bo‘sh qolsa kutib o‘tirmaymiz
      if (free.length > 0 && (sinceLaunch >= pace.interval || entries.size === 0)) {
        sinceLaunch = 0;
        add(queue.shift()!, free[Math.floor(Math.random() * free.length)]!, true);
      }
    }

    for (const e of [...entries.values()]) {
      if (!e.locked || !e.moving) e.age += dt;
      e.shake = Math.max(0, e.shake - dt * 2);
      e.spin = Math.max(0, e.spin - dt * 9);
      place(e);
      if (e.moving && !e.locked && e.age >= pace.travel) {
        e.locked = true;
        events.onPass(e.id);
      }
    }

    // Effekt ichida yangi effekt tug‘ilishi mumkin (urilish → uchqunlar): u yangi ro‘yxatga tushadi
    const running = effects;
    effects = [];
    for (const f of running) {
      f.age += dt;
      f.update(Math.min(1, f.age / f.life), dt);
      if (f.age < f.life) effects.push(f);
      else disposeOf(f.obj);
    }

    recoil = Math.max(0, recoil - dt * 7);
    emitter.group.lookAt(muzzle.clone().multiplyScalar(2).sub(aim));
    emitter.group.position.copy(muzzle).z += recoil * 0.12;
    emitter.ring.scale.setScalar(1 + recoil * 0.25);
    shieldFlash = Math.max(0, shieldFlash - dt * 1.6);
    (shield.material as THREE.MeshBasicMaterial).opacity = shieldFlash * 0.35;
  };

  let raf = 0;
  let last = performance.now();
  let sinceRender = Infinity;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const real = (now - last) / 1000;
    last = now;
    if (!paused) {
      step(Math.min(real, 0.05));
      if (governor.sample(real)) {
        bloom.enabled = governor.current.bloom;
        renderer.setPixelRatio(governor.current.pixelRatio);
        composer.setPixelRatio(governor.current.pixelRatio);
      }
    }
    sinceRender += real;
    if (!shouldRenderFrame({ idle: paused, sinceLastRender: sinceRender })) return;
    sinceRender = 0;
    composer.render();
  };
  raf = requestAnimationFrame(frame);

  return {
    showBoard(targets) {
      reset();
      slots.push(...targets.map(() => null));
      targets.forEach((t, i) => add(t, i, false));
    },
    launchWave(targets, nextPace) {
      reset();
      slots.push(...Array.from({ length: LANES }, () => null));
      queue = [...targets];
      pace = nextPace;
      sinceLaunch = Infinity;
    },
    mark(id, tone) {
      const e = entries.get(id);
      if (!e) return;
      e.locked = true;
      if (tone === 'dim') {
        e.opacity = 0.28;
        return;
      }
      e.edge.color.setHex(COLORS[tone]);
      if (tone === 'good' && !reducedMotion) e.spin = Math.PI * 2;
      if (tone === 'bad') e.shake = 1;
    },
    feedback(id, good, hidden) {
      const e = entries.get(id);
      if (!e) return;
      const color = good ? COLORS.good : COLORS.bad;
      shards(e.group.position, color);
      if (hidden) release(hidden, e.group.position, good);
      if (!e.moving) return;
      if (e.age >= pace.travel) {
        (shield.material as THREE.MeshBasicMaterial).color.setHex(color);
        shieldFlash = 1;
      }
      remove(e);
    },
    setRival(species) {
      dropRival();
      const creature = buildCreature(species);
      scene.add(creature.group);
      rival = { creature, mood: 'idle', age: 0, dead: false };
    },
    rivalReact(good) {
      if (!rival) return;
      rival.mood = good ? 'hurt' : 'laugh';
      if (!good) return;
      rival.dead = true;
      rival.age = 0;
    },
    shootSlot(slot) {
      const id = slots[slot];
      const e = id ? entries.get(id) : undefined;
      if (paused || !e || e.locked) return;
      shoot(e.group.position.clone(), e);
    },
    setPaused(value) {
      paused = value;
      sinceRender = Infinity;
    },
    dispose() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener('pointermove', track);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerleave', onLeave);
      disposeOf(scene);
      composer.dispose();
      bloom.dispose();
      target.dispose();
      tex.disposeTextures();
      renderer.dispose();
      canvas.remove();
    },
  };
}
