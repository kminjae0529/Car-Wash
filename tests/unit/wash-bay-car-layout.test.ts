import { describe, expect, it } from 'vitest';
import {
  applyDirtPhotoFilter,
  resolveDirtPhotoFilter,
  toCssFilter,
} from '@/lib/car-frame-renderer';
import { projectVehiclePartToScreen } from '@/lib/car-dirt-renderer';
import { createManualDirtResult } from '@/lib/dirt-analyzer';
import {
  cameraYawToTurntableDegree,
  computeCarPhotoPlacement,
  nearestEquivalentYaw,
  resolveBayFov,
  resolvePartFromPhotoPoint,
  resolvePhotoWorldWidth,
  turntableDegreeToCameraYaw,
} from '@/lib/wash-bay-car-layout';

const bounds = { minX: 0.1, maxX: 0.9, minY: 0.2, maxY: 0.8 };

describe('wash bay camera angles', () => {
  it('round-trips every turntable degree through the camera yaw', () => {
    for (let degree = 0; degree < 360; degree += 18) {
      expect(
        cameraYawToTurntableDegree(turntableDegreeToCameraYaw(degree)),
      ).toBeCloseTo(degree, 6);
    }
  });

  it("stands the camera on the car's right side (-X, nose toward +Z) at 90 degrees", () => {
    expect(Math.sin(turntableDegreeToCameraYaw(90))).toBeCloseTo(-1, 6);
  });

  it('takes the short way round to the target viewpoint', () => {
    const current = turntableDegreeToCameraYaw(350);
    const next = nearestEquivalentYaw(current, turntableDegreeToCameraYaw(10));
    expect(Math.abs(next - current)).toBeCloseTo((20 * Math.PI) / 180, 6);
  });
});

describe('wash bay photo placement', () => {
  it('sizes the side view to the real car length', () => {
    expect(resolvePhotoWorldWidth('suv', bounds, 270) * 0.8).toBeCloseTo(4.65, 6);
  });

  it('puts the lowest tire pixel on the floor and keeps the apparent size at every angle', () => {
    for (const degree of [0, 36, 90, 180, 324]) {
      const placement = computeCarPhotoPlacement({
        photoWorldWidth: 5.8,
        photoAspect: 940 / 515,
        bounds,
        degree,
        cameraDistance: 4.65,
      });
      const tireY = placement.centerY + (0.5 - bounds.maxY) * placement.height;
      expect(tireY).toBeCloseTo(0, 6);
      expect(placement.width / (4.65 - placement.forward)).toBeCloseTo(
        5.8 / 4.65,
        6,
      );
    }
  });

  it('widens the lens only on narrow canvases', () => {
    expect(resolveBayFov(1411 / 600, 4.65)).toBe(42);
    expect(resolveBayFov(390 / 420, 4.65)).toBeGreaterThan(60);
  });
});

describe('resolvePartFromPhotoPoint', () => {
  it('returns the part whose anchor was clicked', () => {
    for (const part of ['bumper', 'hood', 'glass', 'wheel', 'roof'] as const) {
      const anchor = projectVehiclePartToScreen(part, 324, bounds);
      expect(
        resolvePartFromPhotoPoint(
          anchor.xPercent / 100,
          anchor.yPercent / 100,
          324,
          bounds,
          940 / 515,
        ),
      ).toBe(part);
    }
  });

  it('never picks the front bumper from behind the car', () => {
    expect(resolvePartFromPhotoPoint(0.5, 0.65, 180, bounds, 1.8)).not.toBe(
      'bumper',
    );
  });
});

describe('dirt photo filter', () => {
  it('leaves a clean car untouched', () => {
    expect(resolveDirtPhotoFilter(createManualDirtResult(0))).toBeNull();
    expect(toCssFilter(null)).toBeUndefined();
  });

  it('darkens and yellows white paint while keeping transparency', () => {
    const filter = resolveDirtPhotoFilter(createManualDirtResult(75));
    expect(filter).not.toBeNull();
    if (!filter) return;
    const pixels = new Uint8ClampedArray([240, 240, 240, 255, 0, 0, 0, 0]);
    applyDirtPhotoFilter(pixels, filter);
    expect(pixels[0]).toBeLessThan(240);
    expect(pixels[2]).toBeLessThan(pixels[0] ?? 0);
    expect(Array.from(pixels.slice(3))).toEqual([255, 0, 0, 0, 0]);
  });
});
