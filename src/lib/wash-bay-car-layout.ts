/**
 * Pure layout math for standing the home studio's vehicle photo inside the 3D wash bay.
 * World space: the car is parked at the origin with its nose toward +Z.
 */
import {
  projectVehiclePartToScreen,
  type NormalizedBounds,
} from '@/lib/car-dirt-renderer';
import { CAR_PART_META } from '@/lib/dirt-analyzer';
import type { CarPartId, VehicleSegment } from '@/types/wash';

const CAR_WIDTH_M = 1.88;
export const CAR_LENGTH_M: Readonly<Record<VehicleSegment, number>> = {
  sedan: 4.75,
  suv: 4.65,
  ev: 4.65,
  rv: 5.05,
  luxury: 4.95,
};
/** Distance from the car center to its nearest wheel, seen from the front and the side */
const CONTACT_FRONT_M = 1.35;
const CONTACT_SIDE_M = 0.8;
const MIN_VISIBLE_WIDTH_M = 5.6;
const BASE_FOV_DEG = 34;

const toRad = (deg: number) => (deg * Math.PI) / 180;

/**
 * Turntable degrees grow toward the car's right side (90 = right), which is -X for a car
 * facing +Z, so camera yaw (atan2(x, z)) runs in the opposite direction.
 */
export function turntableDegreeToCameraYaw(degree: number): number {
  return degree === 0 ? 0 : -toRad(degree);
}

export function cameraYawToTurntableDegree(yaw: number): number {
  const deg = (-yaw * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

/** Closest equivalent of `target` to `current`, so the camera takes the short way round */
export function nearestEquivalentYaw(current: number, target: number): number {
  const turn = Math.PI * 2;
  return target + Math.round((current - target) / turn) * turn;
}

/** World width covered by the full photo, from the silhouette width in one frame */
export function resolvePhotoWorldWidth(
  segment: VehicleSegment,
  bounds: NormalizedBounds,
  degree: number,
): number {
  const rad = toRad(degree);
  const silhouetteM =
    CAR_LENGTH_M[segment] * Math.abs(Math.sin(rad)) +
    CAR_WIDTH_M * Math.abs(Math.cos(rad));
  return silhouetteM / Math.max(0.1, bounds.maxX - bounds.minX);
}

export interface CarPhotoPlacement {
  width: number;
  height: number;
  centerY: number;
  /** Distance from the car center toward the viewer where the photo plane stands */
  forward: number;
}

/**
 * Puts the lowest visible tire exactly on the floor (y = 0) at the nearest wheel's depth,
 * and cancels the size change that moving the plane toward the camera would cause.
 */
export function computeCarPhotoPlacement(params: {
  photoWorldWidth: number;
  photoAspect: number;
  bounds: NormalizedBounds;
  degree: number;
  cameraDistance: number;
}): CarPhotoPlacement {
  const rad = toRad(params.degree);
  const forward =
    CONTACT_FRONT_M * Math.abs(Math.cos(rad)) +
    CONTACT_SIDE_M * Math.abs(Math.sin(rad));
  const scale = (params.cameraDistance - forward) / params.cameraDistance;
  const width = params.photoWorldWidth * scale;
  const height = width / params.photoAspect;
  return {
    width,
    height,
    centerY: height * (params.bounds.maxY - 0.5),
    forward,
  };
}

/** Widens the lens on narrow (mobile) canvases so the whole car stays in view */
export function resolveBayFov(aspect: number, cameraDistance: number): number {
  const halfWidthTan = MIN_VISIBLE_WIDTH_M / 2 / cameraDistance;
  const fov = (Math.atan(halfWidthTan / aspect) * 2 * 180) / Math.PI;
  return Math.max(BASE_FOV_DEG, Math.min(80, fov));
}

/** Wash part closest to a clicked photo pixel (x/y in 0..1 from the top-left) */
export function resolvePartFromPhotoPoint(
  x: number,
  y: number,
  degree: number,
  bounds: NormalizedBounds,
  photoAspect: number,
): CarPartId {
  let best: CarPartId = 'door';
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const { id } of CAR_PART_META) {
    const anchor = projectVehiclePartToScreen(id, degree, bounds);
    if (anchor.opacity < 0.35) continue;
    const distance = Math.hypot(
      (x - anchor.xPercent / 100) * photoAspect,
      y - anchor.yPercent / 100,
    );
    if (distance < bestDistance) {
      bestDistance = distance;
      best = id;
    }
  }
  return best;
}
