import { afterEach, describe, expect, it } from 'vitest';
import { getVehicleTurntableData } from '@/data/vehicle-photos';
import {
  commitUserTurntables,
  getActiveTurntable,
  getCustomVehicles,
  resolveActiveColor,
  toCatalogVehicleId,
  type UserTurntable,
} from '@/lib/user-turntable-registry';
import {
  alignTurntableFrames,
  buildVideoTurntable,
  cleanVehicleMask,
  isCutOffAtFrameEdge,
  keepWhereOverviewAgrees,
  maskToAlpha,
  measureAlphaBounds,
  measureBodyColor,
  refineMaskToPhoto,
  resizeBilinear,
  smoothAroundTurn,
  suggestFrontPosition,
  videoPositionToDegree,
  type PixelBounds,
} from '@/lib/video-turntable';
import { UserTurntableRecordSchema } from '@/types/wash';

const W = 60;
const H = 40;

function drawMask(
  boxes: ReadonlyArray<[x0: number, y0: number, x1: number, y1: number, value: number]>,
): Float32Array {
  const mask = new Float32Array(W * H);
  for (const [x0, y0, x1, y1, value] of boxes) {
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) mask[y * W + x] = value;
    }
  }
  return mask;
}

const at = (mask: ArrayLike<number>, x: number, y: number) => mask[y * W + x];

describe('car mask clean-up', () => {
  it('keeps the largest object and fills the windows inside it', () => {
    const cleaned = cleanVehicleMask(
      drawMask([
        [10, 10, 45, 30, 0.9],
        [20, 14, 30, 20, 0],
        [50, 2, 57, 9, 0.9],
      ]),
      W,
      H,
    );
    expect(at(cleaned, 12, 25)).toBeCloseTo(0.9);
    expect(at(cleaned, 25, 17)).toBe(1);
    expect(at(cleaned, 53, 5)).toBe(0);
  });

  it('cuts floor lines that touch the car without shrinking the car', () => {
    const cleaned = cleanVehicleMask(
      drawMask([
        [10, 10, 40, 30, 1],
        [40, 26, 58, 28, 1],
      ]),
      W,
      H,
    );
    expect(at(cleaned, 50, 27)).toBe(0);
    expect(at(cleaned, 10, 10)).toBe(1);
    expect(at(cleaned, 39, 29)).toBe(1);
  });

  it('returns an empty mask when nothing was found', () => {
    expect(cleanVehicleMask(new Float32Array(W * H), W, H).some((v) => v > 0)).toBe(
      false,
    );
  });

  it('drops an object that the whole photo did not show as part of the car', () => {
    const checked = keepWhereOverviewAgrees(
      drawMask([
        [10, 10, 40, 30, 1],
        [40, 12, 54, 24, 1],
      ]),
      drawMask([[11, 11, 39, 29, 1]]),
      W,
      H,
    );
    expect(at(checked, 50, 18)).toBe(0);
    expect(at(checked, 10, 10)).toBe(1);
  });

  it('moves a blurry mask edge onto the edge visible in the photo', () => {
    const photo = drawMask([[0, 0, 30, H, 0.9]]);
    const blurry = new Float32Array(W * H);
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        blurry[y * W + x] = Math.min(1, Math.max(0, (36 - x) / 12));
      }
    }
    const refined = refineMaskToPhoto(blurry, photo, W, H, 4);
    const softStep = (at(blurry, 28, 20) ?? 0) - (at(blurry, 31, 20) ?? 0);
    const sharpStep = (at(refined, 28, 20) ?? 0) - (at(refined, 31, 20) ?? 0);
    expect(sharpStep).toBeGreaterThan(softStep * 1.5);
  });

  it('turns weak edges transparent and keeps the body opaque', () => {
    expect([...maskToAlpha(Float32Array.from([0, 0.4, 0.6, 0.8, 1]))]).toEqual([
      0, 0, 128, 255, 255,
    ]);
  });

  it('keeps flat areas flat when resizing', () => {
    const resized = resizeBilinear(new Float32Array(12).fill(0.5), 4, 3, 9, 7);
    expect(resized).toHaveLength(63);
    expect(resized.every((value) => value === 0.5)).toBe(true);
  });
});

