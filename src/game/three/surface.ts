import type * as THREE from 'three';

/** Yuza turi: birlashtirilgan jihozlarda uch atributi sifatida saqlanadi */
export const GRAIN = { plain: 0, wood: 1, fabric: 2 } as const;
type Grain = (typeof GRAIN)[keyof typeof GRAIN];

export function grained<T extends THREE.Material>(m: T, kind: Grain): T {
  m.userData.grain = kind;
  return m;
}

export const grainOf = (m: THREE.Material): Grain => (m.userData.grain as Grain | undefined) ?? GRAIN.plain;

const NOISE = /* glsl */ `
varying vec3 vGrain;
varying vec3 vSurfacePos;
varying vec3 vSurfaceNormal;
float gHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), f.x), f.y);
}
`;

/** Naqsh koordinatasi: x — tola bo‘ylab, y — ko‘ndalang (metr) */
const PATTERN = /* glsl */ `
vec2 grainUv(vec3 n) {
  vec3 p = vSurfacePos;
  vec2 q = n.y > 0.6 ? p.xz : n.z > 0.6 ? p.xy : p.zy;
  bool along = n.y > 0.6 ? vGrain.y > 1.5 : n.z > 0.6 ? vGrain.y > 0.5 : vGrain.y > 0.5 && vGrain.y < 1.5;
  return (along ? q.yx : q) + vGrain.z;
}
// x — tus o‘zgarishi, y — balandlik (yorug‘likda seziladigan relyef)
vec2 grainPattern(vec2 sp, float px) {
  float tone = (gNoise(sp * 2.6) - 0.5) * 0.05;
  if (vGrain.x > 1.5) {
    float far = 1.0 - smoothstep(0.0025, 0.009, px);
    float weave = sin(sp.x * 400.0) * sin(sp.y * 400.0) * far;
    return vec2(tone + weave * 0.06 + (gNoise(sp * 9.0) - 0.5) * 0.1 + (gNoise(sp * 70.0) - 0.5) * 0.09 * far, weave * 0.0009 + gNoise(sp * 14.0) * 0.004);
  }
  if (vGrain.x > 0.5) {
    float bend = gNoise(sp * vec2(1.1, 5.0)) * 2.2;
    float ring = sin(sp.y * 62.0 + bend * 6.0) * (1.0 - smoothstep(0.012, 0.035, px));
    float fibre = (gNoise(sp * vec2(3.0, 90.0)) - 0.5) * (1.0 - smoothstep(0.006, 0.02, px) * 0.7);
    float pore = smoothstep(0.62, 0.9, gNoise(sp * vec2(9.0, 210.0))) * (1.0 - smoothstep(0.003, 0.009, px));
    return vec2(tone + ring * 0.07 + fibre * 0.2 - pore * 0.12 + (gNoise(sp * vec2(0.9, 3.5)) - 0.5) * 0.18, fibre * 0.0012 - pore * 0.0012);
  }
  return vec2(tone, 0.0);
}
`;

/**
 * Yog‘och tolasi, mato to‘qimasi va bo‘yoqning yengil notekisligi — teksturasiz, to‘g‘ridan-to‘g‘ri shaderda.
 * Birlashtirilgan jihozlarda UV yo‘q, shuning uchun naqsh xonadagi joylashuvdan hisoblanadi.
 */
export function addGrain(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 grain;\nvarying vec3 vGrain;\nvarying vec3 vSurfacePos;\nvarying vec3 vSurfaceNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = grain;\nvSurfacePos = position;\nvSurfaceNormal = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}${PATTERN}`)
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        vec2 gUv = grainUv(abs(normalize(vSurfaceNormal)));
        // Uzoqdan mayda naqsh miltillamasin: piksel naqshdan katta bo‘lsa, so‘nadi
        float gPx = max(fwidth(gUv.x), fwidth(gUv.y));
        vec2 surfaceGrain = grainPattern(gUv, gPx);
        diffuseColor.rgb *= 1.0 + surfaceGrain.x;`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor - surfaceGrain.x * 0.7, 0.05, 1.0);')
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
        if (vGrain.x > 0.5) {
          vec3 px3 = dFdx(vViewPosition);
          vec3 py3 = dFdy(vViewPosition);
          vec3 r1 = cross(py3, normal);
          vec3 r2 = cross(normal, px3);
          float det = dot(px3, r1);
          vec3 slope = sign(det) * (dFdx(surfaceGrain.y) * r1 + dFdy(surfaceGrain.y) * r2);
          normal = normalize(abs(det) * normal + slope * faceDirection);
        }`,
      );
  };
  m.customProgramCacheKey = () => 'grain';
  return m;
}
