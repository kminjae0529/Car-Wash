import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { TunedCar } from '@/types/wash';

export type WheelDesign = Exclude<TunedCar['wheelDesign'], 'stock'>;

export interface WheelMaterials {
  rim: THREE.Material;
  tire: THREE.Material;
  steel: THREE.Material;
}

// Every shape is built for a wheel of radius 1 with the axle along z, outside facing +z
const RIM_RADIUS = 0.735;
const FACE_Z = 0.27;
const HALF_WIDTH = 0.33;

type Point = readonly [x: number, y: number];

/** A flat bar standing on the wheel face, dished toward the hub */
function extrudeSpoke(outline: readonly Point[], depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 6,
  });
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i += 1) {
    const radius = Math.hypot(position.getX(i), position.getY(i));
    const dish = 0.075 * (1 - Math.min(1, radius / RIM_RADIUS)) ** 1.4;
    position.setZ(i, position.getZ(i) + FACE_Z - depth - dish);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function repeatAround(
  outlines: readonly (readonly Point[])[],
  count: number,
  depth: number,
): THREE.BufferGeometry[] {
  return Array.from({ length: count }, (_, i) =>
    outlines.map((outline) =>
      extrudeSpoke(outline, depth).rotateZ((i / count) * Math.PI * 2),
    ),
  ).flat();
}

const REACH = RIM_RADIUS - 0.03;
/** Straight bar between two points, given its width at both ends */
function bar(from: Point, to: Point, startWidth: number, endWidth: number): Point[] {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const nx = -(to[1] - from[1]) / length / 2;
  const ny = (to[0] - from[0]) / length / 2;
  return [
    [from[0] - nx * startWidth, from[1] - ny * startWidth],
    [to[0] - nx * endWidth, to[1] - ny * endWidth],
    [to[0] + nx * endWidth, to[1] + ny * endWidth],
    [from[0] + nx * startWidth, from[1] + ny * startWidth],
  ];
}
const onRim = (angle: number, radius = REACH): Point => [
  Math.sin(angle) * radius,
  Math.cos(angle) * radius,
];

const SPOKES: Readonly<Record<WheelDesign, () => THREE.BufferGeometry[]>> = {
  five: () => repeatAround([bar([0, 0.08], [0, REACH], 0.2, 0.13)], 5, 0.075),
  multi: () => repeatAround([bar([0, 0.1], [0, REACH], 0.052, 0.034)], 14, 0.06),
  mesh: () =>
    repeatAround(
      [
        // Two bars that cross halfway to the rim
        bar(onRim(-0.42, 0.12), onRim(0.3), 0.03, 0.026),
        bar(onRim(0.42, 0.12), onRim(-0.3), 0.03, 0.026),
      ],
      10,
      0.05,
    ),
  turbine: () =>
    repeatAround([[[-0.05, 0.1], [0.03, 0.1], onRim(0.5), onRim(0.27)]], 9, 0.055),
  disc: () => [
    ...repeatAround(
      [[onRim(-0.44, 0.12), onRim(-0.5, REACH), onRim(-0.25, REACH), onRim(0, REACH), onRim(0.25, REACH), onRim(0.5, REACH), onRim(0.44, 0.12)]],
      6,
      0.03,
    ),
  ],
};

export interface WheelShapes {
  rim: THREE.BufferGeometry;
  tire: THREE.BufferGeometry;
  disc: THREE.BufferGeometry;
}

function lathe(points: readonly Point[], segments = 56): THREE.BufferGeometry {
  // LatheGeometry turns around y; the axle here is z
  return new THREE.LatheGeometry(
    points.map(([radius, z]) => new THREE.Vector2(radius, z)),
    segments,
  ).rotateX(Math.PI / 2);
}

export function createWheelShapes(design: WheelDesign): WheelShapes {
  const barrel = lathe([
    [RIM_RADIUS - 0.03, -HALF_WIDTH + 0.02],
    [RIM_RADIUS - 0.06, 0],
    [RIM_RADIUS - 0.035, FACE_Z - 0.03],
    [RIM_RADIUS - 0.01, FACE_Z + 0.02],
    [RIM_RADIUS + 0.025, FACE_Z + 0.035],
    [RIM_RADIUS + 0.03, FACE_Z],
  ]);
  const hub = new THREE.CylinderGeometry(0.105, 0.13, 0.08, 28)
    .rotateX(Math.PI / 2)
    .translate(0, 0, FACE_Z - 0.095);
  const nuts = Array.from({ length: 5 }, (_, i) => {
    const angle = (i / 5) * Math.PI * 2 + 0.3;
    return new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6)
      .rotateX(Math.PI / 2)
      .translate(Math.sin(angle) * 0.075, Math.cos(angle) * 0.075, FACE_Z - 0.045);
  });
  const parts = [barrel, hub, ...nuts, ...SPOKES[design]()].map((part) =>
    part.index ? part.toNonIndexed() : part,
  );
  const rim = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());

  const tire = lathe([
    [RIM_RADIUS - 0.02, -HALF_WIDTH + 0.03],
    [RIM_RADIUS + 0.09, -HALF_WIDTH],
    [0.92, -HALF_WIDTH + 0.005],
    [0.985, -HALF_WIDTH + 0.06],
    [1, -HALF_WIDTH + 0.12],
    [1, HALF_WIDTH - 0.12],
    [0.985, HALF_WIDTH - 0.06],
    [0.92, HALF_WIDTH - 0.005],
    [RIM_RADIUS + 0.09, HALF_WIDTH],
    [RIM_RADIUS + 0.01, HALF_WIDTH - 0.03],
  ], 72);
  const disc = new THREE.CylinderGeometry(0.52, 0.52, 0.03, 48)
    .rotateX(Math.PI / 2)
    .translate(0, 0, 0.03);
  return { rim, tire, disc };
}

export function buildWheel(
  shapes: WheelShapes,
  materials: WheelMaterials,
  radius: number,
): THREE.Group {
  const wheel = new THREE.Group();
  wheel.add(
    new THREE.Mesh(shapes.rim, materials.rim),
    new THREE.Mesh(shapes.tire, materials.tire),
    new THREE.Mesh(shapes.disc, materials.steel),
  );
  wheel.scale.setScalar(radius);
  return wheel;
}

/** Curved block that grips the brake disc, for models that come without one */
export function createCaliperShape(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.61, -0.5, 0.5, false);
  shape.absarc(0, 0, 0.36, 0.42, -0.42, true);
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 12,
  }).translate(0, 0, 0.02);
}
