import {
  projectVehiclePartToScreen,
  type NormalizedBounds,
} from '@/lib/car-dirt-renderer';
import type { CarMesh } from '@/lib/car-surface';
import {
  createPhotoProjection,
  projectMeshPointToPhoto,
  type PhotoProjection,
} from '@/lib/photo-car-projection';
import type { CarPartId, PhotoMeshCamera } from '@/types/wash';

type AnchorRatio = readonly [side: number, height: number, nose: number];

/** x = car side, y = height from the floor, z = toward the nose (all relative to the car size) */
export const PART_ANCHORS: Readonly<Record<CarPartId, AnchorRatio>> = {
  hood: [0, 0.58, 0.62],
  bumper: [0, 0.32, 0.96],
  wheel: [0.86, 0.22, 0.61],
  tire: [0.86, 0.16, 0.61],
  door: [0.86, 0.45, 0],
  glass: [0, 0.74, 0.3],
  roof: [0, 0.95, -0.14],
};

/** The tire label goes on the rear wheel so it does not cover the wheel label */
export const PART_MARKER_ANCHORS: Readonly<Record<CarPartId, AnchorRatio>> = {
  ...PART_ANCHORS,
  tire: [0.86, 0.16, -0.61],
};

const MIN_MARKER_OPACITY = 0.35;

/** Hidden when the part is on the far side of the car */
export function isPartMarkerVisible(partId: CarPartId, degree: number): boolean {
  return projectVehiclePartToScreen(partId, degree).opacity >= MIN_MARKER_OPACITY;
}

interface CarBox {
  halfWidth: number;
  height: number;
  halfLength: number;
}

function projectAnchor(
  projection: PhotoProjection,
  [side, height, nose]: AnchorRatio,
  box: CarBox,
  offset: readonly [number, number, number],
): { x: number; y: number } {
  const facingSide = Math.sin(projection.yaw) >= 0 ? 1 : -1;
  return projectMeshPointToPhoto(projection, {
    x: side * facingSide * box.halfWidth - offset[0],
    y: height * box.height - offset[1],
    z: nose * box.halfLength - offset[2],
  });
}

// Typical studio camera and car size, for photos without a reconstructed mesh
const TYPICAL_CAMERA: PhotoMeshCamera = {
  distance: 9,
  pitch: 0.06,
  yawOffset: 0,
  centerX: 0.5,
  centerY: 0.5,
  pixelsPerMeter: 0.16,
  aspect: 1.8,
  wheels: { frontZ: 1.42, rearZ: -1.42, radius: 0.35 },
};
const TYPICAL_BOX: CarBox = { halfWidth: 0.94, height: 1.55, halfLength: 2.35 };

/** Points that touch the outline of a typical car: bumpers, tires and roof */
const OUTLINE: readonly AnchorRatio[] = [-1, 1].flatMap(
  (side): AnchorRatio[] => [
    [side * 0.75, 0.3, 1],
    [side * 0.75, 0.3, -1],
    [side * 0.95, 0, 0.61],
    [side * 0.95, 0, -0.61],
    [side * 0.65, 1, 0],
    [side * 0.65, 1, -0.35],
  ],
);

/** Position (0..1 from the top-left) of a part marker on the car photo */
export function projectPartMarkerToPhoto(
  partId: CarPartId,
  degree: number,
  bounds: NormalizedBounds,
  mesh: Pick<CarMesh, 'camera' | 'dims' | 'offset'> | null,
): { x: number; y: number } {
  const anchor = PART_MARKER_ANCHORS[partId];
  if (mesh) {
    const [side, height, nose] = anchor;
    const { frontWheelZ, rearWheelZ, halfLength } = mesh.dims;
    const measuredNose =
      partId === 'wheel'
        ? frontWheelZ / halfLength
        : partId === 'tire'
          ? rearWheelZ / halfLength
          : nose;
    return projectAnchor(
      createPhotoProjection(mesh.camera, degree),
      [side, height, measuredNose],
      mesh.dims,
      mesh.offset,
    );
  }

  // Fit the typical car to the outline found in this photo
  const projection = createPhotoProjection(TYPICAL_CAMERA, degree);
  const origin = [0, 0, 0] as const;
  const outline = OUTLINE.map((point) =>
    projectAnchor(projection, point, TYPICAL_BOX, origin),
  );
  const minX = Math.min(...outline.map(({ x }) => x));
  const maxX = Math.max(...outline.map(({ x }) => x));
  const minY = Math.min(...outline.map(({ y }) => y));
  const maxY = Math.max(...outline.map(({ y }) => y));
  // Only the nearest wheel can be located reliably without a mesh, so both labels use it
  const nearEnd = Math.cos(projection.yaw) >= 0 ? 0.61 : -0.61;
  const flatAnchor: AnchorRatio =
    partId === 'wheel'
      ? [0.95, 0.28, nearEnd]
      : partId === 'tire'
        ? [0.95, 0.04, nearEnd]
        : anchor;
  const point = projectAnchor(projection, flatAnchor, TYPICAL_BOX, origin);
  return {
    x:
      bounds.minX +
      ((point.x - minX) / (maxX - minX)) * (bounds.maxX - bounds.minX),
    y:
      bounds.minY +
      ((point.y - minY) / (maxY - minY)) * (bounds.maxY - bounds.minY),
  };
}
