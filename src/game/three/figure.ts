import * as THREE from 'three';
import type { RoomDefinition } from '../../types/models';
import { toHsl } from '../wardrobe';
import type { Stance, WalkPose } from './anatomy';
import { onWall } from './kit';
import { SUN_DIR } from './roomLight';
import { buildRelief, footPlane, IDLE_LEGS, IDLE_TOE, idleParts, trimmedGrid, walkParts, type Relief, type Sheet } from './relief';
import { pause } from './spriteSheet';

/**
 * Tekis illyustratsiyani xona yorug‘ligida yashaydigan hajmli figuraga aylantiradi:
 * toza chetlar, bo‘rtma to‘r, yuza xaritasi (normal, soya chuqurchalari, g‘adir-budurlik) va polga tushadigan soya.
 */
export interface FigureData {
  w: number;
  h: number;
  albedo: Uint8Array;
  /** Ko‘zi yumilgan nusxa (faqat turgan holatda) */
  closed: Uint8Array | null;
  /** R, G — normal, B — chuqurlik soyasi, A — g‘adir-budurlik */
  surface: { w: number; h: number; data: Uint8Array };
  shadow: { w: number; h: number; data: Uint8Array };
  sheet: Sheet;
  /** Poyabzal tagi: rasm balandligiga nisbatan (0–1) */
  ground: number;
}

export interface FigureTextures {
  albedo: THREE.DataTexture;
  closed: THREE.DataTexture | null;
  surface: THREE.DataTexture;
  shadow: THREE.DataTexture;
}

/** To‘r katagi: figura balandligining 1/50 qismi (~3.5 sm) */
const CELL = 1 / 50;

/** Shaffof chetgacha masofa (px), taxminiy evklid */
export function distanceToEdge(alpha: Uint8Array | Uint8ClampedArray, w: number, h: number, stride = 1, offset = 0): Float32Array {
  const d = new Float32Array(w * h);
  const D = Math.SQRT2;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]!);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (alpha[i * stride + offset]! < 128) continue;
      d[i] = Math.min(at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + D, at(x + 1, y - 1) + D);
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (d[i] === 0) continue;
      d[i] = Math.min(d[i]!, at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + D, at(x - 1, y + 1) + D);
    }
  return d;
}

/** Chetdagi oqish hoshiyani ichki rang bilan almashtiradi va rangni shaffof tomonga yoyadi (mip’larda hoshiya chiqmaydi) */
function cleanEdges(src: Uint8ClampedArray, d: Float32Array, w: number, h: number): Uint8Array {
  const out = new Uint8Array(src);
  let known = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (d[i]! >= 2.5) known[i] = 1;
  for (let pass = 0; pass < 4; pass++) {
    const next = new Uint8Array(known);
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (known[i]) continue;
        let r = 0;
        let g = 0;
        let b = 0;
        let n = 0;
        for (const j of [i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1]) {
          if (!known[j]) continue;
          r += out[j * 4]!;
          g += out[j * 4 + 1]!;
          b += out[j * 4 + 2]!;
          n++;
        }
        if (n === 0) continue;
        out[i * 4] = r / n;
        out[i * 4 + 1] = g / n;
        out[i * 4 + 2] = b / n;
        next[i] = 1;
      }
    known = next;
  }
  // Qolgan shaffof joylar ham eng yaqin figura rangini oladi: uzoqdan ko‘rilganda (mip) begona rang qo‘shilmaydi
  const copy = (from: number, to: number) => {
    out[to * 4] = out[from * 4]!;
    out[to * 4 + 1] = out[from * 4 + 1]!;
    out[to * 4 + 2] = out[from * 4 + 2]!;
  };
  for (let y = 0; y < h; y++) {
    let last = -1;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (known[i]) last = i;
      else if (last >= 0) copy(last, i);
    }
    last = -1;
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (known[i]) {
        last = i;
        continue;
      }
      // O‘ngdagi rang yaqinroq bo‘lsa — o‘sha
      if (last >= 0) {
        let left = i;
        while (left > y * w && !known[left] && i - left <= last - i) left--;
        if (!known[left]) copy(last, i);
      }
    }
  }
  return out;
}

