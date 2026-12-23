import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { TunedCar } from '@/types/wash';

export type WheelDesign = Exclude<TunedCar['wheelDesign'], 'stock'>;

// Every shape is built for a tire of radius 1 with the axle along z, outside facing +z
/** Outer edge of the metal, where the tire begins */
export const RIM_EDGE = 0.765;
/** Depth of the plane that touches the outer edge of the rim */
export const RIM_FACE_Z = 0.3;
const BARREL = 0.725;
const HALF_WIDTH = 0.33;

type Point = readonly [x: number, y: number];

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Daylight does not reach the back of a wheel: darkens every point by its depth */
function shadeByDepth(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const light = 0.16 + 0.84 * smooth(-0.22, 0.2, position.getZ(i));
    colors.fill(light, i * 3, i * 3 + 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

interface SpokeShape {
  /** 0 at the hub, 1 at the rim */
  angle: (t: number) => number;
  width: (t: number) => number;
  depth?: number;
  /** How far the hub lies behind the rim */
  dish?: number;
  from?: number;
}

/** Cross-section of a cast spoke: crowned face, rounded shoulders, slightly wider foot */
const SECTION: readonly Point[] = [
  [-1.16, -1],
  [-1.08, -0.5],
  [-1, -0.16],
  [-0.9, -0.03],
  [-0.62, 0.05],
  [0, 0.1],
  [0.62, 0.05],
  [0.9, -0.03],
  [1, -0.16],
  [1.08, -0.5],
  [1.16, -1],
];
const STEPS = 18;

function castSpoke({ angle, width, depth = 0.11, dish = 0.1, from = 0.08 }: SpokeShape) {
  const positions: number[] = [];
  const centers = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    const radius = from + (BARREL + 0.012 - from) * t;
    return { t, x: Math.sin(angle(t)) * radius, y: Math.cos(angle(t)) * radius };
  });
  centers.forEach((center, i) => {
    const before = centers[Math.max(0, i - 1)]!;
    const after = centers[Math.min(STEPS, i + 1)]!;
    const length = Math.hypot(after.x - before.x, after.y - before.y);
    const across: Point = [(after.y - before.y) / length, -(after.x - before.x) / length];
    // Concave face that rises again to meet the rim
    const face = RIM_FACE_Z - 0.035 - dish * (1 - center.t) ** 1.7;
    // Fillet where the spoke flows into the rim
    const flare = 1 + 0.55 * smooth(0.86, 1, center.t);
    SECTION.forEach(([u, v]) => {
      const offset = (u * width(center.t) * flare) / 2;
      const x = center.x + across[0] * offset;
      const y = center.y + across[1] * offset;
      // Corners of wide spokes end at the rim instead of reaching into the tire
      const fit = Math.min(1, (BARREL + 0.014) / Math.hypot(x, y));
      positions.push(
        x * fit,
        y * fit,
        face + v * (v > 0 ? 0.12 : depth),
      );
    });
  });
  const indices: number[] = [];
  const row = SECTION.length;
  for (let i = 0; i < STEPS; i += 1) {
    for (let j = 0; j < row - 1; j += 1) {
      const a = i * row + j;
      indices.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const around = (count: number, spokes: readonly SpokeShape[]) =>
  Array.from({ length: count }, (_, i) =>
    spokes.map((spoke) => castSpoke(spoke).rotateZ((i / count) * Math.PI * 2)),
  ).flat();

const taper = (hub: number, rim: number) => (t: number) => hub + (rim - hub) * t;

const SPOKES: Readonly<Record<WheelDesign, () => THREE.BufferGeometry[]>> = {
  // Twin spokes that open toward the rim
  five: () =>
    around(
      5,
      [-1, 1].map((side) => ({
        angle: (t: number) => side * (0.3 - 0.1 * t + 0.06 * t * t),
        width: taper(0.085, 0.075),
        dish: 0.13,
      })),
    ),
  multi: () =>
    around(10, [
      { angle: () => 0, width: taper(0.05, 0.04), dish: 0.11 },
      { angle: () => Math.PI / 10, width: taper(0.03, 0.036), dish: 0.13, depth: 0.09 },
    ]),
  mesh: () =>
    around(
      10,
      [-1, 1].map((side) => ({
        // Crosses its neighbor halfway to the rim
        angle: (t: number) => side * (0.36 - 0.68 * t),
        width: taper(0.036, 0.032),
        dish: 0.07,
        depth: 0.08,
        from: 0.13,
      })),
    ),
  turbine: () =>
    around(12, [
      {
        angle: (t) => 0.55 * t ** 1.3,
        width: (t) => 0.05 + 0.075 * Math.sin(t * Math.PI * 0.85),
        dish: 0.1,
        depth: 0.13,
      },
    ]),
  // Almost closed cover with narrow slots
  disc: () =>
    around(5, [
      {
        angle: () => 0,
        width: (t) => 0.16 + 0.66 * t ** 1.05,
        dish: 0.045,
        depth: 0.05,
      },
      { angle: () => Math.PI / 5, width: taper(0.05, 0.05), dish: 0.09, depth: 0.05 },
    ]),
};

function lathe(points: readonly Point[], segments = 72): THREE.BufferGeometry {
  // LatheGeometry turns around y; the axle here is z
  return new THREE.LatheGeometry(
    points.map(([radius, z]) => new THREE.Vector2(radius, z)),
    segments,
  ).rotateX(Math.PI / 2);
}

export interface WheelShapes {
  rim: THREE.BufferGeometry;
}

export function createWheelShapes(design: WheelDesign): WheelShapes {
  const barrel = lathe([
    [BARREL - 0.03, -HALF_WIDTH + 0.02],
    [BARREL - 0.065, -0.12],
    [BARREL - 0.06, 0.05],
    [BARREL - 0.02, 0.17],
    [BARREL - 0.008, RIM_FACE_Z - 0.03],
    [BARREL + 0.002, RIM_FACE_Z - 0.006],
    [BARREL + 0.016, RIM_FACE_Z],
    [RIM_EDGE - 0.006, RIM_FACE_Z - 0.002],
    [RIM_EDGE, RIM_FACE_Z - 0.02],
  ]);
  const hubZ = RIM_FACE_Z - 0.13;
  const hub = lathe(
    [
      [0, hubZ + 0.012],
      [0.048, hubZ + 0.01],
      [0.056, hubZ],
      [0.06, hubZ - 0.006],
      [0.066, hubZ + 0.002],
      [0.128, hubZ + 0.006],
      [0.15, hubZ - 0.03],
      [0.155, hubZ - 0.12],
    ],
    48,
  );
  const nuts = Array.from({ length: 5 }, (_, i) => {
    const angle = ((i + 0.5) / 5) * Math.PI * 2;
    return new THREE.CylinderGeometry(0.013, 0.015, 0.03, 6)
      .rotateX(Math.PI / 2)
      .translate(Math.sin(angle) * 0.1, Math.cos(angle) * 0.1, hubZ + 0.014);
  });
  const parts = [barrel, hub, ...nuts, ...SPOKES[design]()].map((part) => {
    part.deleteAttribute('uv');
    return shadeByDepth(part);
  });
  const rim = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return { rim };
}

/** Tread blocks and sidewall ribs. The profile runs from the inner to the outer bead */
function createTireBump(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 512);
    ctx.fillStyle = '#101010';
    for (const y of [205, 240, 272, 307]) ctx.fillRect(0, y - 4, 128, 8);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#202020';
    for (const x of [0, 64, 128]) {
      ctx.beginPath();
      ctx.moveTo(x, 168);
      ctx.lineTo(x + 22, 214);
      ctx.moveTo(x + 32, 244);
      ctx.lineTo(x + 32, 268);
      ctx.moveTo(x + 22, 298);
      ctx.lineTo(x, 344);
      ctx.stroke();
    }
    ctx.fillStyle = '#b8b8b8';
    for (const y of [40, 58, 118, 394, 454, 472]) ctx.fillRect(0, y - 2, 128, 4);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.set(36, 1);
  texture.anisotropy = 4;
  return texture;
}

/** Drilled, circularly brushed brake disc */
function createRotorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#8b8e92';
    ctx.fillRect(0, 0, 512, 512);
    for (let radius = 120; radius < 256; radius += 1.5) {
      const tone = 128 + Math.round(Math.sin(radius * 12.9) * 26);
      ctx.strokeStyle = `rgba(${tone},${tone},${tone + 3},0.55)`;
      ctx.beginPath();
      ctx.arc(256, 256, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#0b0c0d';
    for (let i = 0; i < 40; i += 1) {
      const angle = (i / 40) * Math.PI * 2;
      const radius = 158 + (i % 4) * 24;
      ctx.beginPath();
      ctx.arc(256 + Math.cos(angle) * radius, 256 + Math.sin(angle) * radius, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mounting bell
    ctx.fillStyle = '#26282b';
    ctx.beginPath();
    ctx.arc(256, 256, 118, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Curved block that grips the brake disc */
function createCaliperShape(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.63, -0.5, 0.5, false);
  shape.absarc(0, 0, 0.38, 0.42, -0.42, true);
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 16,
  }).translate(0, 0, -0.06);
}

const hslOf = (hex: string) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);

/** Silver, bronze and gold are bare metal; black and white are painted wheels */
export function setRimFinish(material: THREE.MeshStandardMaterial, hex: string): void {
  const { s, l } = hslOf(hex);
  const isPainted = s < 0.2 && (l < 0.15 || l > 0.9);
  material.metalness = isPainted ? 0.1 : 1;
  material.roughness = isPainted ? 0.3 : 0.24;
}

export interface WheelKit {
  materials: {
    rim: THREE.MeshPhysicalMaterial;
    tire: THREE.MeshStandardMaterial;
    rotor: THREE.MeshStandardMaterial;
    well: THREE.MeshBasicMaterial;
  };
  /** Rim, tire and brake disc for a tire of this radius */
  build: (design: WheelDesign, radius: number) => THREE.Group;
  /** Rim alone, in units of the tire radius */
  buildRim: (design: WheelDesign) => THREE.Mesh;
  /** What stays on the axle when the rim is off: dark wheel well, disc and caliper */
  buildBrake: (caliper: THREE.Material) => THREE.Group;
  dispose: () => void;
}

export function createWheelKit(): WheelKit {
  const tireBump = createTireBump();
  const rotorMap = createRotorTexture();
  const materials = {
    rim: new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      clearcoat: 0.7,
      clearcoatRoughness: 0.08,
      side: THREE.DoubleSide,
    }),
    tire: new THREE.MeshStandardMaterial({
      color: '#141516',
      roughness: 0.88,
      bumpMap: tireBump,
      bumpScale: 2.2,
      side: THREE.DoubleSide,
    }),
    rotor: new THREE.MeshStandardMaterial({ map: rotorMap, metalness: 0.75, roughness: 0.42 }),
    well: new THREE.MeshBasicMaterial({ color: '#050506' }),
  };
  const tire = lathe(
    [
      [RIM_EDGE - 0.02, -HALF_WIDTH + 0.03],
      [RIM_EDGE + 0.05, -HALF_WIDTH],
      [0.88, -HALF_WIDTH - 0.012],
      [0.95, -HALF_WIDTH + 0.03],
      [0.988, -HALF_WIDTH + 0.09],
      [1, -HALF_WIDTH + 0.16],
      [1, HALF_WIDTH - 0.16],
      [0.988, HALF_WIDTH - 0.09],
      [0.95, HALF_WIDTH - 0.03],
      [0.88, HALF_WIDTH + 0.012],
      [RIM_EDGE + 0.05, HALF_WIDTH],
      [RIM_EDGE - 0.004, HALF_WIDTH - 0.045],
    ],
    96,
  );
  const rotor = new THREE.CircleGeometry(0.58, 64).translate(0, 0, 0.02);
  const well = new THREE.CircleGeometry(RIM_EDGE, 48).translate(0, 0, -0.2);
  const caliperShape = createCaliperShape();
  const rims = new Map<WheelDesign, THREE.BufferGeometry>();
  const getRim = (design: WheelDesign) => {
    let rim = rims.get(design);
    if (!rim) {
      rim = createWheelShapes(design).rim;
      rims.set(design, rim);
    }
    return rim;
  };
  const buildRim = (design: WheelDesign) => new THREE.Mesh(getRim(design), materials.rim);

  return {
    materials,
    buildRim,
    build: (design, radius) => {
      const wheel = new THREE.Group();
      wheel.add(
        buildRim(design),
        new THREE.Mesh(tire, materials.tire),
        new THREE.Mesh(rotor, materials.rotor),
        new THREE.Mesh(well, materials.well),
      );
      wheel.scale.setScalar(radius);
      return wheel;
    },
    buildBrake: (caliper) => {
      const brake = new THREE.Group();
      brake.add(
        new THREE.Mesh(well, materials.well),
        new THREE.Mesh(rotor, materials.rotor),
        new THREE.Mesh(caliperShape, caliper),
      );
      return brake;
    },
    dispose: () => {
      [tire, rotor, well, caliperShape, ...rims.values()].forEach((shape) => shape.dispose());
      Object.values(materials).forEach((material) => material.dispose());
      tireBump.dispose();
      rotorMap.dispose();
    },
  };
}
