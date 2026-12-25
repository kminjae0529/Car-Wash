import { describe, expect, it } from 'vitest';
import { createPartDirtResult } from '@/lib/dirt-analyzer';
import {
  combinePhotoDirt,
  measureLightCast,
  measurePhotoDirt,
  withoutPhotoDirt,
  type LightCast,
} from '@/lib/photo-dirt';
import type { PartDirtLevels } from '@/types/wash';

type Rgb = readonly [number, number, number];
const DUST: Rgb = [170, 151, 122];
const SIZE = 100;
const BOUNDS = { minX: 0, maxX: SIZE, minY: 0, maxY: SIZE };

/** A car with painted panels, and dark glass and trim on every second row */
function drawCar(paint: Rgb, dustAt: (down: number) => number, light: LightCast = [1, 1, 1]) {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    const base: Rgb = y % 2 === 0 ? paint : [42, 42, 43];
    const dust = dustAt(y / SIZE);
    for (let x = 0; x < SIZE; x += 1) {
      const i = (y * SIZE + x) * 4;
      for (let c = 0; c < 3; c += 1) {
        data[i + c] = (base[c]! * (1 - dust) + DUST[c]! * dust) * light[c]!;
      }
      data[i + 3] = 255;
    }
  }
  return { data, width: SIZE, height: SIZE };
}

const score = (levels: PartDirtLevels) => createPartDirtResult(levels).overallDirtScore;
const PAINTS: Record<string, Rgb> = {
  white: [232, 232, 234],
  black: [38, 38, 40],
  silver: [172, 174, 176],
  red: [178, 36, 44],
  blue: [40, 74, 140],
  gold: [168, 155, 134],
};

describe('measurePhotoDirt', () => {
  it.each(Object.entries(PAINTS))('a clean %s car is clean and a dusty one is not', (_, paint) => {
    const clean = score(measurePhotoDirt(drawCar(paint, () => 0), BOUNDS));
    const half = score(measurePhotoDirt(drawCar(paint, () => 0.2), BOUNDS));
    const full = score(measurePhotoDirt(drawCar(paint, () => 0.45), BOUNDS));
    expect(clean).toBeLessThanOrEqual(15);
    expect(half).toBeGreaterThan(clean + 10);
    expect(full).toBeGreaterThan(half + 10);
  });

  it('reports thick mud that covers every dark part', () => {
    expect(score(measurePhotoDirt(drawCar(PAINTS.black!, () => 0.95), BOUNDS))).toBeGreaterThan(80);
  });

  it('puts splashed mud on the lower parts', () => {
    const levels = measurePhotoDirt(
      drawCar(PAINTS.white!, (down) => (down > 0.6 ? 0.4 : 0)),
      BOUNDS,
    );
    expect(levels.wheel).toBeGreaterThan(levels.glass + 20);
    expect(levels.door).toBeGreaterThan(levels.roof + 20);
  });

  it('ignores everything outside the cut-out car', () => {
    const car = drawCar(PAINTS.white!, () => 0);
    for (let i = 0; i < car.data.length / 2; i += 4) car.data.set([140, 112, 82, 0], i);
    expect(score(measurePhotoDirt(car, BOUNDS))).toBeLessThanOrEqual(5);
  });

  it('does not take evening light for dust', () => {
    const light: LightCast = [1, 0.92, 0.83];
    const clean = drawCar(PAINTS.white!, () => 0, light);
    const road = new Uint8ClampedArray(400);
    for (let i = 0; i < 400; i += 4) road.set([120 * light[0], 120 * light[1], 120 * light[2], 255], i);
    expect(score(measurePhotoDirt(clean, BOUNDS))).toBeGreaterThan(25);
    const cast = measureLightCast(road, () => true);
    expect(score(measurePhotoDirt(clean, BOUNDS, cast))).toBeLessThanOrEqual(10);
  });

  it('does not correct the light when there is no grey ground to compare with', () => {
    const soil = new Uint8ClampedArray(400);
    for (let i = 0; i < 400; i += 4) soil.set([140, 112, 82, 255], i);
    expect(measureLightCast(soil, () => true)).toEqual([1, 1, 1]);
  });
});

const levels = (value: number): PartDirtLevels => ({
  hood: value,
  wheel: value,
  tire: value,
  door: value,
  glass: value,
  bumper: value,
  roof: value,
});

describe('dirt of the user photos', () => {
  it('keeps dirt that only some of the photos show', () => {
    expect(combinePhotoDirt([])).toBeNull();
    expect(combinePhotoDirt([levels(0), levels(80), levels(10), levels(60)])?.door).toBe(70);
  });

  it('draws only the dirt that the photo does not show yet', () => {
    const dirt = createPartDirtResult(levels(60));
    expect(withoutPhotoDirt(dirt, undefined)).toBe(dirt);
    expect(withoutPhotoDirt(dirt, levels(60)).overallDirtScore).toBe(0);
    expect(withoutPhotoDirt(dirt, levels(20)).partDirt?.door).toBe(40);
    expect(withoutPhotoDirt(createPartDirtResult(levels(0)), levels(60)).overallDirtScore).toBe(0);
  });
});