describe('car bounds', () => {
  it('ignores single stray pixels', () => {
    const alpha = drawMask([
      [10, 8, 50, 30, 255],
      [2, 36, 3, 37, 255],
    ]);
    expect(measureAlphaBounds(alpha, W, H)).toEqual({
      minX: 10,
      maxX: 50,
      minY: 8,
      maxY: 30,
    });
    expect(measureAlphaBounds(new Float32Array(W * H), W, H)).toBeNull();
  });

  it('reports a car that leaves the camera frame', () => {
    const inside = { minX: 10, maxX: 90, minY: 10, maxY: 80 };
    expect(isCutOffAtFrameEdge(inside, 100, 100)).toBe(false);
    expect(isCutOffAtFrameEdge({ ...inside, maxX: 100 }, 100, 100)).toBe(true);
  });
});

describe('turntable alignment', () => {
  /** The same car filmed from changing distances, with hand shake */
  const walk: PixelBounds[] = Array.from({ length: 24 }, (_, i) => {
    const turn = (i / 24) * Math.PI * 2;
    const distance = 1 + 0.12 * Math.sin(turn);
    const width = (420 + 380 * Math.abs(Math.sin(turn))) * distance;
    const height = 300 * distance;
    const minX = 400 + 60 * Math.sin(turn * 5);
    const maxY = 800 + 40 * Math.cos(turn * 3);
    return { minX, maxX: minX + width, minY: maxY - height, maxY };
  });

  it('puts every frame on one floor line, centered, at an equal height', () => {
    const placed = alignTurntableFrames(walk, 1280, 704).map((place, i) => {
      const b = walk[i]!;
      return {
        floor: b.maxY * place.scale + place.y,
        center: ((b.minX + b.maxX) / 2) * place.scale + place.x,
        height: (b.maxY - b.minY) * place.scale,
        width: (b.maxX - b.minX) * place.scale,
      };
    });
    const heights = placed.map((p) => p.height);
    for (const p of placed) {
      expect(p.floor).toBeCloseTo(704 * 0.9, 5);
      expect(p.center).toBeCloseTo(640, 5);
      expect(p.width).toBeLessThan(1280);
    }
    expect(Math.max(...heights) / Math.min(...heights)).toBeLessThan(1.02);
  });

  it('is not thrown off by one badly cut frame', () => {
    const values = Array.from({ length: 12 }, () => 100);
    values[0] = 40;
    expect(smoothAroundTurn(values).every((value) => value === 100)).toBe(true);
  });

  it('suggests the narrow view nearest to the start as the front', () => {
    const frames = walk.map((bounds, i) => ({ position: i / 24, bounds }));
    expect(suggestFrontPosition(frames)).toBe(0);
    // Filming started at the side: the front is a quarter turn later
    const shifted = frames.map((frame, i) => ({
      position: frame.position,
      bounds: walk[(i + 19) % 24]!,
    }));
    expect(suggestFrontPosition(shifted)).toBeCloseTo(5 / 24);
  });
});

