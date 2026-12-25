import * as THREE from 'three';
import type { Character, Direction } from '../../types/models';
import { strideRate, WALK_SPEED } from './locomotion';
import { Person } from './person';
import { isBlinking, poseAt, REST, type Mood } from './puppet';
import * as tex from './textures';

/** Sekin qadamlarda ham oyoqlar harakatlanib tursin (px/s) */
const MIN_STRIDE_SPEED = 70;
const MOVING_SPEED = 6;
const LEAN_RAD = 0.045;
/** Yurish yo‘nalishi bo‘yicha kameraga tomon yoki undan burilish chegarasi */
const HEADING_LIMIT = 0.5;
const TURN_SECONDS = 0.26;
const INTERACT_SECONDS = 0.7;

export interface RigMotion {
  /** Haqiqiy tezlik, px/s */
  speed: number;
  /** Gorizontal tezlik, px/s (chapga — manfiy) */
  lateral: number;
}

const damp = (current: number, target: number, rate: number, dt: number) => current + (target - current) * (1 - Math.exp(-rate * dt));
const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

/** Qahramon: gavdasi hamkasblarniki bilan bir xil (person.ts), boshqaruvi — o‘yinchining harakati. */
export class CharacterRig {
  readonly root = new THREE.Group();
  private readonly emote: THREE.Sprite;
  private readonly height: number;
  private readonly seed = 3 + Math.random() * 20;
  private readonly mood: Mood = { talk: 0, greet: 0, attention: 0 };
  private readonly last = new THREE.Vector3(NaN, 0, 0);
  private walkPhase = 0;
  private frameIndex = -1;
  private walkBlend = 0;
  private time = Math.random() * 10;
  private interactLeft = 0;
  private emoteLeft = 0;
  private emoteAge = 0;
  private flip = 1;
  private facing = 1;
  /** Kameraga tomon burilish, rad (0 — yon tomonga) */
  private heading = 0;
  private headingGoal = 0;
  private lean = 0;

  private constructor(private readonly person: Person) {
    this.height = person.height;
    this.emote = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xe6e6e6, transparent: true, depthTest: false }));
    this.emote.position.y = this.height + 0.42;
    this.emote.visible = false;
    this.emote.renderOrder = 10;
    this.root.add(person.root, this.emote);
  }

  static async create(character: Character, tint: number): Promise<CharacterRig> {
    return new CharacterRig(await Person.load(character.id, undefined, tint !== 0xffffff, true));
  }

  uploadTextures(renderer: THREE.WebGLRenderer): void {
    this.person.upload(renderer);
  }

  setDirection(dir: Direction): void {
    if (dir === 'left') this.flip = -1;
    if (dir === 'right') this.flip = 1;
  }

  /** Nishonga yuzlanadi: `dx` — o‘ngga, `dz` — kameraga tomon, m */
  faceTowards(dx: number, dz: number): void {
    if (Math.abs(dx) > 0.12) this.flip = Math.sign(dx);
    this.headingGoal = clamp(Math.atan2(dz, Math.abs(dx) + 0.6), HEADING_LIMIT * 0.7);
  }

  playInteract(): void {
    this.interactLeft = INTERACT_SECONDS;
  }

  showEmote(symbol: string, seconds = 1.8): void {
    this.emote.material.map = tex.emojiBubble(symbol);
    this.emote.material.needsUpdate = true;
    this.emoteLeft = seconds;
    this.emoteAge = 0;
    this.emote.visible = true;
  }

  /** Yurish varag‘i bormi (bo‘lmasa qadam tovushi vaqt bo‘yicha) */
  get hasWalkCycle(): boolean {
    return this.person.canWalk;
  }

  /**
   * Har kadr. Qaytaradi: shu kadrda oyoq polga tegdimi (qadam tovushi animatsiya bilan sinxron chalinishi uchun).
   * `contactFrames` — yurish siklidagi oyoq tegish kadrlari.
   */
  animate(dt: number, motion: RigMotion, reducedMotion: boolean, camera: THREE.Camera, contactFrames: readonly number[] = []): boolean {
    let stepped = false;
    this.time += dt;
    const { position } = this.root;
    const moving = motion.speed > MOVING_SPEED;
    if (moving && !Number.isNaN(this.last.x)) {
      const dx = position.x - this.last.x;
      const dz = position.z - this.last.z;
      if (Math.hypot(dx, dz) > 1e-4) this.headingGoal = clamp(Math.atan2(dz, Math.abs(dx) + 1e-4), HEADING_LIMIT);
    }
    this.last.copy(position);

    // To‘xtaganda biroz kutib turish holatiga o‘tadi (qadamlar orasida «lip» qilmasin)
    this.walkBlend = moving ? 0.08 : Math.max(0, this.walkBlend - dt);
    const walking = this.hasWalkCycle && this.walkBlend > 0;
    if (walking) {
      if (this.frameIndex < 0) this.walkPhase = 0.35;
      this.walkPhase += dt * strideRate(Math.max(motion.speed, MIN_STRIDE_SPEED));
      const index = Math.floor(this.walkPhase) % 8;
      if (index !== this.frameIndex) {
        this.frameIndex = index;
        stepped = moving && contactFrames.includes(index);
      }
    } else this.frameIndex = -1;

    this.interactLeft = Math.max(0, this.interactLeft - dt);
    const gesture = this.interactLeft > 0 ? Math.sin((this.interactLeft / INTERACT_SECONDS) * Math.PI) : 0;
    this.mood.talk = damp(this.mood.talk, gesture > 0 ? 0.7 : 0, 9, dt);

    if (reducedMotion) {
      this.facing = this.flip;
      this.heading = 0;
      this.lean = 0;
    } else {
      const step = (dt * 2) / TURN_SECONDS;
      this.facing = clamp(this.facing + clamp(this.flip - this.facing, step), 1);
      this.heading = damp(this.heading, this.headingGoal, 9, dt);
      this.lean = damp(this.lean, (-motion.lateral / WALK_SPEED) * LEAN_RAD, 9, dt);
    }
    const toCamera = Math.atan2(camera.position.x - position.x, camera.position.z - position.z);
    this.person.update(dt, {
      x: 0,
      lift: 0,
      yaw: toCamera - this.heading * this.flip,
      facing: this.facing,
      lean: this.lean,
      pose: reducedMotion ? REST : poseAt(this.time, this.seed, this.mood),
      blinking: !reducedMotion && isBlinking(this.time, this.seed),
      walking,
      phase: this.walkPhase,
    });

    if (this.emoteLeft > 0) {
      this.emoteLeft -= dt;
      this.emoteAge += dt;
      const t = Math.min(1, this.emoteAge / 0.3);
      const pop = reducedMotion ? 1 : 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
      this.emote.scale.set(0.62 * pop, 0.66 * pop, 1);
      this.emote.position.y = this.height + 0.42 + (reducedMotion ? 0 : Math.sin(this.emoteAge * 4) * 0.03);
      this.emote.material.opacity = Math.min(1, this.emoteLeft / 0.3);
      if (this.emoteLeft <= 0) this.emote.visible = false;
    }
    return stepped;
  }

  dispose(): void {
    this.person.dispose();
    this.emote.material.dispose();
  }
}

