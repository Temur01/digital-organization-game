import * as THREE from 'three';
import type { CharacterId, Outfit } from '../../types/models';
import { dress, dressFrames } from '../wardrobe';
import { IDLE, WALK, type Skeleton, type WalkPose, type XY } from './anatomy';
import { disposeFigure, figureMaterial, figureTextures, floorShadow, layShadow, prepareFigure, type FigureData, type FigureMaterial, type FigureTextures } from './figure';
import { REST, turn, warp, type Pose } from './puppet';
import { applySkin, between, bindSkin, type Skin } from './skin';
import * as tex from './textures';

/** Bo‘yi, m: eshik (2.1 m) va stollarga nisbatan */
export const STATURE: Record<CharacterId, number> = { bek: 1.74, aziz: 1.77, guli: 1.65, malika: 1.67 };
/** Illyustratsiyada bosh kattaroq chizilgan — tabiiyroq nisbatga keltiriladi */
const HEAD_SCALE = 0.92;
/** Kameraning qiyaligi: rasmda balandroq chizilgan oyoq polda shuncha orqada turadi */
const DEPTH_PER_LIFT = 2.25;
/** Turish ↔ yurish almashinuvi, s */
const BLEND_SECONDS = 0.15;

/** Chizma o‘z holatidan ko‘pi bilan shuncha (bo‘yga nisbatan) bukiladi: ko‘prog‘ida shim va poyabzal cho‘zilib ketadi */
const BODY_BEND = 0.055;
const LEG_BEND = 0.02;

const far = (a: readonly XY[], b: readonly XY[]) => Math.max(0.01, ...a.map((p, k) => Math.hypot(p[0] - b[k]![0], p[1] - b[k]![1])));
/** Ikki kadr orasidagi eng katta siljish: oyoqlar va gavdaning qolgan qismi */
const legTravel = (a: Skeleton, b: Skeleton) => far(a.legs.flat(), b.legs.flat());
const bodyTravel = (a: Skeleton, b: Skeleton) => far([a.head, a.hip, ...a.arms[0]], [b.head, b.hip, ...b.arms[0]]);

const ease = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function shrinkHead(points: Float32Array, neck: XY): void {
  for (let i = 0; i < points.length; i += 3) {
    const k = 1 - (1 - HEAD_SCALE) * (1 - ease(neck[1] - 0.03, neck[1] + 0.02, points[i + 1]!));
    points[i] = neck[0] + (points[i]! - neck[0]) * k;
    points[i + 1] = neck[1] + (points[i + 1]! - neck[1]) * k;
    points[i + 2]! *= k;
  }
}

/** Rasmdagi bir holat: qirqilgan to‘r va tekisturalar */
interface Look {
  data: FigureData;
  textures: FigureTextures;
  geometry: THREE.BufferGeometry;
  rest: Float32Array;
}

interface Step extends Look {
  skin: Skin;
  skeleton: WalkPose;
}

function makeLook(data: FigureData, neck: XY): Look {
  const rest = new Float32Array(data.sheet.points);
  shrinkHead(rest, neck);
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(rest.length), 3);
  position.setUsage(THREE.DynamicDrawUsage);
  const normal = new Float32Array(rest.length);
  for (let i = 2; i < normal.length; i += 3) normal[i] = 1;
  geometry.setAttribute('position', position);
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(data.sheet.uv, 2));
  geometry.setIndex(new THREE.BufferAttribute(data.sheet.index, 1));
  return { data, textures: figureTextures(data), geometry, rest };
}

/** Bitta chizma: figura va uning soyasi */
class Layer {
  readonly material: FigureMaterial;
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, FigureMaterial>;
  readonly shadow: ReturnType<typeof floorShadow>;
  private readonly shade: number;

