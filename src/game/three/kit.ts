import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Rect, RoomDefinition } from '../../types/models';
import { toX, toZ, wallY } from './space';
import { addGrain, GRAIN, grainOf, grained } from './surface';
import { softShadow } from './textures';

/** Har kadrda chaqiriladigan animatsiya funksiyasi */
export type Animator = (t: number, dt: number, reducedMotion: boolean) => void;

export interface Built {
  object: THREE.Object3D;
  animate?: Animator;
}

// ---------- Materiallar ----------

export const std = (color: number | string, roughness = 0.7, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export const M = {
  wood: () => grained(std(0xa8743f, 0.55), GRAIN.wood),
  woodDark: () => grained(std(0x6f4a2f, 0.6), GRAIN.wood),
  metal: () => std(0x3a3f4b, 0.35, 0.7),
  chrome: () => std(0xcfd6df, 0.2, 0.9),
  plastic: (c: number) => std(c, 0.45),
  fabric: (c: number) => grained(std(c, 0.9), GRAIN.fabric),
  white: () => std(0xf3f5f8, 0.5),
};

export function shadowed<T extends THREE.Object3D>(o: T, cast = true, receive = true): T {
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
  return o;
}

export function box(w: number, h: number, d: number, mat: THREE.Material, r = 0.02): THREE.Mesh {
  const geo = r > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
  return new THREE.Mesh(geo, mat);
}

export function cyl(rt: number, rb: number, h: number, mat: THREE.Material, seg = 24): THREE.Mesh {
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
}

/** Tepadan qaraganda burchaklari yumaloq taxta (peshtaxta, majlis stoli, o‘rindiq) */
export function slab(w: number, h: number, d: number, radius: number, mat: THREE.Material): THREE.Mesh {
  const bevel = Math.min(0.012, h / 3);
  const x = w / 2 - bevel;
  const z = d / 2 - bevel;
  const r = Math.min(radius, x - 0.001, z - 0.001);
  const shape = new THREE.Shape()
    .moveTo(-x + r, -z)
    .lineTo(x - r, -z)
    .absarc(x - r, -z + r, r, -Math.PI / 2, 0)
    .lineTo(x, z - r)
    .absarc(x - r, z - r, r, 0, Math.PI / 2)
    .lineTo(-x + r, z)
    .absarc(-x + r, z - r, r, Math.PI / 2, Math.PI)
    .lineTo(-x, -z + r)
    .absarc(-x + r, -z + r, r, Math.PI, Math.PI * 1.5);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 8 });
  geo.translate(0, 0, bevel - h / 2);
  geo.rotateX(-Math.PI / 2);
  return new THREE.Mesh(toCreasedNormals(geo, 0.6), mat);
}

/** Yoysimon panel (stul suyanchig‘i): chetlari `bend` metrga +z tomonga egiladi */
export function bentPanel(w: number, h: number, t: number, bend: number, mat: THREE.Material): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, t, 10, 6, 1);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const k = pos.getX(i) / (w / 2);
    const v = pos.getY(i) / (h / 2);
    // Yuqori va pastki qirralar chetga qarab yumaloqlanadi
    pos.setY(i, pos.getY(i) * (1 - 0.16 * k ** 4));
    pos.setX(i, pos.getX(i) * (1 - 0.08 * v ** 4));
    pos.setZ(i, pos.getZ(i) + bend * k * k);
  }
  return new THREE.Mesh(toCreasedNormals(geo, 0.6), mat);
}

/** Pastga toraygan shakl: pastki qirra `kx`, `kz` marta kichik */
export function tapered(mesh: THREE.Mesh, kx: number, kz: number): THREE.Mesh {
  const geo = mesh.geometry;
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const down = (max.y - pos.getY(i)) / (max.y - min.y);
    pos.setX(i, pos.getX(i) * (1 - down * (1 - kx)));
    pos.setZ(i, pos.getZ(i) * (1 - down * (1 - kz)));
  }
  return mesh;
}

/** Obyektlar turadigan yuzalar balandligi (m): jihoz shakli o‘zgarsa ham saqlanadi */
export const SURFACE_Y = { desk: 0.79, table: 0.73, meetingTable: 0.77, kitchen: 0.94, coffeeTable: 0.44, counter: 1.08 } as const;

