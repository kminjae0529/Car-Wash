import { existsSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyTuningOption,
  DEFAULT_TUNED_CAR,
  randomizeTuning,
  TUNING_CATEGORIES,
} from '@/data/tuning-options';
import { TUNING_BODIES } from '@/lib/tuning-bodies';
import { getDecalHex } from '@/lib/tuning-paint';
import { createWheelShapes, type WheelDesign } from '@/lib/tuning-wheels';
import { getPhotoWheels, hasPhotoWheels } from '@/data/vehicle-photo-wheels';
import { getVehicleTurntableData } from '@/data/vehicle-photos';
import { VEHICLE_MODELS } from '@/data/vehicles';
import { createStockCar, getTunedPaintLabel, getTuningCategories } from '@/lib/tuned-vehicle';
import { createPaintMap, repaintPhoto } from '@/lib/tuning-photo-paint';
import { getRepaintHex, getWheelRotation } from '@/lib/tuning-photo-scene';
import { TunedCarSchema } from '@/types/wash';

const groups = TUNING_CATEGORIES.flatMap((category) => category.groups);

describe('tuning options', () => {
  it('offers only values that the schema accepts', () => {
    for (const { field, options } of groups) {
      for (const { value } of options) {
        expect(applyTuningOption(DEFAULT_TUNED_CAR, field, value)[field]).toBe(value);
      }
    }
  });

  it('can show every default as a selected option', () => {
    for (const { field, options } of groups) {
      expect(options.map(({ value }) => value)).toContain(DEFAULT_TUNED_CAR[field]);
    }
  });

  it('ignores a value that does not belong to the part', () => {
    expect(applyTuningOption(DEFAULT_TUNED_CAR, 'spoiler', 'rocket')).toBe(
      DEFAULT_TUNED_CAR,
    );
  });

  it('keeps the body and the name when it picks random parts', () => {
    const car = { ...DEFAULT_TUNED_CAR, baseId: 'sports' as const, name: '번개' };
    for (const random of [() => 0, () => 0.5, () => 1]) {
      const next = randomizeTuning(car, random);
      expect(TunedCarSchema.parse(next)).toMatchObject({ baseId: 'sports', name: '번개' });
    }
    expect(randomizeTuning(car, () => 0.99).spoiler).toBe('wing');
  });

  it('ships a model file for every body', () => {
    Object.values(TUNING_BODIES).forEach(({ url }) => {
      expect(existsSync(`public${url}`)).toBe(true);
    });
  });
});

describe('tuning parts', () => {
  it('builds every wheel inside its tire', () => {
    const designs: WheelDesign[] = ['five', 'multi', 'mesh', 'turbine', 'disc'];
    for (const design of designs) {
      const { rim } = createWheelShapes(design);
      rim.computeBoundingSphere();
      rim.computeBoundingBox();
      expect(rim.boundingBox!.max.x).toBeCloseTo(0.765, 2);
      expect(rim.boundingBox!.max.z).toBeLessThan(0.36);
      expect(Number.isFinite(rim.boundingSphere!.radius)).toBe(true);
    }
  });

  it('keeps stripes visible on dark and bright paint', () => {
    expect(getDecalHex('#111317')).toBe('#f4f5f7');
    expect(getDecalHex('#f3f4f6')).toBe('#15171b');
  });
});

