import * as THREE from 'three';
import * as tex from './textures';

/** Nishonlar zali bezagi: portal, pol, arkalar, server javonlari, qurilma va zarba effektlari. O‘yin mantig‘i yo‘q. */

export interface RangeTheme {
  a: number;
  b: number;
  deep: number;
}
/** Har to‘lqinda zal rangi o‘zgaradi: firuza → binafsha → olov */
export const THEMES: readonly RangeTheme[] = [
  { a: 0x3dd6c6, b: 0x4f8dff, deep: 0x0a2a55 },
  { a: 0xa78bfa, b: 0xf472b6, deep: 0x2a1257 },
  { a: 0xffb547, b: 0xff5d73, deep: 0x4a1424 },
];

interface Palette {
  a: THREE.Color;
  b: THREE.Color;
  deep: THREE.Color;
}

export interface Hall {
  palette: Palette;
  setTheme(index: number): void;
  update(t: number, dt: number, calm: boolean): void;
}

const VERTEX = /* glsl */ `
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

/** Panjarali pol: chiziqlar uzoqda titramaydi, bo‘ylab nur to‘lqini yuguradi, chetlarida lampalar aksi */
const FLOOR = /* glsl */ `
uniform vec3 uA; uniform vec3 uB; uniform vec3 uDeep; uniform float uT; uniform float uGain;
varying vec3 vWorld;
float grid(float v) {
  float w = fwidth(v);
  return (1.0 - min(abs(fract(v - 0.5) - 0.5) / w, 1.0)) * (1.0 - smoothstep(0.25, 0.7, w));
}
void main() {
  float major = max(grid(vWorld.x / 2.4), grid(vWorld.z / 2.4));
  float minor = max(grid(vWorld.x / 0.6), grid(vWorld.z / 0.6));
  float fade = smoothstep(-37.0, -4.0, vWorld.z);
  float wave = pow(max(0.0, 1.0 - abs(fract(vWorld.z * 0.045 - uT * 0.16) - 0.5) * 5.0), 2.0);
  vec3 col = uDeep * 0.32;
  col += mix(uB, uA, wave) * (major * (0.34 + wave * 0.9) + minor * 0.07) * fade;
  float left = exp(-pow(vWorld.x + 7.7, 2.0) * 0.9);
  float right = exp(-pow(vWorld.x - 7.7, 2.0) * 0.9);
  col += (uA * left + uB * right) * 0.3;
  col += mix(uA, uB, 0.5) * smoothstep(-9.0, -32.0, vWorld.z) * exp(-vWorld.x * vWorld.x * 0.045) * 0.65;
  gl_FragColor = vec4(col * uGain, 1.0);
}`;

/** Tahdidlar chiqib keladigan aylanma portal */
const PORTAL = /* glsl */ `
uniform vec3 uA; uniform vec3 uB; uniform vec3 uDeep; uniform float uT;
varying vec2 vUv;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float a = atan(p.y, p.x);
  float arms = pow(sin(a * 4.0 + log(r + 0.08) * 7.0 + uT * 1.1) * 0.5 + 0.5, 2.0);
  float rings = pow(sin(r * 26.0 - uT * 2.4) * 0.5 + 0.5, 8.0);
  float rim = smoothstep(0.045, 0.0, abs(r - 0.88)) + smoothstep(0.16, 0.0, abs(r - 0.88)) * 0.35;
  float inside = smoothstep(0.9, 0.84, r);
  vec3 col = uDeep * 0.8 + uB * arms * (1.0 - r) * 1.15 + uA * rings * 0.28 * r;
  col += mix(uA, vec3(1.0), 0.55) * exp(-r * 5.5) * 0.9;
  col = col * inside + uA * rim * 1.5;
  gl_FragColor = vec4(col, max(inside, clamp(rim, 0.0, 1.0)));
}`;

/** Sakkizburchak kontur */
function octagon(target: THREE.Shape | THREE.Path, w: number, h: number, cut: number) {
  target.moveTo(-w + cut, -h);
  target.lineTo(w - cut, -h);
  target.lineTo(w, -h + cut);
  target.lineTo(w, h - cut);
  target.lineTo(w - cut, h);
  target.lineTo(-w + cut, h);
  target.lineTo(-w, h - cut);
  target.lineTo(-w, -h + cut);
  target.closePath();
}

function gate(outer: number, inner: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  octagon(shape, 8.2 + outer, 4.1 + outer, 1.7);
  const hole = new THREE.Path();
  octagon(hole, 8.2 + inner, 4.1 + inner, 1.7);
  shape.holes.push(hole);
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
}

/** Server javoni old tomoni: bloklar, panjaralar, chiroqlar */
function rackTexture(seed: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 704;
  const g = c.getContext('2d')!;
  let s = seed * 7919 + 17;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  g.fillStyle = '#0a1128';
  g.fillRect(0, 0, 384, 704);
  for (let y = 14; y < 690; ) {
    const h = [44, 44, 68, 92][Math.floor(rnd() * 4)]!;
    const bottom = Math.min(y + h, 692);
    const grad = g.createLinearGradient(0, y, 0, bottom);
    grad.addColorStop(0, '#2b3a68');
    grad.addColorStop(0.12, '#1d294f');
    grad.addColorStop(1, '#141d3d');
    g.fillStyle = grad;
    g.beginPath();
    g.roundRect(16, y, 352, bottom - y - 6, 7);
    g.fill();
    g.fillStyle = '#080d20';
    for (let x = 150; x < 350; x += 13) g.fillRect(x, y + 11, 6, Math.max(6, bottom - y - 28));
    const colors = ['#7ff0e4', '#8ab4ff', '#7ff0e4', '#ffcf70'];
    for (let i = 0; i < 6; i++) {
      if (rnd() < 0.25) continue;
      g.fillStyle = g.shadowColor = colors[Math.floor(rnd() * 4)]!;
      g.shadowBlur = 9;
      g.beginPath();
      g.arc(34 + i * 17, y + 17, 4.2, 0, Math.PI * 2);
      g.fill();
    }
    g.shadowBlur = 0;
    if (h > 60) {
      g.fillStyle = '#0c2f45';
      g.fillRect(28, y + 32, 104, 20);
      g.fillStyle = '#46c8d8';
      for (let i = 0; i < 9; i++) g.fillRect(33 + i * 11, y + 48 - rnd() * 13, 7, 3);
    }
    y = bottom;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function buildHall(scene: THREE.Scene, low: boolean): Hall {
  const make = (t: RangeTheme): Palette => ({ a: new THREE.Color(t.a), b: new THREE.Color(t.b), deep: new THREE.Color(t.deep) });
  const palette = make(THEMES[0]!);
  let goal = make(THEMES[0]!);
  const time = { value: 0 };
  const uniforms = { uA: { value: palette.a }, uB: { value: palette.b }, uDeep: { value: palette.deep }, uT: time };

  for (const [y, gain] of [
    [-3.1, 1],
    [5.25, 0.45],
  ] as const) {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 52),
      new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FLOOR, uniforms: { ...uniforms, uGain: { value: gain } }, side: THREE.DoubleSide }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(0, y, -18);
    scene.add(plane);
  }

  const portal = new THREE.Mesh(new THREE.PlaneGeometry(17, 17), new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: PORTAL, uniforms, transparent: true, depthWrite: false }));
  portal.position.set(0, 1.05, -32);
  scene.add(portal);

  // Chiroqlar materiali palitra rangini bevosita ishlatadi: mavzu almashsa, hammasi birga o‘zgaradi
  const glowA = new THREE.MeshBasicMaterial();
  const glowB = new THREE.MeshBasicMaterial();
  glowA.color = palette.a;
  glowB.color = palette.b;

  const cabinet = new THREE.MeshStandardMaterial({ color: 0x2c3a68, roughness: 0.6, metalness: 0.2 });
  const faces = [0, 1, 2].map((i) => new THREE.MeshBasicMaterial({ map: rackTexture(i + 1) }));
  const rackGeo = new THREE.PlaneGeometry(3.3, 6.05);
  const caseGeo = new THREE.BoxGeometry(0.8, 6.6, 3.7);
  const lampGeo = new THREE.BoxGeometry(0.07, 6.2, 0.07);
  for (let i = 0; i < 8; i++) {
    for (const side of [-1, 1]) {
      const z = -3 - i * 4;
      const box = new THREE.Mesh(caseGeo, cabinet);
      box.position.set(side * 9.05, 0.25, z);
      const front = new THREE.Mesh(rackGeo, faces[(i + (side > 0 ? 1 : 0)) % 3]!);
      front.position.set(side * 8.64, 0.25, z);
      front.rotation.y = (-side * Math.PI) / 2;
      const lamp = new THREE.Mesh(lampGeo, side < 0 ? glowA : glowB);
      lamp.position.set(side * 8.62, 0.25, z - 1.98);
      scene.add(box, front, lamp);
    }
  }

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x3a4879, roughness: 0.45, metalness: 0.3 });
  const frameGeo = gate(0.34, 0, 0.5);
  const lineGeo = gate(0.13, 0.05, 0.03);
  const pulses: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 7; i++) {
    const line = new THREE.MeshBasicMaterial();
    pulses.push(line);
    for (const m of [new THREE.Mesh(frameGeo, frameMat), new THREE.Mesh(lineGeo, line)]) {
      m.position.set(0, 1.05, -6 - i * 4 + (m.geometry === lineGeo ? 0.5 : 0));
      scene.add(m);
    }
  }

  // Portaldan otilib chiqayotgan nur chiziqlari
  const count = low ? 40 : 130;
  const pos = new Float32Array(count * 6);
  const speed = Float32Array.from({ length: count }, () => 3 + Math.random() * 6);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = 3.2 + Math.random() * 3.6;
    const x = Math.cos(angle) * r * 1.1;
    const y = 1.05 + Math.sin(angle) * r * 0.58;
    const z = -Math.random() * 31;
    pos.set([x, y, z, x, y, z - speed[i]! * 0.09], i * 6);
  }
  const streaks = new THREE.BufferGeometry();
  streaks.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const streakMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  streakMat.color = palette.a;
  scene.add(new THREE.LineSegments(streaks, streakMat));

  return {
    palette,
    setTheme(index) {
      goal = make(THEMES[index % THEMES.length]!);
    },
    update(t, dt, calm) {
      const mix = 1 - Math.exp(-dt * 2.2);
      palette.a.lerp(goal.a, mix);
      palette.b.lerp(goal.b, mix);
      palette.deep.lerp(goal.deep, mix);
      time.value = calm ? 0 : t;
      pulses.forEach((m, i) => m.color.copy(i % 2 ? palette.b : palette.a).multiplyScalar(calm ? 0.9 : 0.62 + 0.45 * Math.max(0, Math.sin(t * 2 + i * 0.9))));
      if (calm) return;
      for (let i = 0; i < count; i++) {
        const step = speed[i]! * dt;
        const wrap = pos[i * 6 + 2]! + step > 0 ? -31 : 0;
        pos[i * 6 + 2]! += step + wrap;
        pos[i * 6 + 5]! += step + wrap;
      }
      streaks.attributes.position!.needsUpdate = true;
    },
  };
}

export interface Emitter {
  group: THREE.Group;
  update(t: number, recoil: number): void;
}

/** Qalqon nuri proyektori: qurol emas — silliq asos, uchta gulbarg va orasida suzuvchi energiya yadrosi */
export function buildEmitter(palette: Palette): Emitter {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  rig.rotation.x = -Math.PI / 2;
  group.add(rig);
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xd5e0fb, roughness: 0.32, metalness: 0.05 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b375f, roughness: 0.4, metalness: 0.35 });
  const glow = new THREE.MeshBasicMaterial();
  glow.color = palette.a;
  const profile = [
    [0, -0.24],
    [0.19, -0.22],
    [0.28, -0.12],
    [0.29, -0.04],
    [0.22, 0.05],
    [0.13, 0.09],
    [0, 0.1],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.028, 12, 48), dark);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = -0.08;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 10, 48), glow);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.068;
  rig.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 40), ceramic), collar, band);
  // Orqa tomoni o‘yinchiga ko‘rinadi: to‘q qopqoq, nurli halqa va radial choklar
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.04, 40), dark);
  cap.position.y = -0.235;
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 10, 40), glow);
  eye.rotation.x = Math.PI / 2;
  eye.position.y = -0.258;
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.045, 24), glow);
  dot.rotation.x = Math.PI / 2;
  dot.position.y = -0.258;
  rig.add(cap, eye, dot);
  for (let i = 0; i < 6; i++) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.018), dark);
    const a = (i / 6) * Math.PI * 2;
    seam.position.set(Math.cos(a) * 0.235, -0.178, Math.sin(a) * 0.235);
    seam.rotation.set(0, -a, 0.75);
    rig.add(seam);
  }

  const petals = new THREE.Group();
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.2, 0.02, 0), new THREE.Vector3(0.42, 0.24, 0), new THREE.Vector3(0.24, 0.5, 0));
  for (let i = 0; i < 5; i++) {
    const petal = new THREE.Group();
    petal.rotation.y = (i / 5) * Math.PI * 2;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), glow);
    tip.position.set(0.24, 0.5, 0);
    petal.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.024, 10), ceramic), tip);
    petals.add(petal);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 14), new THREE.MeshBasicMaterial({ color: 0xe9fffb }));
  core.position.y = 0.33;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.radialGlow(), transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.material.color = palette.a;
  halo.position.y = 0.33;
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.009, 8, 40), glow);
  orbit.position.y = 0.33;
  rig.add(petals, core, halo, orbit);

  let spin = 0;
  let last = 0;
  return {
    group,
    update(t, recoil) {
      spin += Math.max(0, t - last) * (0.7 + recoil * 16);
      last = t;
      petals.rotation.y = spin;
      petals.scale.set(1 + recoil * 0.22, 1 - recoil * 0.12, 1 + recoil * 0.22);
      orbit.rotation.set(t * 1.7, t * 2.3, 0);
      core.scale.setScalar(1 + Math.sin(t * 5) * 0.07 + recoil * 0.7);
      halo.scale.setScalar(0.6 + recoil * 0.9);
    },
  };
}

/** Vaqtinchalik effekt: `k` — 0…1 */
export interface Fx {
  obj: THREE.Object3D;
  life: number;
  update(k: number, dt: number): void;
}

const additive = (color: THREE.ColorRepresentation, map?: THREE.Texture) =>
  ({ color, map: map ?? null, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }) as const;

/** Qurilmadan nishongacha cho‘ziladigan nur: `travel` ulushida yetib boradi, keyin so‘nadi */
export function beam(from: THREE.Vector3, to: THREE.Vector3, color: THREE.Color, life: number, travel: number): Fx {
  const obj = new THREE.Group();
  obj.position.copy(from);
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  const length = from.distanceTo(to);
  const layers = [
    [0.022, 0xffffff, 1],
    [0.06, color, 0.55],
    [0.13, color, 0.2],
  ].map(([r, c, opacity]) => {
    const geo = new THREE.CylinderGeometry(r as number, (r as number) * 0.7, 1, 10, 1, true);
    geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshBasicMaterial({ ...additive(c as THREE.ColorRepresentation), opacity: opacity as number });
    obj.add(new THREE.Mesh(geo, mat));
    return { mat, opacity: opacity as number };
  });
  return {
    obj,
    life,
    update(k) {
      const reach = Math.min(1, k / travel);
      const fade = 1 - Math.max(0, (k - travel) / (1 - travel));
      obj.scale.set(0.35 + fade * 0.65, Math.max(0.001, length * reach), 0.35 + fade * 0.65);
      for (const l of layers) l.mat.opacity = l.opacity * fade;
    },
  };
}

/** Zarba to‘lqini va chaqnash */
export function impact(at: THREE.Vector3, color: number, size: number): Fx {
  const obj = new THREE.Group();
  obj.position.copy(at);
  obj.position.z += 0.15;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 56), new THREE.MeshBasicMaterial(additive(color)));
  const thin = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 56), new THREE.MeshBasicMaterial(additive(0xffffff)));
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.radialGlow(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  obj.add(ring, thin, flash);
  return {
    obj,
    life: 0.55,
    update(k) {
      const out = 1 - (1 - k) ** 3;
      ring.scale.setScalar(size * (0.2 + out));
      thin.scale.setScalar(size * (0.2 + out * 1.45));
      ring.material.opacity = (1 - k) * 0.7;
      thin.material.opacity = (1 - k) * 0.5;
      flash.scale.setScalar(size * (1.6 + out));
      flash.material.opacity = Math.max(0, 1 - k * 2.4) * 0.9;
    },
  };
}

/** Uchqunlar: prizma bo‘laklari va kichik nur nuqtalari */
export function shards(at: THREE.Vector3, color: number, count: number): Fx {
  const obj = new THREE.Group();
  obj.position.copy(at);
  const geos = [new THREE.TetrahedronGeometry(0.11), new THREE.OctahedronGeometry(0.06)];
  const mats = [new THREE.MeshBasicMaterial({ color, transparent: true, fog: false }), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, fog: false })];
  const parts = Array.from({ length: count }, (_, i) => {
    const m = new THREE.Mesh(geos[i % 2], mats[i % 4 === 1 ? 1 : 0]);
    m.position.set((Math.random() - 0.5) * 2.2, Math.random() - 0.5, 0);
    obj.add(m);
    return { m, v: new THREE.Vector3(m.position.x * 3, m.position.y * 4 + 1.4, 0.5 + Math.random() * 3.5), r: 4 + Math.random() * 9 };
  });
  return {
    obj,
    life: 0.85,
    update(k, dt) {
      for (const m of mats) m.opacity = 1 - k * k;
      for (const p of parts) {
        p.v.y -= dt * 6.5;
        p.m.position.addScaledVector(p.v, dt);
        p.m.rotation.x += p.r * dt;
        p.m.rotation.y += p.r * dt;
        p.m.scale.setScalar(1 - k * 0.6);
      }
    },
  };
}

/** Nishon ustidan ko‘tariladigan ball yozuvi */
export function scorePopup(at: THREE.Vector3, text: string, color: string): Fx {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.font = '800 84px "Unbounded Variable", "Manrope Variable", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 14;
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(5,10,28,0.9)';
  g.strokeText(text, 128, 66, 236);
  g.fillStyle = color;
  g.fillText(text, 128, 66, 236);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const obj = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false }));
  obj.renderOrder = 20;
  const y = at.y + 0.5;
  obj.position.set(at.x, y, at.z + 0.9);
  return {
    obj,
    life: 1.05,
    update(k) {
      obj.position.y = y + (1 - (1 - k) ** 2) * 0.85;
      const pop = k < 0.15 ? 0.5 + (k / 0.15) * 0.65 : 1.15 - Math.min(0.15, (k - 0.15) * 0.8);
      obj.scale.set(1.5 * pop, 0.75 * pop, 1);
      obj.material.opacity = Math.min(1, (1 - k) * 2.6);
    },
  };
}