function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const n = r * 2 + 1;
  for (let y = 0; y < h; y++) {
    let sum = 0;
    for (let x = -r; x < w + r; x++) {
      if (x + r < w) sum += src[y * w + x + r] ?? 0;
      if (x - r - 1 >= 0) sum -= src[y * w + x - r - 1]!;
      if (x >= 0 && x < w) tmp[y * w + x] = sum / n;
    }
  }
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let y = -r; y < h + r; y++) {
      if (y + r < h && y + r >= 0) sum += tmp[(y + r) * w + x]!;
      if (y - r - 1 >= 0) sum -= tmp[(y - r - 1) * w + x]!;
      if (y >= 0 && y < h) out[y * w + x] = sum / n;
    }
  }
  return out;
}

/** Teri va soch, poyabzal, mato turlicha yaltiraydi */
function roughnessAt(v: number, h: number, s: number, l: number): number {
  if (v > 0.92) return l < 0.35 ? 0.42 : 0.55;
  if (h > 12 && h < 42 && s > 0.5 && l > 0.42 && l < 0.88) return 0.62;
  if (v < 0.2 && l < 0.3) return 0.62;
  return 0.86;
}

/** Hajm va rasmdagi burmalardan yuza xaritasi */
function surfaceMap(relief: Relief, albedo: Uint8Array, w: number, h: number): FigureData['surface'] {
  const { w: sw, h: sh } = relief;
  const n = sw * sh;
  const smooth = boxBlur(boxBlur(relief.z, sw, sh, Math.max(1, Math.round(sh * 0.006))), sw, sh, Math.max(1, Math.round(sh * 0.004)));
  const wide = boxBlur(boxBlur(relief.z, sw, sh, Math.round(sh * 0.022)), sw, sh, Math.round(sh * 0.022));
  const light = new Float32Array(n);
  const gloss = new Float32Array(n);
  const fold = new Float32Array(n);
  for (let y = 0; y < sh; y++)
    for (let x = 0; x < sw; x++) {
      const j = (Math.min(h - 1, y * 2) * w + Math.min(w - 1, x * 2)) * 4;
      const i = y * sw + x;
      const [hue, s, l] = toHsl(albedo[j]!, albedo[j + 1]!, albedo[j + 2]!);
      const r = roughnessAt(y / sh, hue, s, l);
      light[i] = l;
      gloss[i] = r;
      // Yuzdagi chiziqlar o‘yiqqa aylanmasin: burma faqat matoda
      fold[i] = r > 0.8 ? 1 : 0.15;
    }
  const base = boxBlur(light, sw, sh, Math.max(2, Math.round(sh * 0.008)));
  const crease = boxBlur(light.map((l, i) => Math.max(-0.16, Math.min(0.1, l - base[i]!)) * fold[i]!), sw, sh, 1);
  const rough = boxBlur(gloss, sw, sh, 2);
  const data = new Uint8Array(n * 4);
  for (let y = 0; y < sh; y++)
    for (let x = 0; x < sw; x++) {
      const i = y * sw + x;
      const left = y * sw + Math.max(0, x - 1);
      const right = y * sw + Math.min(sw - 1, x + 1);
      const up = Math.max(0, y - 1) * sw + x;
      const down = Math.min(sh - 1, y + 1) * sw + x;
      // Balandlik birligi — figura bo‘yi, piksel esa 1/sh
      let nx = (smooth[left]! - smooth[right]!) * 0.5 * sh;
      let ny = (smooth[down]! - smooth[up]!) * 0.5 * sh;
      const slope = Math.hypot(nx, ny);
      const limit = slope > 0 ? (1.9 * Math.tanh(slope / 1.9)) / slope : 1;
      nx = nx * limit + (crease[left]! - crease[right]!) * 1.6;
      ny = ny * limit + (crease[down]! - crease[up]!) * 1.6;
      const len = Math.hypot(nx, ny, 1);
      const occlusion = Math.max(0, Math.min(1, (wide[i]! - smooth[i]!) / 0.028));
      // Teksturada qatorlar pastdan yuqoriga
      const o = ((sh - 1 - y) * sw + x) * 4;
      data[o] = (nx / len) * 127 + 128;
      data[o + 1] = (ny / len) * 127 + 128;
      data[o + 2] = 255 * (1 - occlusion * 0.55);
      data[o + 3] = 255 * rough[i]!;
    }
  return { w: sw, h: sh, data };
}

