import { turntableDegreeToCameraYaw } from '@/lib/wash-bay-car-layout';
import type { PhotoMeshCamera } from '@/types/wash';

export interface PhotoProjection {
  /** Row-major 4x4: mesh point -> (u*w, v*w, 0, w), v measured from the bottom */
  matrix: readonly number[];
  /** Unit vector from the car toward the camera that took this photo */
  toCamera: readonly [number, number, number];
  yaw: number;
}

/** Projection that maps the reconstructed mesh back onto one turntable photo */
export function createPhotoProjection(
  camera: PhotoMeshCamera,
  degree: number,
): PhotoProjection {
  const yaw = turntableDegreeToCameraYaw(degree) + camera.yawOffset;
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const sinP = Math.sin(camera.pitch);
  const cosP = Math.cos(camera.pitch);
  const back = [sinY * cosP, sinP, cosY * cosP] as const;
  const right = [cosY, 0, -sinY] as const;
  const up = [-sinY * sinP, cosP, -cosY * sinP] as const;

  const { distance } = camera;
  const focalU = camera.pixelsPerMeter * distance;
  const focalV = focalU * camera.aspect;
  const row = (
    axis: readonly [number, number, number],
    focal: number,
    center: number,
  ) => [
    axis[0] * focal - back[0] * center,
    axis[1] * focal - back[1] * center,
    axis[2] * focal - back[2] * center,
    distance * center,
  ];
  return {
    matrix: [
      ...row(right, focalU, camera.centerX),
      ...row(up, focalV, 1 - camera.centerY),
      0, 0, 0, 0,
      -back[0], -back[1], -back[2], distance,
    ],
    toCamera: back,
    yaw,
  };
}

/** Photo position (0..1 from the top-left) of a point on the mesh */
export function projectMeshPointToPhoto(
  projection: PhotoProjection,
  point: { x: number; y: number; z: number },
): { x: number; y: number } {
  const m = projection.matrix;
  const dot = (r: number) =>
    (m[r] ?? 0) * point.x +
    (m[r + 1] ?? 0) * point.y +
    (m[r + 2] ?? 0) * point.z +
    (m[r + 3] ?? 0);
  const w = dot(12);
  return { x: dot(0) / w, y: 1 - dot(4) / w };
}

export interface PhotoBlend {
  primary: number;
  secondary: number;
  /** Weight of the secondary photo, 0..0.5 */
  weight: number;
}

/**
 * Picks the two photos taken closest to the camera direction. Each photo is used alone
 * around its own angle and only cross-fades midway, which keeps details sharp.
 */
export function selectPhotoBlend(
  yaws: ReadonlyArray<{ index: number; yaw: number }>,
  cameraYaw: number,
): PhotoBlend | null {
  const ranked = yaws
    .map(({ index, yaw }) => ({
      index,
      gap: Math.abs(
        Math.atan2(Math.sin(yaw - cameraYaw), Math.cos(yaw - cameraYaw)),
      ),
    }))
    .sort((a, b) => a.gap - b.gap);
  const first = ranked[0];
  if (!first) return null;
  const second = ranked[1] ?? first;
  const ratio = first.gap / Math.max(1e-6, first.gap + second.gap);
  const t = Math.max(0, Math.min(1, (ratio - 0.3) / 0.4));
  return {
    primary: first.index,
    secondary: second.index,
    weight: t * t * (3 - 2 * t),
  };
}

const CITY_CAR_MIN_RATIO = 0.4;
const CITY_CAR_HEIGHT_M = 1.7;

/** Segments share one length, so short and tall city cars are sized by height instead */
export function resolveMeshLength(
  segmentLength: number,
  heightToLength: number,
): number {
  return heightToLength > CITY_CAR_MIN_RATIO
    ? Math.min(segmentLength, CITY_CAR_HEIGHT_M / heightToLength)
    : segmentLength;
}
