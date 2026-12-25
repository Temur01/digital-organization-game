import * as THREE from 'three';

/**
 * Tekis illyustratsiyani xona yorug‘ligida yashaydigan figuraga aylantiradi:
 * toza chetlar, gavda hajmi (normal xaritasi) va polga tushadigan haqiqiy shakldagi soya.
 */
export interface FigureTextures {
  albedo: THREE.DataTexture;
  normal: THREE.DataTexture;
  shadow: THREE.CanvasTexture;
}

interface FigureData {
  w: number;
  h: number;
  albedo: Uint8Array;
  normal: { w: number; h: number; data: Uint8Array };
  shadow: HTMLCanvasElement;
}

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

/** Siluetdan «shishirilgan» hajm: qo‘l-oyoq va gavda yumaloq ko‘rinadi */
function normals(d: Float32Array, w: number, h: number) {
  const nw = Math.ceil(w / 2);
  const nh = Math.ceil(h / 2);
  const radius = h * 0.05;
  let height: Float32Array = new Float32Array(nw * nh);
  for (let y = 0; y < nh; y++)
    for (let x = 0; x < nw; x++) {
      const k = Math.min(1, d[Math.min(h - 1, y * 2) * w + Math.min(w - 1, x * 2)]! / radius);
      height[y * nw + x] = Math.sqrt(1 - (1 - k) * (1 - k)) * radius * 0.5;
    }
  const r = Math.max(1, Math.round(radius * 0.12));
  height = boxBlur(boxBlur(height, nw, nh, r), nw, nh, r);
  const data = new Uint8Array(nw * nh * 4);
  for (let y = 0; y < nh; y++)
    for (let x = 0; x < nw; x++) {
      const l = height[y * nw + Math.max(0, x - 1)]!;
      const rr = height[y * nw + Math.min(nw - 1, x + 1)]!;
      const t = height[Math.max(0, y - 1) * nw + x]!;
      const b = height[Math.min(nh - 1, y + 1) * nw + x]!;
      const nx = (l - rr) * 0.5;
      const ny = (b - t) * 0.5;
      const len = Math.hypot(nx, ny, 1);
      const i = (y * nw + x) * 4;
      data[i] = (nx / len) * 127 + 128;
      data[i + 1] = (ny / len) * 127 + 128;
      data[i + 2] = (1 / len) * 127 + 128;
      data[i + 3] = 255;
    }
  return { w: nw, h: nh, data };
}

const cache = new WeakMap<HTMLCanvasElement, FigureData>();

function analyse(canvas: HTMLCanvasElement): FigureData {
  const hit = cache.get(canvas);
  if (hit) return hit;
  const { width: w, height: h } = canvas;
  const src = canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const d = distanceToEdge(src, w, h, 4, 3);
  // Kichraytirilgan qora siluet — yumshoq chetli soya
  const shadow = document.createElement('canvas');
  const scale = 96 / h;
  shadow.width = Math.max(8, Math.round(w * scale));
  shadow.height = 96;
  const g = shadow.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(canvas, 0, 0, shadow.width, 96);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#000';
  g.fillRect(0, 0, shadow.width, 96);
  const data = { w, h, albedo: cleanEdges(src, d, w, h), normal: normals(d, w, h), shadow };
  cache.set(canvas, data);
  return data;
}

function dataTexture(data: Uint8Array, w: number, h: number, srgb: boolean): THREE.DataTexture {
  // DataTexture ag‘darilmaydi — qatorlarni o‘zimiz teskari yozamiz
  const flipped = new Uint8Array(data.length);
  for (let y = 0; y < h; y++) flipped.set(data.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
  const t = new THREE.DataTexture(flipped, w, h, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

export function figureTextures(canvas: HTMLCanvasElement): FigureTextures {
  const f = analyse(canvas);
  return {
    albedo: dataTexture(f.albedo, f.w, f.h, true),
    normal: dataTexture(f.normal.data, f.normal.w, f.normal.h, false),
    shadow: new THREE.CanvasTexture(f.shadow),
  };
}

export function disposeFigure(t: FigureTextures): void {
  t.albedo.dispose();
  t.normal.dispose();
  t.shadow.dispose();
}

/** Xona chiroqlaridan nur oladi; bir qismi o‘zidan (emissive) — qorong‘i xonada ham yuz ko‘rinadi */
export function figureMaterial(night: boolean): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    roughness: 0.82,
    metalness: 0,
    emissive: 0xffffff,
    emissiveIntensity: night ? 0.2 : 0.3,
    normalScale: new THREE.Vector2(1.5, 1.5),
    envMapIntensity: 0.9,
    alphaTest: 0.5,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
  });
}

export function applyFigure(m: THREE.MeshStandardMaterial, t: FigureTextures): void {
  if (m.map === t.albedo) return;
  const first = m.map === null;
  m.map = t.albedo;
  m.emissiveMap = t.albedo;
  m.normalMap = t.normal;
  if (first) m.needsUpdate = true;
}

/** Asosiy nur yo‘nalishi (createScene3D: buildLights) — jihozlar soyasi bilan bir tomonga tushadi */
const SHADOW_X = 0.5;
const SHADOW_Z = 0.56;

/** Figura siluetini polga «yotqizadi». Guruh figuraning oyoq nuqtasida turadi, geometriya — figuraniki. */
export function floorShadow(geometry: THREE.BufferGeometry, night: boolean, baseY = 0): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const m = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color: 0x0a0c18, transparent: true, opacity: night ? 0.26 : 0.34, depthWrite: false, side: THREE.DoubleSide }),
  );
  m.matrixAutoUpdate = false;
  m.matrix.set(1, SHADOW_X, 0, baseY * SHADOW_X, 0, 0, 0, 0.014, 0, SHADOW_Z, 0, baseY * SHADOW_Z, 0, 0, 0, 1);
  m.userData.shiftX = baseY * SHADOW_X;
  m.renderOrder = 1;
  return m;
}