describe('tuning a real vehicle', () => {
  it('accepts every vehicle of the catalog in its photo color', () => {
    for (const { id } of VEHICLE_MODELS) {
      const car = TunedCarSchema.parse(createStockCar(DEFAULT_TUNED_CAR, id));
      expect(car.vehicleId).toBe(id);
      const colors = getTuningCategories(id)
        .flatMap(({ groups }) => groups)
        .find(({ field }) => field === 'paintHex')!.options;
      expect(colors.map(({ value }) => value)).toContain(car.paintHex);
      expect(new Set(colors.map(({ value }) => value)).size).toBe(colors.length);
    }
  });

  it('shows the photo untouched until another color is chosen', () => {
    const car = createStockCar(DEFAULT_TUNED_CAR, 'kia-stinger');
    expect(getRepaintHex('kia-stinger', car.paintHex)).toBeNull();
    expect(getRepaintHex('kia-stinger', '#0c0d0f')).toBe('#0c0d0f');
    expect(getTunedPaintLabel({ ...car, paintHex: '#e3a008' })).toBe('스피드 옐로');
  });

  it('offers only the parts that a photo can show', () => {
    const fields = (hasWheels: boolean) =>
      getTuningCategories('kia-stinger', hasWheels).flatMap(({ groups }) =>
        groups.map(({ field }) => field),
      );
    expect(fields(true)).toEqual([
      'paintHex',
      'finish',
      'wheelDesign',
      'wheelHex',
      'caliperHex',
      'glowHex',
    ]);
    expect(fields(false)).toEqual(['paintHex', 'finish', 'glowHex']);
    const random = randomizeTuning(
      createStockCar(DEFAULT_TUNED_CAR, 'kia-stinger'),
      () => 0.99,
      getTuningCategories('kia-stinger'),
    );
    expect(random).toMatchObject({ vehicleId: 'kia-stinger', spoiler: 'none', tint: 'light' });
  });

  it('has valid wheels for photos that exist', () => {
    let vehicles = 0;
    for (const { id } of VEHICLE_MODELS) {
      if (!hasPhotoWheels(id)) continue;
      vehicles += 1;
      const { frames } = getVehicleTurntableData(id);
      const wheels = frames.flatMap((_, index) => getPhotoWheels(id, index));
      expect(wheels.length).toBeGreaterThan(0);
    }
    expect(vehicles).toBeGreaterThan(220);
  });

  it('turns a round wheel into the ellipse of the photo', () => {
    const wheel = { x: 0.5, y: 0.5, radius: 0.05, ratio: 0.5, tilt: 0.2, facing: 1 as const };
    const { elements } = getWheelRotation(wheel);
    const [ax, ay, , , ux, uy, , , nx, , nz] = elements;
    // The rim's up direction keeps its length on screen, its other axis shrinks to the ratio
    expect(Math.hypot(ux!, uy!)).toBeCloseTo(1);
    expect(Math.hypot(ax!, ay!)).toBeCloseTo(0.5);
    expect(ux!).toBeCloseTo(Math.sin(0.2));
    expect(nx!).toBeGreaterThan(0);
    expect(nz!).toBeCloseTo(0.5);
  });

  it('changes the color coat but keeps highlights and unpainted parts', () => {
    const size = 60;
    const photo = new Uint8ClampedArray(size * size * 4);
    const probe = new Uint8ClampedArray(size * size * 4);
    for (let i = 0; i < size * size; i += 1) {
      const isBody = Math.floor(i / size) < 40;
      const isHighlight = isBody && i % size > 55;
      photo.set(isHighlight ? [255, 250, 250, 255] : isBody ? [150, 20, 25, 255] : [30, 30, 30, 255], i * 4);
      probe.set(isBody && !isHighlight ? [130, 0, 150, 255] : [30, 30, 30, 255], i * 4);
    }
    const map = createPaintMap(photo, probe, size, size);
    expect(map.isChromatic).toBe(true);
    const pixels = new Uint8ClampedArray(photo);
    repaintPhoto(pixels, map, '#123a7a', false);
    const at = (x: number, y: number) => [...pixels.slice((y * size + x) * 4, (y * size + x) * 4 + 3)];
    const [r, , b] = at(20, 20);
    expect(b!).toBeGreaterThan(r! * 2);
    expect(Math.min(...at(58, 20))).toBeGreaterThan(200);
    expect(at(20, 55)).toEqual([30, 30, 30]);
  });
});

describe('tuned car storage', () => {
  const KEY = 'car_wash_tuned_car_v1';
  let stored: Map<string, string>;
  const load = async () => {
    vi.resetModules();
    return import('@/lib/tuned-car-storage');
  };

  beforeEach(() => {
    stored = new Map();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => stored.set(key, value),
      },
      addEventListener: () => {},
    });
    return () => vi.unstubAllGlobals();
  });

  it('remembers the car for the next visit', async () => {
    const first = await load();
    first.updateTunedCar({
      car: { ...DEFAULT_TUNED_CAR, spoiler: 'wing' },
      widgetSubject: 'tuned',
    });
    const second = await load();
    expect(second.getClientTunedCarState()).toMatchObject({
      car: { spoiler: 'wing' },
      widgetSubject: 'tuned',
    });
  });

  it('starts over when the stored data is damaged', async () => {
    stored.set(KEY, '{"car":{"baseId":"boat"}}');
    const storage = await load();
    expect(storage.getClientTunedCarState().car).toEqual(DEFAULT_TUNED_CAR);
  });

  it('rejects a picture that is not a PNG and keeps the car', async () => {
    const storage = await load();
    const before = storage.getClientTunedCarState();
    expect(storage.updateTunedCar({ snapshot: 'https://example.com/a.png' })).toBe(before);
  });
});
