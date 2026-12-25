import * as THREE from 'three';
import type { InteractiveObject, NpcLook } from '../../types/models';
import { strideRate } from './locomotion';
import { Person, STATURE } from './person';
import { isBlinking, poseAt, REST, type Mood } from './puppet';
import { PX_PER_M } from './space';

/** Sokin sayr tezligi, px/s */
const STROLL = 46;
const TURN_SECONDS = 0.36;
/** Kameragacha taxminiy masofa: chetdagi hamkasb ham yon tomoni bilan ko‘rinib qolmaydi */
const CAMERA_Z = 13.9;

const damp = (current: number, target: number, rate: number, dt: number) => current + (target - current) * (1 - Math.exp(-rate * dt));
const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

/**
 * Hamkasb: rasm to‘rga «kiydiriladi» va jonlanadi — nafas, ko‘z yumish, imo-ishora, gapirish, salomlashish.
 * `pace` berilsa, yolg‘iz qolganda joyida u yoq-bu yoqqa yuradi; o‘yinchi yaqinlashsa, to‘xtab unga qaraydi.
 */
export class NpcRig {
  readonly root = new THREE.Group();
  readonly height: number;
  private readonly npc: NpcLook;
  private readonly seed: number;
  /** Rasm yuklanguncha o‘rinni belgilaydi: bosiladigan soha shu o‘lchamdan olinadi */
  private readonly placeholder: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private person: Person | null = null;
  private disposed = false;
  private readonly mood: Mood = { talk: 0, greet: 0, attention: 0 };
  private talking = false;
  private greetLeft = 0;
  private near = false;
  private playerX = 0;
  private flip = 1;
  private facing = 1;
  private yaw = 0;
  private offset = 0;
  private goal = 0;
  private wait: number;
  private stride = 0;
  private still = false;
  private readonly world = new THREE.Vector3();

  constructor(def: InteractiveObject, fallback: THREE.Texture | undefined, tint: number) {
    this.npc = def.npc!;
    this.seed = [...def.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 97, 7);
    this.height = this.npc.base ? STATURE[this.npc.base] : this.npc.voice === 'female' ? 1.65 : 1.74;
    this.wait = 2 + (this.seed % 4);
    this.placeholder = new THREE.Mesh(new THREE.PlaneGeometry(this.height * 0.42, this.height), new THREE.MeshBasicMaterial({ map: fallback ?? null, transparent: true }));
    this.placeholder.position.y = this.height / 2;
    this.root.add(this.placeholder);
    if (this.npc.base) {
      this.placeholder.visible = false;
      void this.load(tint !== 0xffffff);
    }
  }

  private async load(night: boolean): Promise<void> {
    const { base, outfit, pace } = this.npc;
    try {
      const person = await Person.load(base!, outfit, night, Boolean(pace));
      if (this.disposed) {
        person.dispose();
        return;
      }
      this.person = person;
      this.root.add(person.root);
    } catch (err) {
      console.warn('[scene] hamkasb rasmi yuklanmadi', err);
      if (!this.disposed) this.placeholder.visible = true;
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
    const aware = this.near || this.talking;
    const gap = this.playerX - (this.root.getWorldPosition(this.world).x + this.offset);
    if (aware && Math.abs(gap) > 0.12) this.flip = Math.sign(gap);
    if (reducedMotion) {
      this.facing = this.flip;
      this.yaw = 0;
    } else {
      this.facing = clamp(this.facing + clamp(this.flip - this.facing, (dt * 2) / TURN_SECONDS), 1);
      // Suhbatdoshga gavdasi bilan ham buriladi
      this.yaw = damp(this.yaw, aware ? clamp(gap * 0.25, 0.3) : 0, 5, dt);
    }
    this.person?.update(dt, {
      x: this.offset,
      lift: 0,
      yaw: this.yaw + Math.atan2(-this.world.x, CAMERA_Z - this.world.z) * 0.8,
      facing: this.facing,
      lean: 0,
      pose: reducedMotion ? REST : poseAt(t, this.seed, this.mood),
      blinking: !reducedMotion && isBlinking(t, this.seed),
      walking,
      phase: this.stride,
    });
  }

  /** Yo‘l-yo‘lakay yurish. Qaytaradi: hozir yuryaptimi. */
  private stroll(dt: number): boolean {
    const range = (this.npc.pace ?? 0) / PX_PER_M;
    if (!this.person?.canWalk || range === 0 || this.near || this.still || this.talking) return false;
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
    this.flip = Math.sign(left);
    this.offset += this.flip * step;
    this.stride += dt * strideRate(STROLL * 1.5);
    return true;
  }

  dispose(): void {
    this.disposed = true;
    this.person?.dispose();
    this.placeholder.geometry.dispose();
    this.placeholder.material.dispose();
  }
}
