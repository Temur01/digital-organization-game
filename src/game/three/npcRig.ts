import * as THREE from 'three';
import type { InteractiveObject, NpcLook } from '../../types/models';
import { dress, dressFrames } from '../wardrobe';
import { applyFigure, disposeFigure, figureMaterial, figureTextures, floorShadow, type FigureTextures } from './figure';
import { strideRate } from './locomotion';
import { isBlinking, poseAt, REST, warp, type Mood } from './puppet';
import { PX_PER_M } from './space';
import * as tex from './textures';

const COLUMNS = 18;
const ROWS = 44;
/** Sokin sayr tezligi, px/s */
const STROLL = 46;

const damp = (current: number, target: number, rate: number, dt: number) => current + (target - current) * (1 - Math.exp(-rate * dt));

/**
 * Hamkasb: rasm to‘rga «kiydiriladi» va jonlanadi — nafas, ko‘z yumish, imo-ishora, gapirish, salomlashish.
 * `pace` berilsa, yolg‘iz qolganda joyida u yoq-bu yoqqa yuradi; o‘yinchi yaqinlashsa, to‘xtab unga qaraydi.
 */
export class NpcRig {
  readonly root = new THREE.Group();
  readonly height: number;
  private readonly npc: NpcLook;
  private readonly seed: number;
  private readonly body = new THREE.Group();
  private readonly material: THREE.MeshStandardMaterial;
  private readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly night: boolean;
  /** Polga tushgan soya */
  private cast: { idle: ReturnType<typeof floorShadow>; walk: ReturnType<typeof floorShadow> | null } | null = null;
  private readonly shadow: THREE.Mesh;
  private open: FigureTextures | null = null;
  private closed: FigureTextures | null = null;
  private walk: { mesh: THREE.Mesh; material: THREE.MeshStandardMaterial; textures: FigureTextures[] } | null = null;
  private aspect = 0.42;
  private disposed = false;
  private readonly mood: Mood = { talk: 0, greet: 0, attention: 0 };
  private talking = false;
  private greetLeft = 0;
  private near = false;
  private playerX = 0;
  private facing = 1;
  private turn = 1;
  private offset = 0;
  private goal = 0;
  private wait: number;
  private stride = 0;
  private still = false;