const SHADOW_H = 128;

/** Siluet soyasi: oyoq yonida aniq, uzoqlashgan sari yoyiladi */
function shadowMap(distance: Float32Array, w: number, h: number): FigureData['shadow'] {
  const sw = Math.max(16, Math.round((w / h) * SHADOW_H));
  const mask = new Float32Array(sw * SHADOW_H);
  const count = new Float32Array(sw * SHADOW_H);
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      const i = Math.min(SHADOW_H - 1, Math.floor((y / h) * SHADOW_H)) * sw + Math.min(sw - 1, Math.floor((x / w) * sw));
      count[i]!++;
      if (distance[y * w + x]! > 0) mask[i]!++;
    }
  for (let i = 0; i < mask.length; i++) if (count[i]) mask[i]! /= count[i]!;
  const sharp = boxBlur(mask, sw, SHADOW_H, 1);
  const soft = boxBlur(boxBlur(mask, sw, SHADOW_H, 4), sw, SHADOW_H, 4);
  const data = new Uint8Array(sw * SHADOW_H * 4);
  for (let y = 0; y < SHADOW_H; y++) {
    const far = Math.min(1, ((SHADOW_H - y) / SHADOW_H) * 1.15);
    for (let x = 0; x < sw; x++) {
      const i = y * sw + x;
      const value = sharp[i]! * (1 - far) + soft[i]! * far;
      // Yarim soya siluet ichida tugaydi: qirqilgan to‘r chetida kesilib qolmaydi
      data[((SHADOW_H - 1 - y) * sw + x) * 4 + 3] = 255 * Math.min(1, Math.max(0, (value - 0.4) / 0.55)) * (1 - far * 0.6);
    }
  }
  return { w: sw, h: SHADOW_H, data };
}

function flip(data: Uint8Array, w: number, h: number): Uint8Array {
  // DataTexture ag‘darilmaydi — qatorlarni o‘zimiz teskari yozamiz
  const out = new Uint8Array(data.length);
  for (let y = 0; y < h; y++) out.set(data.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
  return out;
}

const pixels = (canvas: HTMLCanvasElement) => canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, canvas.width, canvas.height).data;

const cache = new WeakMap<HTMLCanvasElement, Promise<FigureData>>();

/** Bir rasm bir marta tahlil qilinadi. Bosqichlar orasida brauzerga navbat beriladi. */
export function prepareFigure(canvas: HTMLCanvasElement, pose: { idle: Stance; closed?: HTMLCanvasElement } | { walk: WalkPose }): Promise<FigureData> {
  let made = cache.get(canvas);
  if (!made) {
    made = analyse(canvas, pose);
    cache.set(canvas, made);
    made.catch(() => cache.delete(canvas));
  }
  return made;
}

