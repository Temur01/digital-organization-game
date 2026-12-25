import * as THREE from 'three';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import type { RoomDefinition } from '../../types/models';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { onWall } from './kit';

/** Quyosh (kechasi — oy) nuri: orqa derazalardan xona ichkarisiga, chapdan o‘ngga tushadi */
export const SUN_DIR = new THREE.Vector3(0.95, -1, 1.35);
/** Faqat qimirlamaydigan jismlar: burchak soyasi va pol aksi shu qatlamdan bir marta olinadi */
const STATIC_LAYER = 1;
const MAX_WINDOWS = 4;
const MIRROR_W = 768;

const VERTEX = /* glsl */ `
varying vec3 vRoomPos;
varying vec4 vRoomUv;
uniform mat4 roomView;
`;

const VERTEX_MAIN = /* glsl */ `
vec4 roomPos = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  roomPos = instanceMatrix * roomPos;
#endif
roomPos = modelMatrix * roomPos;
vRoomPos = roomPos.xyz;
vRoomUv = roomView * roomPos;
`;

const FRAGMENT = /* glsl */ `
varying vec3 vRoomPos;
varying vec4 vRoomUv;
uniform sampler2D roomAo;
uniform sampler2D roomMirror;
uniform float roomAoOn;
uniform float roomSunOn;
uniform vec3 roomSun;
uniform vec3 roomSunDir;
uniform vec4 roomWindows[${MAX_WINDOWS}];
// Nuqtadan nur bo‘ylab orqaga — devordagi deraza ochiqligigacha; uzoqlashgan sari chegara yumshaydi
float roomDaylight() {
  float t = vRoomPos.z / roomSunDir.z;
  vec2 q = vRoomPos.xy - roomSunDir.xy * t;
  float soft = 0.012 + t * 0.022;
  float lit = 0.0;
  for (int i = 0; i < ${MAX_WINDOWS}; i++) {
    vec4 w = roomWindows[i];
    vec2 half2 = w.zw;
    if (half2.x <= 0.0) break;
    vec2 d = abs(q - w.xy);
    vec2 open = 1.0 - smoothstep(half2 - soft, half2 + soft, d);
    vec2 bar = smoothstep(0.018 - soft * 0.4, 0.018 + soft * 1.6, d);
    lit += open.x * open.y * mix(1.0, bar.x * bar.y, 0.75);
  }
  return lit;
}
`;

