import { createPartDirtResult, getPartDirtLevels } from '@/lib/dirt-analyzer';
import type { PixelBounds } from '@/lib/video-turntable';
import { CAR_PART_IDS, type DirtAnalysisResult, type PartDirtLevels } from '@/types/wash';

/** Multipliers that turn a grey surface of the photo back to grey */
export type LightCast = readonly [red: number, green: number, blue: number];

const NO_CAST: LightCast = [1, 1, 1];
const MAX_CAST = 1.2;

/** Dust and dried mud lose this share of brightness from green to blue */
const EARTH_TINT = 0.17;

const SAMPLE_WIDTH = 320;

/** Share of earth color on dark parts (glass, tires, trim) -> dirt score */
const SCORE_BY_EARTH: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0.08, 0],
  [0.18, 10],
  [0.33, 25],
  [0.5, 50],
  [0.64, 75],
  [0.74, 100],
];

function toScore(earth: number): number {
  for (let i = 1; i < SCORE_BY_EARTH.length; i += 1) {
    const [x1, y1] = SCORE_BY_EARTH[i]!;
    const [x0, y0] = SCORE_BY_EARTH[i - 1]!;
    if (earth <= x1) return y0 + ((earth - x0) / (x1 - x0)) * (y1 - y0);
  }
  return 100;
}

const median = (values: number[]): number =>
  values.sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 1;

/**
 * Evening sun or indoor light tints the whole photo, which would look like dust.
 * The grey surfaces around the car (road, wall, floor) show how strong that tint is.
 */
export function measureLightCast(
  pixels: Uint8ClampedArray,
  isSurroundings: (pixelIndex: number) => boolean,
): LightCast {
  const redRatio: number[] = [];
  const blueRatio: number[] = [];
  const total = pixels.length / 4;
  for (let i = 0; i < total; i += 1) {
    if (!isSurroundings(i)) continue;
    const r = pixels[i * 4]!;
    const g = pixels[i * 4 + 1]!;
    const b = pixels[i * 4 + 2]!;
    const max = Math.max(r, g, b);
    if (max < 40 || max > 240 || max - Math.min(r, g, b) > max * 0.2) continue;
    redRatio.push(g / Math.max(1, r));
    blueRatio.push(g / Math.max(1, b));
  }
  if (redRatio.length < total * 0.03) return NO_CAST;
  const limit = (value: number) => Math.min(MAX_CAST, Math.max(1 / MAX_CAST, value));
  return [limit(median(redRatio)), 1, limit(median(blueRatio))];
}

/** 0 for clean black, white, grey, red or blue; 1 for a surface covered with dust or mud */
function earthAt(r: number, g: number, b: number): number {
  const yellowness = g - b - 0.6 * Math.max(0, r - g - (g - b));
  return Math.min(1, Math.max(0, yellowness / Math.max(20, r) / EARTH_TINT));
}

interface Average {
  sum: number;
  count: number;
}

/**
 * Reads the dirt of each part from a photo without its background. Glass, tires and dark trim are
 * nearly colorless on every car, so dirt is measured there and the paint color does not matter.
 */
export function measurePhotoDirt(
  car: { data: Uint8ClampedArray; width: number; height: number },
  bounds: PixelBounds,
  [castR, castG, castB]: LightCast = NO_CAST,
): PartDirtLevels {
  const { data, width } = car;
  const carWidth = bounds.maxX - bounds.minX;
  const carHeight = Math.max(1, bounds.maxY - bounds.minY);
  const step = Math.max(1, Math.floor(carWidth / SAMPLE_WIDTH));
  const whole: Average = { sum: 0, count: 0 };
  const bright: Average = { sum: 0, count: 0 };
  const areas = {
    top: { sum: 0, count: 0 },
    windows: { sum: 0, count: 0 },
    body: { sum: 0, count: 0 },
    lowerSide: { sum: 0, count: 0 },
    ground: { sum: 0, count: 0 },
  };
  const add = (target: Average, value: number) => {
    target.sum += value;
    target.count += 1;
  };
  for (let y = Math.floor(bounds.minY); y < bounds.maxY; y += step) {
    const down = (y - bounds.minY) / carHeight;
    for (let x = Math.floor(bounds.minX); x < bounds.maxX; x += step) {
      const i = (y * width + x) * 4;
      if ((data[i + 3] ?? 0) < 200) continue;
      const r = Math.min(255, data[i]! * castR);
      const g = Math.min(255, data[i + 1]! * castG);
      const b = Math.min(255, data[i + 2]! * castB);
      const max = Math.max(r, g, b);
      if (max <= 25) continue;
      const earth = earthAt(r, g, b);
      if (max >= 110) {
        add(bright, earth);
        continue;
      }
      add(whole, earth);
      if (down < 0.22) add(areas.top, earth);
      if (down >= 0.08 && down < 0.42) add(areas.windows, earth);
      if (down >= 0.3 && down < 0.65) add(areas.body, earth);
      if (down >= 0.55 && down < 0.85) add(areas.lowerSide, earth);
      if (down >= 0.7) add(areas.ground, earth);
    }
  }
  const mean = ({ sum, count }: Average) => (count > 0 ? sum / count : 0);
  // Thick mud turns dark parts bright as well: with few dark parts left, the whole car counts
  const darkShare = whole.count / Math.max(1, whole.count + bright.count);
  const trustDark = Math.min(1, darkShare / 0.12);
  // Gold, beige or brown paint: bright panels look like earth while dark parts do not
  const paintShare = Math.max(0, mean(bright) - mean(whole)) * 0.6 * trustDark;
  const overall = mean(whole) * trustDark + mean(bright) * (1 - trustDark);
  const scoreOf = (area: Average): number => {
    const trust = 0.6 * Math.min(1, area.count / Math.max(1, whole.count * 0.08));
    const earth = mean(area) * trust + overall * (1 - trust) - paintShare;
    return Math.round(toScore(earth));
  };
  return {
    hood: scoreOf(areas.body),
    roof: scoreOf(areas.top),
    glass: scoreOf(areas.windows),
    door: scoreOf(areas.lowerSide),
    bumper: scoreOf(areas.lowerSide),
    wheel: scoreOf(areas.ground),
    tire: scoreOf(areas.ground),
  };
}

/** Several photos of one car: each part counts as dirty as the photos that show it dirtiest */
export function combinePhotoDirt(photos: readonly PartDirtLevels[]): PartDirtLevels | null {
  if (photos.length === 0) return null;
  const strongest = Math.ceil(photos.length / 2);
  const combine = (values: number[]) => {
    const top = values.sort((a, b) => b - a).slice(0, strongest);
    return Math.round(top.reduce((sum, value) => sum + value, 0) / top.length);
  };
  const result = { ...photos[0]! };
  for (const part of CAR_PART_IDS) result[part] = combine(photos.map((photo) => photo[part]));
  return result;
}

/** Dirt still to be drawn on a photo that already shows some of it */
export function withoutPhotoDirt(
  dirt: DirtAnalysisResult,
  inPhoto: PartDirtLevels | undefined,
): DirtAnalysisResult {
  if (!inPhoto) return dirt;
  const levels = getPartDirtLevels(dirt);
  const left = { ...levels };
  for (const part of CAR_PART_IDS) left[part] = Math.max(0, levels[part] - inPhoto[part]);
  return createPartDirtResult(left, undefined, dirt.analyzedAt);
}
