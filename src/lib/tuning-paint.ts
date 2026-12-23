import * as THREE from 'three';
import type { TunedCar } from '@/types/wash';

type Finish = TunedCar['finish'];

/** metalness, roughness, clear coat */
const FINISHES: Readonly<Record<Finish, readonly [number, number, number]>> = {
  gloss: [0, 0.5, 1],
  metallic: [0.78, 0.36, 1],
  matte: [0.25, 0.62, 0],
};
const DECALS: Readonly<Record<TunedCar['decal'], number>> = {
  none: 0,
  twin: 1,
  side: 2,
};

/** White stripes on dark paint, black ones on bright paint */
export function getDecalHex(paintHex: string): string {
  const value = Number.parseInt(paintHex.slice(1), 16);
  const luminance =
    ((value >> 16) & 255) * 0.299 +
    ((value >> 8) & 255) * 0.587 +
    (value & 255) * 0.114;
  return luminance > 140 ? '#15171b' : '#f4f5f7';
}

interface Coat {
  paint: { value: THREE.Color };
  finish: { value: THREE.Vector3 };
  roof: { value: THREE.Color };
  decal: { value: THREE.Color };
  pattern: { value: number };
}

const createCoat = (): Coat => ({
  paint: { value: new THREE.Color() },
  finish: { value: new THREE.Vector3() },
  roof: { value: new THREE.Color() },
  decal: { value: new THREE.Color() },
  pattern: { value: 0 },
});

function copyCoat(from: Coat, to: Coat) {
  to.paint.value.copy(from.paint.value);
  to.finish.value.copy(from.finish.value);
  to.roof.value.copy(from.roof.value);
  to.decal.value.copy(from.decal.value);
  to.pattern.value = from.pattern.value;
}

const FRAGMENT_HEADER = /* glsl */ `
varying vec3 vCarPosition;
varying vec3 vCarNormal;
uniform float uFront; // the new coat covers everything ahead of this x
uniform float uRoofY;
uniform float uSillY;
uniform vec3 uPaintA, uFinishA, uRoofA, uDecalA;
uniform vec3 uPaintB, uFinishB, uRoofB, uDecalB;
uniform float uPatternA, uPatternB;
// One direction per aluminum flake, so each catches the light on its own
vec3 flakeTilt(vec3 p) {
  vec3 cell = floor(p * 420.0);
  vec3 h = fract(sin(vec3(
    dot(cell, vec3(127.1, 311.7, 74.7)),
    dot(cell, vec3(269.5, 183.3, 246.1)),
    dot(cell, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
  return h * 2.0 - 1.0;
}
vec3 coatColor(vec3 paint, vec3 roof, vec3 decal, float pattern) {
  float up = smoothstep(0.35, 0.6, vCarNormal.y);
  vec3 color = mix(paint, roof, smoothstep(uRoofY - 0.01, uRoofY, vCarPosition.y) * up);
  float soft = fwidth(vCarPosition.z) + 0.001;
  float lane = abs(abs(vCarPosition.z) - 0.2);
  if (pattern > 0.5 && pattern < 1.5)
    color = mix(color, decal, (1.0 - smoothstep(0.1 - soft, 0.1 + soft, lane)) * (1.0 - smoothstep(0.75, 0.95, abs(vCarNormal.z))));
  if (pattern > 1.5) {
    float height = vCarPosition.y - uSillY;
    float softY = fwidth(vCarPosition.y) + 0.001;
    float line = smoothstep(0.0, softY, height) * (1.0 - smoothstep(0.085, 0.085 + softY, height))
      + smoothstep(0.115, 0.115 + softY, height) * (1.0 - smoothstep(0.135, 0.135 + softY, height));
    color = mix(color, decal, line * smoothstep(0.5, 0.7, abs(vCarNormal.z)));
  }
  return color;
}`;

export interface TuningPaint {
  /** Gives a body panel this paint. Call once the car stands in its final place */
  createMaterial: (toCar: THREE.Matrix4) => THREE.MeshPhysicalMaterial;
  setBody: (roofY: number, sillY: number) => void;
  /** Starts a new coat; `setFront` then moves its edge from the nose (+x) to the tail */
  startCoat: (car: TunedCar) => void;
  setFront: (x: number) => void;
}

export function createTuningPaint(): TuningPaint {
  const previous = createCoat();
  const next = createCoat();
  const front = { value: -100 };
  const roofY = { value: 100 };
  const sillY = { value: 0 };

  return {
    createMaterial: (toCar) => {
      const material = new THREE.MeshPhysicalMaterial({
        clearcoat: 1,
        clearcoatRoughness: 0.025,
        side: THREE.DoubleSide,
      });
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, {
          uToCar: { value: toCar },
          uFront: front,
          uRoofY: roofY,
          uSillY: sillY,
          uPaintA: previous.paint,
          uFinishA: previous.finish,
          uRoofA: previous.roof,
          uDecalA: previous.decal,
          uPatternA: previous.pattern,
          uPaintB: next.paint,
          uFinishB: next.finish,
          uRoofB: next.roof,
          uDecalB: next.decal,
          uPatternB: next.pattern,
        });
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            '#include <common>\nuniform mat4 uToCar;\nvarying vec3 vCarPosition;\nvarying vec3 vCarNormal;',
          )
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvCarPosition = (uToCar * vec4(position, 1.0)).xyz;\nvCarNormal = normalize(mat3(uToCar) * normal);',
          );
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\n${FRAGMENT_HEADER}`)
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
            float wave = sin(vCarPosition.y * 21.0 + vCarPosition.z * 8.0) * 0.025;
            float fresh = smoothstep(uFront - 0.05, uFront + 0.05, vCarPosition.x + wave);
            diffuseColor.rgb = mix(
              coatColor(uPaintA, uRoofA, uDecalA, uPatternA),
              coatColor(uPaintB, uRoofB, uDecalB, uPatternB), fresh);
            vec3 coatFinish = mix(uFinishA, uFinishB, fresh);`,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            'float roughnessFactor = coatFinish.y;',
          )
          .replace(
            '#include <metalnessmap_fragment>',
            'float metalnessFactor = coatFinish.x;',
          )
          .replace(
            '#include <normal_fragment_maps>',
            `#include <normal_fragment_maps>
            // Flakes smaller than a pixel would only shimmer: fade them with distance
            float flakeSize = length(fwidth(vCarPosition)) * 420.0;
            normal = normalize(normal + flakeTilt(vCarPosition) * 0.16
              * smoothstep(0.4, 0.75, coatFinish.x) * (1.0 - smoothstep(0.8, 3.0, flakeSize)));`,
          )
          .replace(
            '#include <lights_physical_fragment>',
            '#include <lights_physical_fragment>\nmaterial.clearcoat *= coatFinish.z;',
          );
      };
      return material;
    },
    setBody: (roof, sill) => {
      roofY.value = roof;
      sillY.value = sill;
    },
    startCoat: (car) => {
      copyCoat(next, previous);
      next.paint.value.set(car.paintHex);
      next.finish.value.set(...FINISHES[car.finish]);
      next.roof.value.set(
        car.roof === 'body'
          ? car.paintHex
          : car.roof === 'black'
            ? '#0d0f12'
            : '#f4f5f7',
      );
      next.decal.value.set(getDecalHex(car.paintHex));
      next.pattern.value = DECALS[car.decal];
    },
    setFront: (x) => {
      front.value = x;
    },
  };
}