async function analyse(canvas: HTMLCanvasElement, pose: Parameters<typeof prepareFigure>[1]): Promise<FigureData> {
  const { width: w, height: h } = canvas;
  const src = pixels(canvas);
  const d = distanceToEdge(src, w, h, 4, 3);
  const albedo = cleanEdges(src, d, w, h);
  await pause();
  const standing = 'idle' in pose;
  const relief = buildRelief(standing ? idleParts(pose.idle) : walkParts(pose.walk), d, w, h);
  const feet = standing ? footPlane(pose.idle, IDLE_LEGS, IDLE_TOE) : footPlane(pose.walk, [0, 0], 0);
  const sheet = trimmedGrid(relief, d, w, h, CELL, feet);
  await pause();
  const surface = surfaceMap(relief, albedo, w, h);
  const shadow = shadowMap(d, w, h);
  let ground = h - 1;
  scan: for (; ground > 0; ground--) for (let x = 0; x < w; x++) if (d[ground * w + x]! > 0) break scan;
  let closed: Uint8Array | null = null;
  if ('idle' in pose && pose.closed) {
    await pause();
    const shut = pixels(pose.closed);
    closed = new Uint8Array(albedo);
    // Farq faqat ko‘zlarda: figura ichidagi piksellar olinadi, chetlar tayyor
    for (let i = 0; i < w * Math.floor(h * 0.2); i++) if (d[i]! >= 2.5) for (let c = 0; c < 3; c++) closed[i * 4 + c] = shut[i * 4 + c]!;
    closed = flip(closed, w, h);
  }
  await pause();
  return { w, h, albedo: flip(albedo, w, h), closed, surface, shadow, sheet, ground: (ground + 1) / h };
}