/** Pol jihozi uchun 2D to‘rtburchakdan 3D «iz» */
export function footprint(rect: Rect, room: RoomDefinition) {
  const x0 = toX(rect.x);
  const x1 = toX(rect.x + rect.width);
  const z0 = Math.max(0.05, toZ(rect.y, room));
  const z1 = Math.max(z0 + 0.3, toZ(rect.y + rect.height, room));
  return { x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
}

export function onWall(rect: Rect, room: RoomDefinition, z = 0.03) {
  const yTop = wallY(rect.y, room);
  const yBot = wallY(Math.min(rect.y + rect.height, room.wallHeight), room);
  return { cx: toX(rect.x + rect.width / 2), cy: (yTop + yBot) / 2, w: rect.width / 80, h: Math.max(0.1, yTop - yBot), z };
}

export function mug(color: number): Built {
  const g = new THREE.Group();
  const body = cyl(0.045, 0.04, 0.1, std(color, 0.4));
  body.position.y = 0.05;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.009, 8, 16, Math.PI), std(color, 0.4));
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.05, 0.05, 0);
  const coffee = cyl(0.04, 0.04, 0.005, std(0x4a2c17, 0.3));
  coffee.position.y = 0.098;
  g.add(body, handle, coffee);
  return { object: shadowed(g) };
}

export const cssHex = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

/** Takrorlanuvchi tekstura haqiqiy o‘lchamda: har `tile` metrda bir marta */
export function tiledPlane(w: number, h: number, tile: number, mat: THREE.Material): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(w, h);
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * h) / tile);
  return new THREE.Mesh(geo, mat);
}

/** Jihoz polda «suzib» turmasligi uchun ostidagi yumshoq soya */
export function contactShadow(rect: Rect, room: RoomDefinition): THREE.Mesh {
  const f = footprint(rect, room);
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(f.w + 0.55, f.d + 0.5),
    new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, opacity: 0.55, depthWrite: false }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.set(f.cx, 0.009, f.cz);
  return shade;
}

const isPlain = (m: THREE.Material): m is THREE.MeshStandardMaterial => {
  const s = m as THREE.MeshStandardMaterial;
  return m.type === 'MeshStandardMaterial' && !s.map && !s.emissiveMap && !s.transparent && s.emissive.getHex() === 0;
};

/**
 * Qimirlamaydigan qismlarni birlashtiradi: rang uchlarga yoziladi, yuzlab chizish chaqiruvi o‘rniga bir nechtasi qoladi.
 * Teksturali, shaffof va nurlanuvchi yuzalar hamda chiroqlar o‘z holicha saqlanadi.
 */
export function mergeStatic<T extends THREE.Object3D>(root: T): T {
  root.updateWorldMatrix(true, true);
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map<string, { sample: THREE.Mesh; geometries: THREE.BufferGeometry[]; meshes: THREE.Mesh[] }>();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh || Array.isArray(mesh.material) || mesh.children.length > 0 || !isPlain(mesh.material)) return;
    const m = mesh.material;
    const key = [Math.round(m.roughness * 10), Math.round(m.metalness * 10), m.side, m.flatShading, mesh.castShadow, mesh.receiveShadow].join('|');
    const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', source.getAttribute('position'));
    geometry.setAttribute('normal', source.getAttribute('normal'));
    const count = geometry.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) m.color.toArray(colors, i * 3);
    geometry.setAttribute('grain', new THREE.BufferAttribute(new Float32Array(count).fill(grainOf(m)), 1));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld));
    const bucket = buckets.get(key) ?? { sample: mesh, geometries: [], meshes: [] };
    bucket.geometries.push(geometry);
    bucket.meshes.push(mesh);
    buckets.set(key, bucket);
  });
  for (const { sample, geometries, meshes } of buckets.values()) {
    if (meshes.length < 2 && grainOf(sample.material as THREE.Material) === GRAIN.plain) continue;
    const from = sample.material as THREE.MeshStandardMaterial;
    const merged = new THREE.Mesh(
      mergeGeometries(geometries),
      addGrain(std(0xffffff, from.roughness, from.metalness, { side: from.side, flatShading: from.flatShading, vertexColors: true })),
    );
    merged.castShadow = sample.castShadow;
    merged.receiveShadow = sample.receiveShadow;
    for (const mesh of meshes) mesh.removeFromParent();
    root.add(merged);
  }
  return root;
}
