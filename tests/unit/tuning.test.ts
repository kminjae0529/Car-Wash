import { existsSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyTuningOption,
  DEFAULT_TUNED_CAR,
  isTuningGroupAvailable,
  randomizeTuning,
  TUNING_CATEGORIES,
} from '@/data/tuning-options';
import { TUNING_BODIES } from '@/lib/tuning-bodies';
import { getDecalHex } from '@/lib/tuning-paint';
import { createWheelShapes, type WheelDesign } from '@/lib/tuning-wheels';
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

  it('has no roof wrap for the open sports car', () => {
    expect(isTuningGroupAvailable(DEFAULT_TUNED_CAR, 'roof')).toBe(true);
    expect(
      isTuningGroupAvailable({ ...DEFAULT_TUNED_CAR, baseId: 'sports' }, 'roof'),
    ).toBe(false);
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
      const { rim, tire } = createWheelShapes(design);
      rim.computeBoundingSphere();
      rim.computeBoundingBox();
      tire.computeBoundingBox();
      expect(tire.boundingBox!.max.x).toBeCloseTo(1, 1);
      expect(rim.boundingBox!.max.x).toBeLessThan(0.85);
      expect(rim.boundingBox!.max.z).toBeLessThan(0.36);
      expect(Number.isFinite(rim.boundingSphere!.radius)).toBe(true);
    }
  });

  it('keeps stripes visible on dark and bright paint', () => {
    expect(getDecalHex('#111317')).toBe('#f4f5f7');
    expect(getDecalHex('#f3f4f6')).toBe('#15171b');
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