function dataTexture(data: Uint8Array, w: number, h: number, srgb: boolean): THREE.DataTexture {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

export function figureTextures(f: FigureData): FigureTextures {
  return {
    albedo: dataTexture(f.albedo, f.w, f.h, true),
    closed: f.closed && dataTexture(f.closed, f.w, f.h, true),
    surface: dataTexture(f.surface.data, f.surface.w, f.surface.h, false),
    shadow: dataTexture(f.shadow.data, f.shadow.w, f.shadow.h, false),
  };
}

export function disposeFigure(t: FigureTextures): void {
  t.albedo.dispose();
  t.closed?.dispose();
  t.surface.dispose();
  t.shadow.dispose();
}

const MAX_WINDOWS = 4;
/** Derazadan tushgan nur ustuni: odam uning ichiga kirsa, yelka va sochi yorishadi (pol dog‘i — roomLight.ts) */
const sunbeam = {
  sunWindows: { value: Array.from({ length: MAX_WINDOWS }, () => new THREE.Vector4()) },
  sunColor: { value: new THREE.Color(0) },
  sunDir: { value: SUN_DIR },
};

export function lightFigures(room: RoomDefinition): void {
  const windows = room.decor.filter((d) => d.kind === 'window').slice(0, MAX_WINDOWS);
  sunbeam.sunWindows.value.forEach((v, i) => {
    const p = windows[i] && onWall(windows[i].rect, room);
    if (p) v.set(p.cx, p.cy - p.h * 0.08, p.w / 2, p.h * 0.42);
    else v.set(0, 0, 0, 0);
  });
  if (room.theme.night) sunbeam.sunColor.value.set(0x9db4ff).multiplyScalar(0.45);
  else sunbeam.sunColor.value.set(0xffe2b4).multiplyScalar(0.9);
}

const SUNBEAM = /* glsl */ `
uniform vec4 sunWindows[${MAX_WINDOWS}];
uniform vec3 sunColor;
uniform vec3 sunDir;
varying vec3 vPlace;
float sunbeam() {
  float t = vPlace.z / sunDir.z;
  vec2 q = vPlace.xy - sunDir.xy * t;
  float soft = 0.03 + t * 0.03;
  float lit = 0.0;
  for (int i = 0; i < ${MAX_WINDOWS}; i++) {
    vec4 w = sunWindows[i];
    if (w.z <= 0.0) break;
    vec2 open = 1.0 - smoothstep(w.zw - soft, w.zw + soft, abs(q - w.xy));
    lit += open.x * open.y;
  }
  return lit;
}
`;

export interface FigureMaterial extends THREE.MeshStandardMaterial {
  surface: { value: THREE.Texture | null };
}

/**
 * Xona chiroqlaridan nur oladi; bir qismi o‘zidan (emissive) — qorong‘i xonada ham yuz ko‘rinadi.
 * Normal rasmdan emas, hajmdan keladi (obyekt fazosida), kontur esa piksel aniqligida silliqlanadi.
 */
export function figureMaterial(night: boolean): FigureMaterial {
  const m = new THREE.MeshStandardMaterial({
    metalness: 0,
    emissive: 0xffffff,
    emissiveIntensity: night ? 0.17 : 0.24,
    envMapIntensity: 1,
    transparent: true,
  }) as FigureMaterial;
  m.surface = { value: null };
  const rim = { value: new THREE.Color(night ? 0x8fa6ff : 0xffe9c8).multiplyScalar(night ? 0.22 : 0.3) };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.surfaceMap = m.surface;
    shader.uniforms.rimColor = rim;
    Object.assign(shader.uniforms, sunbeam);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vStature;\nvarying vec3 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStature = position.y;\nvPlace = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>${SUNBEAM}\nuniform sampler2D surfaceMap;\nuniform mat3 normalMatrix;\nuniform vec3 rimColor;\nvarying float vStature;`)
      .replace(
        '#include <alphatest_fragment>',
        `float coverage = sampledDiffuseColor.a;
        coverage = clamp((coverage - 0.5) / max(fwidth(coverage), 0.02) + 0.5, 0.0, 1.0);
        if (coverage < 0.02) discard;
        diffuseColor.a = coverage * opacity;`,
      )
      .replace('#include <roughnessmap_fragment>', 'vec4 surfaceTexel = texture2D(surfaceMap, vMapUv);\nfloat roughnessFactor = surfaceTexel.a;')
      .replace(
        '#include <normal_fragment_maps>',
        `vec2 slope = surfaceTexel.rg * 2.0 - 1.0;
        normal = normalize(normalMatrix * vec3(slope, sqrt(max(0.0, 1.0 - dot(slope, slope)))));`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `float cavity = surfaceTexel.b * mix(0.7, 1.0, smoothstep(0.0, 0.5, vStature));
        totalEmissiveRadiance *= diffuseColor.rgb * cavity;
        vec3 toKey = normalize((viewMatrix * vec4(-sunDir, 0.0)).xyz);
        float edge = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0) * saturate(dot(normal, toKey) + 0.25);
        totalEmissiveRadiance += rimColor * edge * (0.25 + diffuseColor.rgb);
        // Nur orqadan keladi: ko‘proq chet va yelkalar, ozgina butun gavda yorishadi
        totalEmissiveRadiance += sunColor * diffuseColor.rgb * sunbeam() * (max(0.0, dot(normal, toKey)) * 0.9 + 0.06);`,
      )
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= cavity;\nreflectedLight.directDiffuse *= mix(1.0, cavity, 0.6);\nreflectedLight.indirectSpecular *= cavity;');
  };
  m.customProgramCacheKey = () => 'figure';
  return m;
}

/** Quyosh nuri: jihozlar soyasi bilan bir tomonga tushadi */
const SHADOW_X = -SUN_DIR.x / SUN_DIR.y;
const SHADOW_Z = -SUN_DIR.z / SUN_DIR.y;

/** Figura siluetini polga «yotqizadi»: to‘r figuraniki, shuning uchun soya u bilan birga harakatlanadi */
export function floorShadow(geometry: THREE.BufferGeometry, night: boolean): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const m = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color: 0x0a0c18, transparent: true, opacity: night ? 0.34 : 0.42, depthWrite: false, side: THREE.DoubleSide }),
  );
  m.matrixAutoUpdate = false;
  m.frustumCulled = false;
  m.renderOrder = -1;
  return m;
}

/** `yaw` — figuraning burilishi, `flip` — ko‘zgulangani (−1) yoki yo‘q (1) */
export function layShadow(m: THREE.Mesh, x: number, yaw: number, flipX: number): void {
  // Yon turganda ham gavda qalinligi bor: soya chiziqqa aylanmaydi. Chuqurlik hisobga olinmaydi — soya o‘z ustiga taxlanmasin
  const c = Math.max(0.55, Math.cos(yaw)) * flipX;
  const s = Math.sin(yaw) * 0.5 * flipX;
  m.matrix.set(c, SHADOW_X, 0, x, 0, 0, 0, 0.014, -s, SHADOW_Z, 0, -0.03, 0, 0, 0, 1);
}
