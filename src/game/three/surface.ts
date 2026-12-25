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
varying float vGrain;
varying vec3 vSurfacePos;
varying vec3 vSurfaceNormal;
float gHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), f.x), f.y);
}
`;

/**
 * Yog‘och tolasi, mato to‘qimasi va bo‘yoqning yengil notekisligi — teksturasiz, to‘g‘ridan-to‘g‘ri shaderda.
 * Birlashtirilgan jihozlarda UV yo‘q, shuning uchun naqsh xonadagi joylashuvdan hisoblanadi.
 */
export function addGrain(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float grain;\nvarying float vGrain;\nvarying vec3 vSurfacePos;\nvarying vec3 vSurfaceNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = grain;\nvSurfacePos = position;\nvSurfaceNormal = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}`)
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        vec3 sn = abs(normalize(vSurfaceNormal));
        vec2 sp = sn.y > 0.6 ? vSurfacePos.xz : sn.z > 0.6 ? vSurfacePos.xy : vSurfacePos.zy;
        float shadeK = 1.0 + (gNoise(sp * 2.6) - 0.5) * 0.06;
        // Uzoqdan mayda naqsh miltillamasin: piksel naqshdan katta bo‘lsa, so‘nadi
        float px = max(fwidth(sp.x), fwidth(sp.y));
        if (vGrain > 1.5) {
          float weave = sin(sp.x * 210.0) * sin(sp.y * 210.0) * (1.0 - smoothstep(0.006, 0.016, px));
          shadeK += weave * 0.07 + (gNoise(sp * 9.0) - 0.5) * 0.12;
        } else if (vGrain > 0.5) {
          float bend = gNoise(sp * vec2(1.1, 5.0)) * 2.2;
          float ring = sin(sp.y * 62.0 + bend * 6.0) * (1.0 - smoothstep(0.012, 0.035, px));
          float fibre = gNoise(sp * vec2(3.0, 90.0)) - 0.5;
          shadeK += ring * 0.075 + fibre * 0.2 + (gNoise(sp * vec2(0.9, 3.5)) - 0.5) * 0.16;
        }
        diffuseColor.rgb *= shadeK;`,
      );
  };
  m.customProgramCacheKey = () => 'grain';
  return m;
}