describe('turntable from video frames', () => {
  const frames = Array.from({ length: 24 }, (_, i) => ({
    position: i / 24,
    src: `blob:${i}`,
  }));

  it('labels the angles from the chosen front and walking direction', () => {
    expect(videoPositionToDegree(0.25, 0, 1)).toBe(90);
    expect(videoPositionToDegree(0.25, 0, -1)).toBe(270);
    expect(videoPositionToDegree(0, 0.25, 1)).toBe(270);
    const turntable = buildVideoTurntable(frames, 0.25, 1);
    expect(turntable.mode).toBe('vr360');
    expect(turntable.frames[6]).toMatchObject({
      degree: 0,
      angleGroup: 'front',
      labelKo: '전면 (0°)',
      isCutout: true,
    });
    expect(turntable.frames[12]?.angleGroup).toBe('right');
  });

  it('opens on the same front-left view as the manufacturer photos', () => {
    for (const direction of [1, -1] as const) {
      const turntable = buildVideoTurntable(frames, 0, direction);
      expect(turntable.frames[turntable.defaultFrameIndex]?.degree).toBe(315);
    }
  });

  it('reads the body color and ignores transparent pixels', () => {
    const rgba = [200, 30, 40, 255, 200, 30, 40, 255, 90, 90, 90, 255, 0, 255, 0, 0];
    expect(measureBodyColor(rgba, 2, 2)).toBe('#c81e28');
    expect(measureBodyColor([0, 0, 0, 0], 1, 1)).toBe('#808080');
  });
});

describe('cars made from the user video', () => {
  const entry = (vehicleId: string): UserTurntable => ({
    vehicleId,
    renderId: `${vehicleId}:video:1`,
    turntable: buildVideoTurntable([{ position: 0, src: 'blob:x' }], 0, 1),
    color: {
      id: 'user-video',
      nameKo: '내 차 실제 색상',
      hex: '#123456',
      accentHex: '#123456',
      isPhotoNative: true,
    },
  });

  afterEach(() => commitUserTurntables((current) => current.clear()));

  it('replaces the manufacturer photos until it is removed', () => {
    const id = 'hyundai-avante-ad';
    commitUserTurntables((current) => current.set(id, entry(id)));
    expect(getActiveTurntable(id).frames[0]?.src).toBe('blob:x');
    expect(toCatalogVehicleId(id)).toBe(id);
    expect(getCustomVehicles()).toHaveLength(0);
    commitUserTurntables((current) => current.delete(id));
    expect(getActiveTurntable(id)).toEqual(getVehicleTurntableData(id));
  });

  it('never repaints the filmed car', () => {
    const id = 'hyundai-avante-ad';
    expect(resolveActiveColor(entry(id), id, 'fiery-red').hex).toBe('#123456');
    expect(resolveActiveColor(null, id, 'fiery-red').id).not.toBe('user-video');
  });

  it('lists an unlisted car and asks the server about a similar one', () => {
    const id = 'my-car-1';
    commitUserTurntables((current) =>
      current.set(id, {
        ...entry(id),
        customVehicle: {
          id,
          brand: '마쓰다',
          modelNameKo: 'RX-7',
          segment: 'sedan',
          referenceVehicleId: 'hyundai-sonata',
        },
      }),
    );
    expect(getCustomVehicles()).toMatchObject([
      { id, brand: '마쓰다', modelNameKo: 'RX-7', segment: 'sedan' },
    ]);
    expect(toCatalogVehicleId(id)).toBe('hyundai-sonata');
  });

  it('validates stored records', () => {
    const image = new Blob(['x'], { type: 'image/webp' });
    const record = {
      vehicleId: 'my-car-1',
      createdAt: '2026-12-23T00:00:00.000Z',
      frontPosition: 0,
      spinDirection: 1,
      paintHex: '#123456',
      frames: Array.from({ length: 24 }, (_, i) => ({ position: i / 24, image })),
    };
    const customVehicle = {
      id: 'my-car-1',
      brand: '마쓰다',
      modelNameKo: 'RX-7',
      segment: 'sedan',
      referenceVehicleId: 'hyundai-sonata',
    };
    const accepts = (value: unknown) =>
      UserTurntableRecordSchema.safeParse(value).success;
    expect(accepts(record)).toBe(true);
    expect(accepts({ ...record, customVehicle })).toBe(true);
    expect(accepts({ ...record, vehicleId: 'my-car-2', customVehicle })).toBe(false);
    expect(accepts({ ...record, frames: record.frames.slice(0, 5) })).toBe(false);
    expect(accepts({ ...record, spinDirection: 0 })).toBe(false);
  });
});