  constructor(def: InteractiveObject, fallback: THREE.Texture | undefined, tint: number) {
    this.npc = def.npc!;
    this.seed = [...def.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 97, 7);
    this.height = this.npc.voice === 'female' ? 1.62 : 1.72;
    this.wait = 2 + (this.seed % 4);
    this.night = tint !== 0xffffff;
    this.material = figureMaterial(this.night);
    if (!this.npc.base && fallback) this.material.map = this.material.emissiveMap = fallback;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(this.height * this.aspect, this.height), this.material);
    this.mesh.position.y = this.height / 2;
    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 28),
      new THREE.MeshBasicMaterial({ map: tex.radialGlow('0,0,0'), transparent: true, opacity: 0.48, depthWrite: false }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.011;
    this.shadow.scale.set(1, 0.58, 1);
    this.body.add(this.mesh);
    this.root.add(this.shadow, this.body);
    if (this.npc.base) {
      this.material.visible = false;
      void this.load();
    }
  }

  private async load(): Promise<void> {
    const { base, outfit, pace } = this.npc;
    try {
      const { open, closed } = await dress(base!, outfit);
      if (this.disposed) return;
      this.open = figureTextures(open);
      this.closed = figureTextures(closed);
      this.aspect = open.width / open.height;
      this.mesh.geometry.dispose();
      this.mesh.geometry = new THREE.PlaneGeometry(this.height * this.aspect, this.height, COLUMNS, ROWS);
      applyFigure(this.material, this.open);
      const cast = { idle: floorShadow(this.mesh.geometry, this.night, this.height / 2), walk: null as ReturnType<typeof floorShadow> | null };
      cast.idle.material.map = this.open.shadow;
      this.root.add(cast.idle);
      this.cast = cast;
      if (pace) {
        const frames = await dressFrames(base!, outfit);
        if (this.disposed || frames.length === 0) return;
        const heights = frames.map((f) => f.contentHeight).sort((a, b) => a - b);
        const k = this.height / heights[Math.floor(heights.length / 2)]!;
        const cell = frames[0]!.canvas;
        const textures = frames.map((f) => figureTextures(f.canvas));
        const material = figureMaterial(this.night);
        applyFigure(material, textures[0]!);
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(cell.width * k, cell.height * k), material);
        mesh.position.y = (cell.height * k) / 2;
        mesh.visible = false;
        this.body.add(mesh);
        this.walk = { mesh, material, textures };
        cast.walk = floorShadow(mesh.geometry, this.night, (cell.height * k) / 2);
        cast.walk.material.map = textures[0]!.shadow;
        cast.walk.visible = false;
        this.root.add(cast.walk);
      }
    } catch (err) {
      console.warn('[scene] hamkasb rasmi yuklanmadi', err);
    } finally {
      if (!this.disposed) {
        this.material.visible = true;
        this.material.needsUpdate = true;
      }
    }
  }

  /** Har kadrda sahnadan: o‘yinchi qayerda, yonidami, sahna to‘xtatilganmi */
  sense(playerX: number, distance: number, paused: boolean): void {
    this.playerX = playerX;
    this.near = distance < 150;
    this.still = paused;
  }

  greet(seconds = 1.3): void {
    this.greetLeft = seconds;
  }

  setTalking(value: boolean): void {
    this.talking = value;
  }

  get isTalking(): boolean {
    return this.talking;
  }

  /** Sayr paytidagi siljish, m */
  get offsetX(): number {
    return this.offset;
  }

  animate(t: number, dt: number, reducedMotion: boolean): void {
    this.greetLeft = Math.max(0, this.greetLeft - dt);
    this.mood.talk = damp(this.mood.talk, this.talking ? 1 : 0, 7, dt);
    this.mood.greet = damp(this.mood.greet, this.greetLeft > 0 ? 1 : 0, 9, dt);
    this.mood.attention = damp(this.mood.attention, this.near || this.still ? 1 : 0, 4, dt);

    const walking = !reducedMotion && this.stroll(dt);
    if (this.near || this.talking) this.facing = this.playerX >= this.root.position.x + this.offset ? 1 : -1;
    this.turn = reducedMotion ? this.facing : damp(this.turn, this.facing, 13, dt);
    const flip = Math.abs(this.turn) < 0.14 ? 0.14 * this.facing : this.turn;
    this.body.position.x = this.offset;
    this.shadow.position.x = this.offset;
    this.body.scale.x = flip;

    this.mesh.visible = !walking;
    if (this.walk) this.walk.mesh.visible = walking;
    if (this.cast) {
      for (const m of [this.cast.idle, this.cast.walk]) {
        if (!m) continue;
        m.matrix.elements[0] = flip;
        m.matrix.elements[12] = this.offset + (m.userData.shiftX as number);
      }
      this.cast.idle.visible = !walking;
      if (this.cast.walk) this.cast.walk.visible = walking;
    }
    if (walking || !this.open) return;
    const blinking = !reducedMotion && isBlinking(t, this.seed);
    applyFigure(this.material, blinking && this.closed ? this.closed : this.open);
    this.bend(reducedMotion ? REST : poseAt(t, this.seed, this.mood));
  }

  /** Yo‘l-yo‘lakay yurish. Qaytaradi: hozir yuryaptimi. */
  private stroll(dt: number): boolean {
    const range = (this.npc.pace ?? 0) / PX_PER_M;
    if (!this.walk || range === 0 || this.near || this.still || this.talking) return false;
    if (this.wait > 0) {
      this.wait -= dt;
      if (this.wait <= 0) this.goal = this.offset > 0 ? -range : range;
      return false;
    }
    const step = (STROLL / PX_PER_M) * dt;
    const left = this.goal - this.offset;
    if (Math.abs(left) <= step) {
      this.offset = this.goal;
      this.wait = 3.5 + ((this.seed * 7 + Math.round(this.offset * 10)) % 5);
      return false;
    }
    this.facing = Math.sign(left);
    this.offset += this.facing * step;
    this.stride += dt * strideRate(STROLL * 1.5);
    const frame = this.walk.textures[Math.floor(this.stride) % this.walk.textures.length]!;
    applyFigure(this.walk.material, frame);
    if (this.cast?.walk) this.cast.walk.material.map = frame.shadow;
    return true;
  }

  private bend(pose: typeof REST): void {
    const base = this.npc.base!;
    const position = this.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    let i = 0;
    for (let row = 0; row <= ROWS; row++)
      for (let col = 0; col <= COLUMNS; col++, i++) {
        const [x, y] = warp(base, this.aspect, col / COLUMNS, row / ROWS, pose);
        position.setXY(i, (x - this.aspect / 2) * this.height, (0.5 - y) * this.height);
      }
    position.needsUpdate = true;
  }

  dispose(): void {
    this.disposed = true;
    for (const t of [this.open, this.closed, ...(this.walk?.textures ?? [])]) if (t) disposeFigure(t);
  }
}