const SUNLIGHT = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
  if (roomSunOn > 0.0 && vRoomPos.z > 0.02) {
    float daylight = roomDaylight();
    if (daylight > 0.002) {
      IncidentLight sunLight;
      sunLight.direction = directionalLights[0].direction;
      sunLight.color = roomSun * daylight;
      sunLight.visible = true;
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        DirectionalLightShadow sunShadow = directionalLightShadows[0];
        sunLight.color *= receiveShadow ? getShadow(directionalShadowMap[0], sunShadow.shadowMapSize, 1.0, sunShadow.shadowBias, sunShadow.shadowRadius * 0.6, vDirectionalShadowCoord[0]) : 1.0;
      #endif
      RE_Direct(sunLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    }
  }
#endif
`;

const OCCLUSION = /* glsl */ `
if (roomAoOn > 0.0) {
  float roomShade = mix(1.0, texture2D(roomAo, vRoomUv.xy / vRoomUv.w).r, roomAoOn);
  reflectedLight.indirectDiffuse *= roomShade;
  reflectedLight.indirectSpecular *= roomShade;
  reflectedLight.directDiffuse *= mix(1.0, roomShade, 0.55);
  reflectedLight.directSpecular *= mix(1.0, roomShade, 0.55);
}
`;

const BLUR = /* glsl */ `
varying vec2 vUv;
uniform sampler2D source;
uniform vec2 texel;
void main() {
  float sum = 0.0;
  float total = 0.0;
  for (int x = -2; x <= 2; x++)
    for (int y = -2; y <= 2; y++) {
      float w = (3.0 - abs(float(x))) * (3.0 - abs(float(y)));
      sum += texture2D(source, vUv + vec2(float(x), float(y)) * texel).r * w;
      total += w;
    }
  gl_FragColor = vec4(vec3(sum / total), 1.0);
}
`;

const reflection = (gloss: number) => /* glsl */ `
if (roomAoOn > 0.0) {
  vec2 muv = vRoomUv.xy / vRoomUv.w + (geometryNormal.xy - normalize(vNormal).xy) * 0.06;
  vec3 mirrored = vec3(0.0);
  for (int i = 0; i < 5; i++) mirrored += textureLod(roomMirror, muv + vec2(0.0, (float(i) - 2.0) * 0.011), 2.4).rgb;
  float graze = pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 3.0);
  float smoothness = 1.0 - smoothstep(0.1, 0.9, material.roughness);
  reflectedLight.indirectSpecular += min(mirrored * 0.2, vec3(2.0)) * (${gloss.toFixed(3)} * (0.35 + graze)) * smoothness;
}
`;

/**
 * Xonaning tabiiy yorug‘ligi. Kamera va jihozlar qimirlamagani uchun burchaklardagi soya (GTAO) va poldagi aks
 * har kadrda emas, xona ochilganda bir marta hisoblanadi; keyin har kadrda faqat tayyor rasm o‘qiladi.
 */
export class RoomLight {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  private ao: GTAOPass | null = null;
  private shade: THREE.WebGLRenderTarget | null = null;
  private mirror: THREE.WebGLRenderTarget | null = null;
  private readonly blur = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { source: { value: null }, texel: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: BLUR, depthTest: false, depthWrite: false }));
  private dirty = true;
  private enabled: boolean;
  private readonly uniforms = {
    roomView: { value: new THREE.Matrix4() },
    roomAo: { value: this.white as THREE.Texture },
    roomMirror: { value: this.white as THREE.Texture },
    roomAoOn: { value: 0 },
    roomSunOn: { value: 0 },
    roomSun: { value: new THREE.Color() },
    roomSunDir: { value: SUN_DIR },
    roomWindows: { value: Array.from({ length: MAX_WINDOWS }, () => new THREE.Vector4()) },
  };

  constructor(view: THREE.PerspectiveCamera, position: THREE.Vector3, target: THREE.Vector3, enabled: boolean) {
    this.white.needsUpdate = true;
    this.enabled = enabled;
    this.camera = view.clone();
    this.camera.position.copy(position);
    this.camera.lookAt(target);
    this.camera.layers.set(STATIC_LAYER);
  }

  /** Quyosh dog‘i shakli: xonadagi orqa derazalarning ochiq qismi */
  setRoom(room: RoomDefinition): void {
    const night = room.theme.night ?? false;
    const windows = room.decor.filter((d) => d.kind === 'window').slice(0, MAX_WINDOWS);
    this.uniforms.roomWindows.value.forEach((v, i) => {
      const w = windows[i];
      if (!w) return v.set(0, 0, 0, 0);
      const p = onWall(w.rect, room);
      // Yuqorisini parda-jalyuzi yopib turadi
      const blind = p.h * 0.16;
      return v.set(p.cx, p.cy - blind / 2, p.w / 2, (p.h - blind) / 2);
    });
    this.uniforms.roomSunOn.value = windows.length > 0 ? 1 : 0;
    if (night) this.uniforms.roomSun.value.set(0x9db4ff).multiplyScalar(1.7);
    else this.uniforms.roomSun.value.set(0xffe2b4).multiplyScalar(7);
    this.dirty = true;
  }

  /** Statik jismlarga xona nurini ulaydi; `userData.moves` belgilanganlari soya va aksda qatnashmaydi */
  attach(root: THREE.Object3D): void {
    const visit = (o: THREE.Object3D, still: boolean) => {
      this.adopt(o, still);
      for (const c of o.children) visit(c, still && c.userData.moves !== true);
    };
    visit(root, root.userData.moves !== true);
  }

  private adopt(o: THREE.Object3D, still: boolean): void {
    if ((o as THREE.Light).isLight) o.layers.enable(STATIC_LAYER);
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const m = mesh.material as THREE.MeshStandardMaterial;
    if (still && !m.transparent) mesh.layers.enable(STATIC_LAYER);
    if (m.isMeshStandardMaterial && m.userData.roomLight === undefined) this.patch(m);
  }

  private patch(m: THREE.MeshStandardMaterial): void {
    const gloss = (m.userData.mirror as number | undefined) ?? 0;
    m.userData.roomLight = true;
    const before = m.onBeforeCompile;
    const key = m.customProgramCacheKey();
    m.onBeforeCompile = (shader, renderer) => {
      before.call(m, shader, renderer);
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERTEX}`)
        .replace('#include <project_vertex>', `#include <project_vertex>\n${VERTEX_MAIN}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${FRAGMENT}`)
        .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>\n${SUNLIGHT}`)
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${gloss > 0 ? reflection(gloss) : ''}${OCCLUSION}`);
    };
    m.customProgramCacheKey = () => `${key}|room|${gloss}`;
  }

  /** Sifat pasayganda soya va aks o‘qilmaydi */
  setEnabled(on: boolean): void {
    if (on === this.enabled) return;
    this.enabled = on;
    this.dirty = true;
  }

  invalidate(aspect?: number): void {
    if (aspect !== undefined) this.camera.aspect = aspect;
    this.dirty = true;
  }

  /** Kerak bo‘lsa, xonani qayta suratga oladi. `userData.onFloor` (pol, gilam) aksda ko‘rinmaydi */
  update(renderer: THREE.WebGLRenderer, scene: THREE.Scene, room: THREE.Object3D, size: { w: number; h: number }): void {
    if (!this.dirty) return;
    this.dirty = false;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
    // NDC → [0,1]
    this.uniforms.roomView.value.makeTranslation(0.5, 0.5, 0).scale(new THREE.Vector3(0.5, 0.5, 1)).multiply(this.camera.projectionMatrix).multiply(this.camera.matrixWorldInverse);
    this.uniforms.roomAoOn.value = 0;
    if (!this.enabled) return;

    const shadows = renderer.shadowMap.needsUpdate;
    const target = renderer.getRenderTarget();
    renderer.shadowMap.needsUpdate = false;
    this.bakeOcclusion(renderer, scene, size);
    this.bakeMirror(renderer, scene, room, size);
    renderer.setRenderTarget(target);
    renderer.shadowMap.needsUpdate = shadows;
    this.uniforms.roomAoOn.value = 1;
  }

  private bakeOcclusion(renderer: THREE.WebGLRenderer, scene: THREE.Scene, { w, h }: { w: number; h: number }): void {
    // Bir martalik ish: ikki baravar aniqlikda olinadi, o‘qiganda silliqlashadi
    const k = Math.min(2, 2600 / w);
    if (!this.ao) {
      this.ao = new GTAOPass(scene, this.camera, 4, 4, undefined);
      this.ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1.2, distanceFallOff: 0.6, scale: 1.25, samples: 40 });
      this.ao.updatePdMaterial({ radius: 10, samples: 24, rings: 3, lumaPhi: 10, depthPhi: 3, normalPhi: 4 });
      this.ao.output = GTAOPass.OUTPUT.Off;
    }
    this.ao.setSize(Math.round(w * k), Math.round(h * k));
    this.ao.render(renderer, this.ao.pdRenderTarget, this.ao.pdRenderTarget, 0, false);
    // Natija kichik bir kanalli rasmga silliqlab ko‘chiriladi, katta oraliq buferlar esa bo‘shatiladi
    this.shade ??= new THREE.WebGLRenderTarget(4, 4, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthBuffer: false });
    this.shade.setSize(Math.min(w, 1600), Math.round((Math.min(w, 1600) * h) / w));
    const { source, texel } = (this.blur.material as THREE.ShaderMaterial).uniforms;
    source!.value = this.ao.gtaoMap;
    (texel!.value as THREE.Vector2).set(1 / (w * k), 1 / (h * k));
    renderer.setRenderTarget(this.shade);
    this.blur.render(renderer);
    this.ao.setSize(1, 1);
    this.uniforms.roomAo.value = this.shade.texture;
  }

  private bakeMirror(renderer: THREE.WebGLRenderer, scene: THREE.Scene, room: THREE.Object3D, { w, h }: { w: number; h: number }): void {
    this.mirror ??= new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.mirror.setSize(MIRROR_W, Math.round((MIRROR_W * h) / w));
    const flat: THREE.Object3D[] = [];
    const lights: { shadow: THREE.LightShadow; intensity: number }[] = [];
    room.traverse((o) => {
      if (o.userData.onFloor && o.visible) flat.push(o);
      const light = o as THREE.DirectionalLight;
      if (light.isLight && light.castShadow) lights.push({ shadow: light.shadow, intensity: light.shadow.intensity });
    });
    const sun = this.uniforms.roomSunOn.value;
    this.uniforms.roomSunOn.value = 0;
    flat.forEach((o) => (o.visible = false));
    lights.forEach((l) => (l.shadow.intensity = 0));
    // Xonani polga nisbatan ag‘daramiz: aks ekrandagi o‘z joyiga aniq tushadi
    room.scale.y = -1;
    const background = scene.background;
    scene.background = null;
    renderer.setRenderTarget(this.mirror);
    renderer.clear();
    renderer.render(scene, this.camera);
    scene.background = background;
    room.scale.y = 1;
    room.updateMatrixWorld(true);
    lights.forEach((l) => (l.shadow.intensity = l.intensity));
    flat.forEach((o) => (o.visible = true));
    this.uniforms.roomSunOn.value = sun;
    this.uniforms.roomMirror.value = this.mirror.texture;
  }

  dispose(): void {
    this.ao?.dispose();
    this.shade?.dispose();
    (this.blur.material as THREE.Material).dispose();
    this.blur.dispose();
    this.mirror?.dispose();
    this.white.dispose();
  }
}