  constructor(look: Look, night: boolean, order: number) {
    this.material = figureMaterial(night);
    this.mesh = new THREE.Mesh(look.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.renderOrder = order;
    this.shadow = floorShadow(look.geometry, night);
    this.shade = this.shadow.material.opacity;
    this.show(look, false);
  }

  show(look: Look, blinking: boolean): void {
    const map = blinking && look.textures.closed ? look.textures.closed : look.textures.albedo;
    this.mesh.geometry = this.shadow.geometry = look.geometry;
    this.material.map = map;
    this.material.surface.value = look.textures.surface;
    this.shadow.material.map = look.textures.shadow;
  }

  fade(alpha: number): void {
    this.mesh.visible = this.shadow.visible = alpha > 0.01;
    this.material.opacity = alpha;
    // Almashinuv paytida ikki figura bir-birini to‘sib qo‘ymasin
    this.material.depthWrite = alpha > 0.99;
    this.shadow.material.opacity = this.shade * alpha;
  }

  dispose(): void {
    this.material.dispose();
    this.shadow.material.dispose();
  }
}

export interface PersonState {
  x: number;
  /** Poldan ko‘tarilish, m */
  lift: number;
  /** Vertikal o‘q atrofida burilish (kamera tomonga burilish bilan birga) */
  yaw: number;
  /** 1 — o‘ngga, −1 — chapga; oraliqda figura burilyapti */
  facing: number;
  lean: number;
  pose: Pose;
  blinking: boolean;
  walking: boolean;
  /** Yurish bosqichi, kadrlarda */
  phase: number;
}

/** Yon tomondan ko‘zguga o‘tishda figura shu burchakkacha buriladi */
const TURN_ANGLE = 0.95;

/**
 * Hajmli odam: turish va yurish holatlari bitta gavda sifatida harakatlanadi.
 * Qahramon ham, hamkasb ham shu klassdan foydalanadi — imkoniyatlari bir xil.
 */
export class Person {
  readonly root = new THREE.Group();
  readonly height: number;
  private readonly body = new THREE.Group();
  private readonly idle: Look;
  private readonly idleLayer: Layer;
  private readonly steps: Step[];
  private readonly walkLayer: Layer | null;
  private readonly aspect: number;
  /** Oyoqlar o‘rtasi rasm markazidan qancha chetda */
  private readonly originX: number;
  /** Turish va yurish rasmlarida bosh bir joyda emas: almashinuvda figura silliq suriladi */
  private readonly drift: number;
  private readonly feet: { x: number; z: number }[];
  private readonly soles: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private blend = 0;
  private resting = false;

  private constructor(
    private readonly base: CharacterId,
    idle: FigureData,
    walk: { data: FigureData; pose: WalkPose }[],
    night: boolean,
    private readonly walkScale: number,
  ) {
    this.height = STATURE[base];
    const stance = IDLE[base];
    this.aspect = idle.w / idle.h;
    this.idle = makeLook(idle, stance.neck);
    this.originX = stance.hip[0] * 0.5 + (stance.legs[0][1][0] + stance.legs[1][1][0]) * 0.25;
    this.feet = this.plantFeet();
    this.idleLayer = new Layer(this.idle, night, 0);
    this.steps = walk.map(({ data, pose }) => {
      const look = makeLook(data, pose.neck);
      return { ...look, skin: bindSkin(look.rest, pose), skeleton: pose };
    });
    this.drift = walk[0] ? (stance.neck[0] - this.originX - walk[0].pose.neck[0]) * this.height : 0;
    this.walkLayer = this.steps[0] ? new Layer(this.steps[0], night, 0) : null;
    this.walkLayer?.fade(0);

    this.soles = new THREE.Mesh(soleGeometry(), new THREE.MeshBasicMaterial({ map: tex.radialGlow('0,0,0'), transparent: true, depthWrite: false, vertexColors: true, opacity: night ? 0.75 : 0.9 }));
    this.soles.frustumCulled = false;
    this.soles.renderOrder = -1;
    this.body.rotation.order = 'YXZ';
    this.body.add(this.idleLayer.mesh);
    this.root.add(this.body, this.idleLayer.shadow, this.soles);
    if (this.walkLayer) {
      this.body.add(this.walkLayer.mesh);
      this.root.add(this.walkLayer.shadow);
    }
  }

  /** Rasmlar tahlili bo‘laklab bajariladi va keshlanadi: keyingi xonada figura darhol tayyor */
  static async load(base: CharacterId, outfit: Outfit | undefined, night: boolean, withWalk: boolean): Promise<Person> {
    const { open, closed } = await dress(base, outfit);
    const idle = await prepareFigure(open, { idle: IDLE[base], closed });
    const walk: { data: FigureData; pose: WalkPose }[] = [];
    let scale = 1;
    if (withWalk) {
      try {
        const frames = await dressFrames(base, outfit);
        if (frames.length === WALK[base].length) {
          for (const pose of WALK[base]) walk.push({ data: await prepareFigure(frames[pose.frame]!.canvas, { walk: pose }), pose });
          const heights = frames.map((f) => f.contentHeight).sort((a, b) => a - b);
          scale = frames[0]!.canvas.height / heights[Math.floor(heights.length / 2)]!;
        }
      } catch (err) {
        console.warn('[scene] yurish kadrlari yuklanmadi', err);
      }
    }
    return new Person(base, idle, walk, night, scale);
  }

  get canWalk(): boolean {
    return this.steps.length > 0;
  }

  /** Teksturalarni oldindan GPU ga yuklaydi — birinchi qadamda «qotish» bo‘lmaydi */
  upload(renderer: THREE.WebGLRenderer): void {
    for (const { textures } of [this.idle, ...this.steps]) for (const t of [textures.albedo, textures.surface, textures.shadow]) renderer.initTexture(t);
  }

  /** Orqada chizilgan oyoq polga tushiriladi va chuqurlikka suriladi: ikkala poyabzal ham polda turadi */
  private plantFeet(): { x: number; z: number }[] {
    const stance = IDLE[this.base];
    const ground = this.idle.data.ground;
    const lift = stance.soles.map((s) => Math.max(0, ground - s));
    const { rest } = this.idle;
    const skin = bindSkin(rest, stance);
    for (let i = 0; i < rest.length; i += 3) {
      const down = ease(0.52, 0.9, rest[i + 1]!);
      for (let j = 0; j < 3; j++) {
        const bone = skin.index[i + j]!;
        const leg = bone >= 2 && bone <= 4 ? 0 : bone >= 5 && bone <= 7 ? 1 : -1;
        if (leg < 0) continue;
        const k = lift[leg]! * down * skin.weight[i + j]!;
        rest[i + 1]! += k;
        rest[i + 2]! -= k * DEPTH_PER_LIFT;
      }
    }
    return stance.legs.map(([, ankle, toe], i) => ({ x: ankle[0] * 0.45 + toe[0] * 0.55, z: 0.012 - lift[i]! * DEPTH_PER_LIFT }));
  }

  update(dt: number, s: PersonState): void {
    const walking = s.walking && this.canWalk;
    this.blend = Math.min(1, Math.max(0, this.blend + (walking ? dt : -dt) / BLEND_SECONDS));
    const turnLeft = 1 - Math.abs(s.facing);
    const flip = s.facing < 0 ? -1 : 1;
    const yaw = s.yaw - flip * turnLeft * TURN_ANGLE;
    this.body.position.set(s.x, s.lift, 0);
    this.body.rotation.set(0, yaw, s.lean);
    this.body.scale.x = flip;

    const moved = ease(0, 1, this.blend);
    this.idleLayer.mesh.position.x = -this.drift * moved;
    this.idleLayer.fade(1 - ease(0.35, 1, this.blend));
    if (this.idleLayer.mesh.visible) {
      this.idleLayer.show(this.idle, s.blinking);
      this.bend(s.pose);
      layShadow(this.idleLayer.shadow, s.x, yaw, flip);
    }
    const feet = this.feet.map((f) => ({ ...f, up: 0 }));
    if (this.walkLayer) {
      this.walkLayer.mesh.position.x = this.drift * (1 - moved);
      this.walkLayer.fade(ease(0, 0.65, this.blend));
      if (this.walkLayer.mesh.visible) {
        const stride = this.stride(s.phase);
        layShadow(this.walkLayer.shadow, s.x, yaw, flip);
        if (this.blend > 0.5) feet.splice(0, 2, ...stride);
      }
    }
    this.placeSoles(feet, s, yaw, flip);
  }

  private bend(pose: Pose): void {
    if (pose === REST && this.resting) return;
    this.resting = pose === REST;
    const { rest, geometry, data } = this.idle;
    const position = geometry.getAttribute('position') as THREE.BufferAttribute;
    const out = position.array as Float32Array;
    const middle = this.aspect / 2;
    for (let i = 0; i < rest.length; i += 3) {
      const v = rest[i + 1]!;
      const [wx, wy] = warp(this.base, this.aspect, (rest[i]! + middle) / this.aspect, v, pose);
      const [x, z] = turn(this.base, this.aspect, wx, v, rest[i + 2]!, pose);
      out[i] = (x - middle - this.originX) * this.height;
      out[i + 1] = (data.ground - wy) * this.height;
      out[i + 2] = z * this.height;
    }
    position.needsUpdate = true;
  }

  /** Ikki chizilgan kadr orasidagi holat: avval birinchisi, yarmidan keyin ikkinchisi shu skeletga bukiladi */
  private stride(phase: number): { x: number; z: number; up: number }[] {
    const count = this.steps.length;
    const at = Math.floor(phase) % count;
    const t = phase - Math.floor(phase);
    const from = this.steps[at]!;
    const to = this.steps[(at + 1) % count]!;
    const part = (reach: number) => (t < 0.5 ? t * reach : 1 - (1 - t) * reach);
    const pose = between(
      from.skeleton,
      to.skeleton,
      part(Math.min(1, (2 * BODY_BEND) / bodyTravel(from.skeleton, to.skeleton))),
      part(Math.min(1, (2 * LEG_BEND) / legTravel(from.skeleton, to.skeleton))),
    );
    const step = t < 0.5 ? from : to;
    const position = step.geometry.getAttribute('position') as THREE.BufferAttribute;
    const out = position.array as Float32Array;
    applySkin(step.rest, step.skin, pose, out);
    const size = this.height * this.walkScale;
    const ground = from.data.ground + (to.data.ground - from.data.ground) * t;
    for (let i = 0; i < out.length; i += 3) {
      out[i]! *= size;
      out[i + 1] = (ground - out[i + 1]!) * size;
      out[i + 2]! *= size;
    }
    position.needsUpdate = true;
    this.walkLayer!.show(step, false);
    return pose.legs.map(([, ankle, toe], i) => ({
      x: ankle[0] * 0.45 + toe[0] * 0.55,
      z: i === step.skeleton.nearLeg ? 0.02 : -0.02,
      up: Math.max(0, ground - Math.max(toe[1] + 0.012, ankle[1] + 0.06)),
    }));
  }

  private placeSoles(feet: { x: number; z: number; up: number }[], s: PersonState, yaw: number, flip: number): void {
    const { geometry } = this.soles;
    const position = geometry.getAttribute('position') as THREE.BufferAttribute;
    const color = geometry.getAttribute('color') as THREE.BufferAttribute;
    const c = Math.cos(yaw);
    const n = Math.sin(yaw);
    const quad = (k: number, x: number, z: number, w: number, d: number, alpha: number) => {
      for (let j = 0; j < 4; j++) {
        position.setXYZ(k * 4 + j, s.x + x + (j & 1 ? w : -w), 0.012 + k * 0.0006, z + (j & 2 ? d : -d));
        color.setW(k * 4 + j, alpha);
      }
    };
    const origin = this.blend > 0.5 ? 0 : this.originX;
    let cx = 0;
    let cz = 0;
    feet.forEach((f, i) => {
      const lx = (f.x - origin) * this.height * flip;
      const lz = f.z * this.height;
      const x = lx * c + lz * n;
      const z = -lx * n + lz * c;
      const near = Math.max(0, 1 - (f.up * this.height + s.lift) / 0.22);
      quad(i + 1, x, z + 0.015, 0.17, 0.085, 0.85 * near * near);
      cx += x / 2;
      cz += z / 2;
    });
    quad(0, cx, cz, 0.42, 0.22, 0.32 * Math.max(0.3, 1 - s.lift * 3));
    position.needsUpdate = true;
    color.needsUpdate = true;
  }

  dispose(): void {
    for (const l of [this.idle, ...this.steps]) {
      disposeFigure(l.textures);
      l.geometry.dispose();
    }
    this.idleLayer.dispose();
    this.walkLayer?.dispose();
    this.soles.geometry.dispose();
    this.soles.material.dispose();
  }
}

/** Umumiy yumshoq dog‘ va har bir poyabzal ostidagi quyuq dog‘ — bitta chizishda */
function soleGeometry(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const uv: number[] = [];
  const index: number[] = [];
  for (let k = 0; k < 3; k++) {
    uv.push(0, 0, 1, 0, 0, 1, 1, 1);
    index.push(k * 4, k * 4 + 2, k * 4 + 1, k * 4 + 1, k * 4 + 2, k * 4 + 3);
  }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(36), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(48).fill(1), 4));
  g.setIndex(index);
  return g;
}

