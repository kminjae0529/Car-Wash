/**
 * Photorealistic automotive body-paint-only pixel recolorer.
 * Automatically detects the OEM vehicle's base paint profile (white, silver-grey,
 * dark-grey, dark-black, or chromatic/colored) using cabin-excluded body sampling
 * and optional model-level canonical profile sharing, preserves anti-aliased edges
 * and soft ground shadows, protects cabin glass, rubber tires, alloy wheels,
 * lower cladding, headlights/DRLs, window chrome, grilles, and colored lights/emblems,
 * and applies continuous clearcoat / metallic (`accentHex`) / diffuse matte tone-mapping.
 */

import { VEHICLE_PHOTO_PAINT } from '@/data/vehicle-photo-paint';

export type BasePaintType = 'white-silver' | 'dark-black' | 'chromatic';

export type BasePaintSubType =
  | 'white'
  | 'silver-grey'
  | 'dark-grey'
  | 'dark-black'
  | 'chromatic';

export interface BasePaintProfile {
  type: BasePaintType;
  subType?: BasePaintSubType;
  medianBodyLum: number;
  p15BodyLum: number;
  p75BodyLum?: number;
  p85BodyLum: number;
  dominantHueDeg: number | null;
  dominantSat: number;
  medianChromaDelta?: number;
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
}

export interface RecolorDecisionOptions {
  isMatte?: boolean;
  canonicalProfileKey?: string;
  accentHex?: string;
}

export interface ApplyBodyPaintRecolorOptions {
  isMatte?: boolean;
  accentHex?: string;
  baseProfile?: BasePaintProfile;
}

export interface RecolorImageOptions {
  isMatte?: boolean;
  accentHex?: string;
  canonicalProfileKey?: string;
  maxDimension?: number;
}

interface SourceMaskEntry {
  width: number;
  height: number;
  rawRgba: Uint8ClampedArray;
  lumMap: Float32Array;
  smoothMask: Float32Array;
  profile: BasePaintProfile;
}

const MAX_URL_CACHE_ENTRIES = 24;
const MAX_CANVAS_CACHE_ENTRIES = 72;
const MAX_SOURCE_MASK_ENTRIES = 24;
const MAX_PROFILE_CACHE_ENTRIES = 240;

const recolorCache = new Map<string, string>();
const canvasRecolorCache = new Map<string, HTMLCanvasElement>();
const sourceMaskCache = new Map<string, SourceMaskEntry>();
const profileUrlCache = new Map<string, BasePaintProfile>();
const canonicalProfileCache = new Map<
  string,
  Omit<BasePaintProfile, 'bounds'>
>();

function lruGet<V>(cache: Map<string, V>, key: string): V | undefined {
  const value = cache.get(key);
  if (value !== undefined) {
    cache.delete(key);
    cache.set(key, value);
  }
  return value;
}

function releaseCanvasBackingStore(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

function lruSet<V>(
  cache: Map<string, V>,
  key: string,
  value: V,
  maxEntries: number,
  onEvict?: (evicted: V) => void,
): void {
  if (cache.has(key)) {
    const existing = cache.get(key);
    cache.delete(key);
    if (existing !== undefined && existing !== value) {
      onEvict?.(existing);
    }
  } else if (cache.size >= maxEntries) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      const oldestValue = cache.get(oldestKey);
      cache.delete(oldestKey);
      if (oldestValue !== undefined) {
        onEvict?.(oldestValue);
      }
    }
  }
  cache.set(key, value);
}

export function clearRecolorCaches(): void {
  for (const canvas of canvasRecolorCache.values()) {
    releaseCanvasBackingStore(canvas);
  }
  recolorCache.clear();
  canvasRecolorCache.clear();
  sourceMaskCache.clear();
  profileUrlCache.clear();
  canonicalProfileCache.clear();
}

export function getCanonicalBaseProfile(
  key: string,
): Omit<BasePaintProfile, 'bounds'> | undefined {
  return lruGet(canonicalProfileCache, key);
}

// Windows reflect a sky of the same hue as the paint, so matching by hue would paint the glass
const SKY_REFLECTING_VEHICLE_IDS = new Set(['kia-k7']);

/**
 * Colored bodies with strong reflections or dark shading can be detected as neutral, which
 * leaves the original color showing through. The paint measured per vehicle corrects that.
 */
function getMeasuredChromaticPaint(
  vehicleId: string,
  profile: BasePaintProfile | Omit<BasePaintProfile, 'bounds'>,
): Partial<BasePaintProfile> {
  const paint = VEHICLE_PHOTO_PAINT[vehicleId];
  if (
    !paint ||
    profile.type === 'chromatic' ||
    SKY_REFLECTING_VEHICLE_IDS.has(vehicleId)
  ) {
    return {};
  }
  const [r, g, b] = parseHexRgb(paint.hex);
  const { sat, hueDeg } = rgbToHsvInfo(r, g, b);
  if (sat < 0.32 || Math.max(r, g, b) - Math.min(r, g, b) < 28) return {};
  return {
    type: 'chromatic',
    subType: 'chromatic',
    dominantHueDeg: hueDeg,
    dominantSat: sat,
  };
}

export function setCanonicalBaseProfile(
  key: string,
  profile: BasePaintProfile | Omit<BasePaintProfile, 'bounds'>,
): void {
  const canonical: Omit<BasePaintProfile, 'bounds'> = {
    type: profile.type,
    subType: profile.subType,
    medianBodyLum: profile.medianBodyLum,
    p15BodyLum: profile.p15BodyLum,
    p75BodyLum: profile.p75BodyLum,
    p85BodyLum: profile.p85BodyLum,
    dominantHueDeg: profile.dominantHueDeg,
    dominantSat: profile.dominantSat,
    medianChromaDelta: profile.medianChromaDelta,
    ...getMeasuredChromaticPaint(key, profile),
  };
  lruSet(canonicalProfileCache, key, canonical, MAX_PROFILE_CACHE_ENTRIES);
}

export function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) {
    return [241, 245, 249];
  }
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return [241, 245, 249];
  }
  return [r, g, b];
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function rgbToHsvInfo(
  r: number,
  g: number,
  b: number,
): { lum: number; sat: number; hueDeg: number } {
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const delta = maxC - minC;
  const sat = maxC === 0 ? 0 : delta / maxC;

  let hueDeg = 0;
  if (delta > 0) {
    if (maxC === r) {
      hueDeg = 60 * (((g - b) / delta) % 6);
    } else if (maxC === g) {
      hueDeg = 60 * ((b - r) / delta + 2);
    } else {
      hueDeg = 60 * ((r - g) / delta + 4);
    }
    if (hueDeg < 0) {
      hueDeg += 360;
    }
  }
  return { lum, sat, hueDeg };
}

function circularHueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return Math.min(diff, 360 - diff);
}

export function inferBasePaintSubType(
  profile: Omit<BasePaintProfile, 'bounds'> | BasePaintProfile,
): BasePaintSubType {
  if (profile.subType) {
    return profile.subType;
  }
  if (profile.type === 'chromatic') {
    return 'chromatic';
  }
  const p75 =
    profile.p75BodyLum ?? (profile.medianBodyLum + profile.p85BodyLum) * 0.5;
  if (profile.medianBodyLum >= 0.65 && profile.p85BodyLum >= 0.8) {
    return 'white';
  }
  if (
    profile.type === 'white-silver' ||
    (profile.medianBodyLum >= 0.32 && p75 >= 0.42)
  ) {
    return 'silver-grey';
  }
  if (profile.medianBodyLum >= 0.18 || profile.p85BodyLum >= 0.4) {
    return 'dark-grey';
  }
  return 'dark-black';
}

export function computeForegroundBounds(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): BasePaintProfile['bounds'] {
  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;

  const stride = Math.max(1, Math.floor(Math.max(width, height) / 360));
  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const a = rgba[(y * width + x) * 4 + 3] ?? 0;
      if (a >= 200) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    maxX = Math.max(1, width - 1);
    minY = 0;
    maxY = Math.max(1, height - 1);
  }

  return { minX, maxX, minY, maxY };
}

/**
 * Samples opaque foreground pixels in the body-only band (`relY 0.38..0.74`,
 * falling back to `0.16..0.80` on tiny buffers) to classify OEM paint without
 * sky/windshield false-chromatic misclassification.
 */
export function detectBasePaintProfile(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): BasePaintProfile {
  const bounds = computeForegroundBounds(rgba, width, height);
  const { minX, maxX, minY, maxY } = bounds;
  const boxW = Math.max(1, maxX - minX);
  const boxH = Math.max(1, maxY - minY);
  const stride = Math.max(1, Math.floor(Math.max(width, height) / 360));

  const sampleBand = (
    yMinRel: number,
    yMaxRel: number,
    xMinRel: number,
    xMaxRel: number,
  ) => {
    const lumBins = new Uint32Array(64);
    const allDeltaBins = new Uint32Array(256);
    const litDeltaBins = new Uint32Array(256);
    const hueWeightBins = new Float64Array(36);
    let sampleCount = 0;
    let litCount = 0;
    let chromaticCount = 0;
    let chromaticSatSum = 0;
    let allSatSum = 0;

    for (let y = minY; y <= maxY; y += stride) {
      const relY = (y - minY) / boxH;
      if (relY < yMinRel || relY > yMaxRel) continue;
      for (let x = minX; x <= maxX; x += stride) {
        const relX = (x - minX) / boxW;
        if (relX < xMinRel || relX > xMaxRel) continue;

        const o = (y * width + x) * 4;
        const a = rgba[o + 3] ?? 0;
        if (a < 220) continue;

        const r = rgba[o] ?? 0;
        const g = rgba[o + 1] ?? 0;
        const b = rgba[o + 2] ?? 0;
        const chromaDelta = Math.max(r, g, b) - Math.min(r, g, b);
        const { lum, sat, hueDeg } = rgbToHsvInfo(r, g, b);

        sampleCount += 1;
        allSatSum += sat;
        const lumBin = clamp(Math.floor(lum * 63.99), 0, 63);
        lumBins[lumBin] = (lumBins[lumBin] ?? 0) + 1;
        const dBin = clamp(Math.round(chromaDelta), 0, 255);
        allDeltaBins[dBin] = (allDeltaBins[dBin] ?? 0) + 1;

        if (lum >= 0.12) {
          litCount += 1;
          litDeltaBins[dBin] = (litDeltaBins[dBin] ?? 0) + 1;
          if (sat >= 0.24 && chromaDelta >= 32) {
            chromaticCount += 1;
            chromaticSatSum += sat;
            const hBin = Math.floor(hueDeg / 10) % 36;
            hueWeightBins[hBin] = (hueWeightBins[hBin] ?? 0) + sat;
          }
        }
      }
    }

    return {
      lumBins,
      allDeltaBins,
      litDeltaBins,
      hueWeightBins,
      sampleCount,
      litCount,
      chromaticCount,
      chromaticSatSum,
      allSatSum,
    };
  };

  let stats = sampleBand(0.38, 0.74, 0.08, 0.92);
  if (stats.sampleCount < 40) {
    stats = sampleBand(0.16, 0.8, 0.06, 0.94);
  }

  const percentileLum = (p: number): number => {
    if (stats.sampleCount === 0) return 0.5;
    const target = stats.sampleCount * p;
    let acc = 0;
    for (let i = 0; i < 64; i += 1) {
      acc += stats.lumBins[i] ?? 0;
      if (acc >= target) {
        return (i + 0.5) / 64;
      }
    }
    return 0.95;
  };

  const percentileDelta = (bins: Uint32Array, count: number, p: number): number => {
    if (count === 0) return 0;
    const target = count * p;
    let acc = 0;
    for (let i = 0; i < 256; i += 1) {
      acc += bins[i] ?? 0;
      if (acc >= target) {
        return i;
      }
    }
    return 0;
  };

  const p15BodyLum = percentileLum(0.15);
  const medianBodyLum = percentileLum(0.5);
  const p75BodyLum = percentileLum(0.75);
  const p85BodyLum = percentileLum(0.85);
  const medianChromaDelta = percentileDelta(
    stats.allDeltaBins,
    stats.sampleCount,
    0.5,
  );
  const litMedianDelta = percentileDelta(stats.litDeltaBins, stats.litCount, 0.5);

  const allChromaticRatio =
    stats.sampleCount > 0 ? stats.chromaticCount / stats.sampleCount : 0;
  const litChromaticRatio =
    stats.litCount > 0 ? stats.chromaticCount / stats.litCount : 0;

  let totalHueWeight = 0;
  let bestBin = 0;
  let bestWeight = -1;
  for (let i = 0; i < 36; i += 1) {
    const w = stats.hueWeightBins[i] ?? 0;
    totalHueWeight += w;
    if (w > bestWeight) {
      bestWeight = w;
      bestBin = i;
    }
  }

  let peakClusterWeight = 0;
  for (let d = -2; d <= 2; d += 1) {
    const idx = (bestBin + d + 36) % 36;
    peakClusterWeight += stats.hueWeightBins[idx] ?? 0;
  }
  const peakHueShare =
    totalHueWeight > 0 ? peakClusterWeight / totalHueWeight : 0;

  let dominantHueDeg: number | null = null;
  if (
    stats.chromaticCount > 0 &&
    allChromaticRatio >= 0.3 &&
    litChromaticRatio >= 0.55 &&
    litMedianDelta >= 42 &&
    peakHueShare >= 0.7
  ) {
    let sinAcc = 0;
    let cosAcc = 0;
    for (let d = -1; d <= 1; d += 1) {
      const idx = (bestBin + d + 36) % 36;
      const w = stats.hueWeightBins[idx] ?? 0;
      const rad = ((idx * 10 + 5) * Math.PI) / 180;
      sinAcc += Math.sin(rad) * w;
      cosAcc += Math.cos(rad) * w;
    }
    let avgDeg = (Math.atan2(sinAcc, cosAcc) * 180) / Math.PI;
    if (avgDeg < 0) avgDeg += 360;
    dominantHueDeg = avgDeg;
  }

  let type: BasePaintType;
  let subType: BasePaintSubType;
  if (dominantHueDeg !== null) {
    type = 'chromatic';
    subType = 'chromatic';
  } else if (medianBodyLum >= 0.65 && p85BodyLum >= 0.8) {
    type = 'white-silver';
    subType = 'white';
  } else if (medianBodyLum >= 0.32 && p75BodyLum >= 0.42) {
    type = 'white-silver';
    subType = 'silver-grey';
  } else if (medianBodyLum >= 0.18 || p85BodyLum >= 0.4) {
    type = 'dark-black';
    subType = 'dark-grey';
  } else {
    type = 'dark-black';
    subType = 'dark-black';
  }

  const dominantSat =
    type === 'chromatic' && stats.chromaticCount > 0
      ? stats.chromaticSatSum / stats.chromaticCount
      : stats.sampleCount > 0
        ? stats.allSatSum / stats.sampleCount
        : 0;

  return {
    type,
    subType,
    medianBodyLum,
    p15BodyLum,
    p75BodyLum,
    p85BodyLum,
    dominantHueDeg,
    dominantSat,
    medianChromaDelta,
    bounds,
  };
}

/** Clears marked pixels whose surrounding square of `radius` is less than 20% marked */
function keepWheelSizedClusters(
  marked: Uint8Array,
  width: number,
  height: number,
  radius: number,
): void {
  const stride = width + 1;
  const sums = new Uint32Array(stride * (height + 1));
  for (let y = 0; y < height; y += 1) {
    let row = 0;
    for (let x = 0; x < width; x += 1) {
      row += marked[y * width + x] ?? 0;
      sums[(y + 1) * stride + x + 1] = (sums[y * stride + x + 1] ?? 0) + row;
    }
  }
  const minCount = (2 * radius + 1) ** 2 * 0.2;
  for (let y = 0; y < height; y += 1) {
    const top = Math.max(0, y - radius) * stride;
    const bottom = Math.min(height, y + radius + 1) * stride;
    for (let x = 0; x < width; x += 1) {
      if (marked[y * width + x] !== 1) continue;
      const left = Math.max(0, x - radius);
      const right = Math.min(width, x + radius + 1);
      const count =
        (sums[bottom + right] ?? 0) -
        (sums[top + right] ?? 0) -
        (sums[bottom + left] ?? 0) +
        (sums[top + left] ?? 0);
      if (count < minCount) marked[y * width + x] = 0;
    }
  }
}

function computeBodyPaintMask(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  profile: BasePaintProfile,
): { lumMap: Float32Array; smoothMask: Float32Array } {
  const { minX, maxX, minY, maxY } = profile.bounds;
  const boxW = Math.max(1, maxX - minX);
  const boxH = Math.max(1, maxY - minY);
  const subType = inferBasePaintSubType(profile);

  const total = width * height;
  const lumMap = new Float32Array(total);
  const isDarkRubber = new Uint8Array(total);
  const isRimPixel = new Uint8Array(total);

  for (let i = 0; i < total; i += 1) {
    const o = i * 4;
    const alpha = rgba[o + 3] ?? 0;
    if (alpha < 120) {
      lumMap[i] = -1;
      continue;
    }
    const r = rgba[o] ?? 0;
    const g = rgba[o + 1] ?? 0;
    const b = rgba[o + 2] ?? 0;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    lumMap[i] = lum;
    if (alpha >= 180 && lum < 0.18 && sat < 0.16) {
      isDarkRubber[i] = 1;
    }
  }

  // Cardinal search radii for enclosed alloy wheel rims (supports 17" to 22" wheels)
  const rimSpanX = clamp(Math.floor(boxW * 0.068), 6, 52);
  const rimSpanY = clamp(Math.floor(boxH * 0.13), 6, 44);
  const rimBandStartY = Math.max(0, Math.floor(minY + boxH * 0.48));
  const rimBandEndY = Math.min(height - 1, Math.ceil(minY + boxH * 0.96));

  // On a dark body every faint reflection is surrounded by dark pixels, so only bright
  // spokes that fill a wheel-sized area count as a rim there
  const isDarkBody = subType === 'dark-black' || subType === 'dark-grey';
  const minRimLum = isDarkBody ? 0.3 : 0.15;

  for (let y = rimBandStartY; y <= rimBandEndY; y += 1) {
    const relY = (y - minY) / boxH;
    for (let x = minX; x <= maxX; x += 1) {
      const idx = y * width + x;
      const lum = lumMap[idx] ?? -1;
      if (lum < minRimLum) continue;
      const o = idx * 4;
      const r = rgba[o] ?? 0;
      const g = rgba[o + 1] ?? 0;
      const b = rgba[o + 2] ?? 0;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
      if (sat >= 0.19) continue;

      let darkLeft = false;
      let darkRight = false;
      let darkTop = false;
      let darkBottom = false;

      for (let dx = 3; dx <= rimSpanX; dx += 3) {
        if (
          !darkLeft &&
          x - dx >= 0 &&
          isDarkRubber[y * width + (x - dx)] === 1
        ) {
          darkLeft = true;
        }
        if (
          !darkRight &&
          x + dx < width &&
          isDarkRubber[y * width + (x + dx)] === 1
        ) {
          darkRight = true;
        }
      }
      if (darkLeft && darkRight) {
        for (let dy = 3; dy <= rimSpanY; dy += 3) {
          if (
            !darkTop &&
            y - dy >= 0 &&
            isDarkRubber[(y - dy) * width + x] === 1
          ) {
            darkTop = true;
          }
          if (
            !darkBottom &&
            y + dy < height &&
            isDarkRubber[(y + dy) * width + x] === 1
          ) {
            darkBottom = true;
          }
        }
      }
      if (darkLeft && darkRight && darkTop && (darkBottom || relY >= 0.7)) {
        isRimPixel[idx] = 1;
      }
    }
  }

  if (isDarkBody) {
    keepWheelSizedClusters(isRimPixel, width, height, Math.round(boxH * 0.085));
  }

  // Dilate detected alloy rim mask by 2px so high-saturation paints never bleed onto wheel lips
  const rimDilated = new Uint8Array(isRimPixel);
  for (let y = rimBandStartY + 2; y <= rimBandEndY - 2; y += 1) {
    for (let x = minX + 2; x <= maxX - 2; x += 1) {
      if (isRimPixel[y * width + x] !== 1) continue;
      for (let dy = -2; dy <= 2; dy += 1) {
        const row = (y + dy) * width;
        for (let dx = -2; dx <= 2; dx += 1) {
          rimDilated[row + x + dx] = 1;
        }
      }
    }
  }

  // Covers the full tire width on dark bodies, where rubber and paint are equally dark
  const tireExpandRadius = isDarkBody
    ? clamp(Math.floor(boxH * 0.07), 4, 44)
    : clamp(Math.floor(boxH * 0.045), 4, 18);
  const tireProbeStep = Math.max(2, Math.floor(tireExpandRadius / 3));

  // Pass 1: Compute per-pixel raw paint mask
  const rawPaintMask = new Float32Array(total);

  for (let y = 0; y < height; y += 1) {
    const relY = (y - minY) / boxH;
    for (let x = 0; x < width; x += 1) {
      const idx = y * width + x;
      const lum = lumMap[idx] ?? -1;
      if (lum < 0) continue;

      if (rimDilated[idx] === 1) continue;

      const o = idx * 4;
      const alpha = rgba[o + 3] ?? 0;
      const alphaWeight = smoothstep(140, 235, alpha);
      if (alphaWeight <= 0.01) continue;

      const r = rgba[o] ?? 0;
      const g = rgba[o + 1] ?? 0;
      const b = rgba[o + 2] ?? 0;
      const chromaDelta = Math.max(r, g, b) - Math.min(r, g, b);
      const { sat, hueDeg } = rgbToHsvInfo(r, g, b);
      const relX = (x - minX) / boxW;

      // 1) Base-profile-aware luminance inclusion + SUV lower cladding protection
      let lumWeight = 1;
      if (subType === 'white' || subType === 'silver-grey') {
        let lowEdge = clamp(profile.p15BodyLum * 0.36, 0.12, 0.22);
        let highEdge = clamp(profile.p15BodyLum * 0.65, 0.24, 0.36);
        if (relY >= 0.68) {
          lowEdge = Math.max(lowEdge, 0.18);
          highEdge = Math.max(highEdge, 0.3);
        }
        lumWeight = smoothstep(lowEdge, highEdge, lum);
      } else if (profile.type === 'chromatic') {
        const matchesHue =
          profile.dominantHueDeg !== null &&
          sat >= 0.16 &&
          circularHueDistance(hueDeg, profile.dominantHueDeg) <= 48;
        const isSpecularHighlight = lum >= 0.58 && sat < 0.22;
        lumWeight = matchesHue
          ? smoothstep(0.02, 0.08, lum)
          : isSpecularHighlight
            ? 1
            : profile.medianBodyLum < 0.25
              ? smoothstep(0.08, 0.22, lum)
              : smoothstep(0.24, 0.42, lum);
      } else {
        lumWeight =
          subType === 'dark-black'
            ? smoothstep(0.008, 0.034, lum)
            : smoothstep(0.02, 0.06, lum);
      }
      if (lumWeight <= 0.01) continue;

      // 2) Chroma / colored-part preservation with chromaDelta gating
      let chromaWeight = 1;
      if (profile.type === 'chromatic' && profile.dominantHueDeg !== null) {
        const hueDist = circularHueDistance(hueDeg, profile.dominantHueDeg);
        if (sat >= 0.2 && chromaDelta >= 28 && hueDist > 48) {
          chromaWeight = 1 - smoothstep(0.2, 0.36, sat);
        }
      } else if (subType === 'dark-grey' || subType === 'dark-black') {
        const isRedTail = r - g >= 24 && r - b >= 34 && sat >= 0.35;
        const isAmberSignal =
          hueDeg >= 14 && hueDeg <= 52 && chromaDelta >= 44 && sat >= 0.52;
        const isCoolSkyReflection =
          hueDeg >= 180 && hueDeg <= 265 && sat < 0.52;
        if (isRedTail || isAmberSignal) {
          chromaWeight = Math.min(0.12, 1 - smoothstep(0.28, 0.5, sat));
        } else if (!isCoolSkyReflection && chromaDelta >= 36 && sat >= 0.28) {
          chromaWeight = 1 - smoothstep(0.28, 0.46, sat);
        }
      } else if (chromaDelta >= 22 && sat >= 0.16) {
        chromaWeight = 1 - smoothstep(0.16, 0.3, sat);
      }
      if (chromaWeight <= 0.01) continue;

      // 3) Unified cabin glass protection (relY 0.08..0.39, relX 0.15..0.85)
      let glassWeight = 1;
      if (relY >= 0.08 && relY <= 0.39 && relX >= 0.15 && relX <= 0.85) {
        const vertBand =
          smoothstep(0.08, 0.13, relY) * (1 - smoothstep(0.3, 0.39, relY));
        const horizBand =
          smoothstep(0.15, 0.23, relX) * (1 - smoothstep(0.77, 0.85, relX));
        const glassZone = vertBand * horizBand;
        if (glassZone > 0.01) {
          const matchesChromaticPaint =
            profile.type === 'chromatic' &&
            profile.dominantHueDeg !== null &&
            sat >= 0.16 &&
            circularHueDistance(hueDeg, profile.dominantHueDeg) <= 40;
          const isCoolGlass =
            chromaDelta >= 16 &&
            (b > r + 8 || g > r + 7) &&
            !matchesChromaticPaint;
          const isDarkOrPrivacyGlass =
            subType === 'white' || subType === 'silver-grey'
              ? lum < 0.5
              : profile.type === 'chromatic'
                ? (sat < 0.18 || chromaDelta < 18) && lum < 0.65
                : lum < 0.48 && (sat < 0.22 || chromaDelta < 18);
          const inInnerWindshield =
            relY >= 0.13 && relY <= 0.3 && relX >= 0.22 && relX <= 0.78;
          const isBrightWindshieldReflection =
            inInnerWindshield &&
            (subType === 'white' || subType === 'silver-grey') &&
            (lum < profile.medianBodyLum * 0.88 ||
              (lum > 0.62 && chromaDelta >= 12 && b > r + 6) ||
              (subType === 'silver-grey' &&
                profile.medianBodyLum < 0.62 &&
                lum > 0.66));

          if (isCoolGlass) {
            glassWeight = 1 - glassZone * 0.94;
          } else if (isBrightWindshieldReflection || isDarkOrPrivacyGlass) {
            glassWeight = 1 - glassZone * 0.92;
          }
        }
      }
      if (glassWeight <= 0.01) continue;

      // 4) Protect horizontal chrome grille bars, license plates, headlights/DRLs, and window chrome trim
      let grilleChromeWeight = 1;
      if (
        relY >= 0.36 &&
        relY <= 0.78 &&
        relX >= 0.08 &&
        relX <= 0.92 &&
        lum > 0.52 &&
        sat < 0.14
      ) {
        let darkAbove = false;
        let darkBelow = false;
        for (let dy = 1; dy <= 6; dy += 1) {
          if (
            !darkAbove &&
            y - dy >= 0 &&
            isDarkRubber[(y - dy) * width + x] === 1
          ) {
            darkAbove = true;
          }
          if (
            !darkBelow &&
            y + dy < height &&
            isDarkRubber[(y + dy) * width + x] === 1
          ) {
            darkBelow = true;
          }
        }
        if (darkAbove && darkBelow) {
          grilleChromeWeight = 0.06;
        } else if (lum > 0.82 && sat < 0.09 && relY >= 0.52 && relY <= 0.74) {
          let plateLeft = false;
          let plateRight = false;
          const plateSpan = clamp(Math.floor(boxW * 0.085), 10, 56);
          for (let dx = 4; dx <= plateSpan; dx += 4) {
            if (
              !plateLeft &&
              x - dx >= 0 &&
              isDarkRubber[y * width + (x - dx)] === 1
            ) {
              plateLeft = true;
            }
            if (
              !plateRight &&
              x + dx < width &&
              isDarkRubber[y * width + (x + dx)] === 1
            ) {
              plateRight = true;
            }
          }
          if (plateLeft && plateRight) {
            grilleChromeWeight = 0.04;
          }
        }
      }

      if (
        grilleChromeWeight > 0.1 &&
        subType !== 'white' &&
        relY >= 0.36 &&
        relY <= 0.68 &&
        relX >= 0.08 &&
        relX <= 0.92 &&
        lum > Math.max(0.68, profile.p85BodyLum * 1.1) &&
        sat < 0.18
      ) {
        let darkDirs = 0;
        const probes = [4, 9];
        const checkDark = (px: number, py: number): boolean => {
          if (px < 0 || px >= width || py < 0 || py >= height) return false;
          const pLum = lumMap[py * width + px] ?? -1;
          return pLum >= 0 && pLum < 0.28;
        };
        if (probes.some((d) => checkDark(x - d, y))) darkDirs += 1;
        if (probes.some((d) => checkDark(x + d, y))) darkDirs += 1;
        if (probes.some((d) => checkDark(x, y - d))) darkDirs += 1;
        if (probes.some((d) => checkDark(x, y + d))) darkDirs += 1;
        if (darkDirs >= 2) {
          grilleChromeWeight = Math.min(grilleChromeWeight, 0.05);
        }
      }

      if (
        grilleChromeWeight > 0.1 &&
        subType !== 'white' &&
        relY >= 0.1 &&
        relY <= 0.4 &&
        relX >= 0.14 &&
        relX <= 0.86 &&
        lum > Math.max(0.66, profile.p85BodyLum * 1.05) &&
        sat < 0.14
      ) {
        const isGlassNeighbor = (py: number): boolean => {
          if (py < 0 || py >= height) return false;
          const nIdx = py * width + x;
          const nLum = lumMap[nIdx] ?? -1;
          if (nLum < 0) return false;
          if (nLum < 0.38) return true;
          if (nLum < 0.54) {
            const no = nIdx * 4;
            const nr = rgba[no] ?? 0;
            const ng = rgba[no + 1] ?? 0;
            const nb = rgba[no + 2] ?? 0;
            return nb - nr >= 16 || ng - nr >= 14;
          }
          return false;
        };
        if (
          isGlassNeighbor(y - 3) ||
          isGlassNeighbor(y - 5) ||
          isGlassNeighbor(y + 3) ||
          isGlassNeighbor(y + 5)
        ) {
          grilleChromeWeight = Math.min(grilleChromeWeight, 0.08);
        }
      }

      // 5) All-profile tire/wheel & lower cladding protection
      let tireWeight = 1;
      if (relY >= 0.5 && lum < 0.25 && sat < 0.16) {
        if (relY >= 0.82 && lum < 0.22) {
          tireWeight = 0.04;
        } else {
          let nearRim = false;
          for (
            let dy = -tireExpandRadius;
            dy <= tireExpandRadius && !nearRim;
            dy += tireProbeStep
          ) {
            const sy = y + dy;
            if (sy < rimBandStartY || sy > rimBandEndY) continue;
            for (
              let dx = -tireExpandRadius;
              dx <= tireExpandRadius;
              dx += tireProbeStep
            ) {
              const sx = x + dx;
              if (sx < minX || sx > maxX) continue;
              if (
                dx * dx + dy * dy <= tireExpandRadius * tireExpandRadius &&
                isRimPixel[sy * width + sx] === 1
              ) {
                nearRim = true;
                break;
              }
            }
          }
          if (nearRim) {
            tireWeight = 0.04;
          }
        }
      }

      let claddingWeight = 1;
      if (
        (subType === 'dark-grey' || subType === 'dark-black') &&
        relY >= 0.72 &&
        lum < 0.14 &&
        sat < 0.12
      ) {
        claddingWeight = 0.18;
      }

      // 4.5) High-frequency grille mesh & emblem edge protection
      let edgeWeight = 1;
      if (
        relY >= 0.42 &&
        relY <= 0.8 &&
        x > 0 &&
        x < width - 1 &&
        y > 0 &&
        y < height - 1
      ) {
        const lx = Math.abs(
          (lumMap[idx + 1] ?? lum) - (lumMap[idx - 1] ?? lum),
        );
        const ly = Math.abs(
          (lumMap[idx + width] ?? lum) - (lumMap[idx - width] ?? lum),
        );
        const grad = lx + ly;
        if (grad > 0.34) {
          edgeWeight = 1 - smoothstep(0.34, 0.72, grad) * 0.75;
        }
      }

      rawPaintMask[idx] =
        alphaWeight *
        lumWeight *
        chromaWeight *
        glassWeight *
        grilleChromeWeight *
        edgeWeight *
        tireWeight *
        claddingWeight;
    }
  }

  // Pass 2: Luminance-guided bilateral 3x3 smoothing (preserves 1px pillars without halos)
  const smoothMask = new Float32Array(total);
  for (let y = 1; y < height - 1; y += 1) {
    const row = y * width;
    for (let x = 1; x < width - 1; x += 1) {
      const idx = row + x;
      const center = rawPaintMask[idx] ?? 0;
      const cLum = lumMap[idx] ?? 0;
      let wSum = 0;
      let mSum = 0;
      let rawNeighborSum = 0;

      for (let dy = -1; dy <= 1; dy += 1) {
        const nRow = (y + dy) * width;
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          const nIdx = nRow + (x + dx);
          const rawN = rawPaintMask[nIdx] ?? 0;
          rawNeighborSum += rawN;
          const nLum = lumMap[nIdx] ?? -1;
          if (nLum >= 0) {
            const w = Math.max(0.04, 1 - Math.abs(nLum - cLum) / 0.16);
            wSum += w;
            mSum += w * rawN;
          }
        }
      }

      const bilatAvg = wSum > 0 ? mSum / wSum : 0;
      const neighborAvg = rawNeighborSum * 0.125;

      if (center > 0.1 && neighborAvg < 0.15 && bilatAvg < 0.18) {
        smoothMask[idx] = 0;
      } else {
        smoothMask[idx] = center * 0.65 + bilatAvg * 0.35;
      }
    }
  }

  return { lumMap, smoothMask };
}

function applyToneMappingFromMask(
  rgba: Uint8ClampedArray,
  lumMap: Float32Array,
  smoothMask: Float32Array,
  width: number,
  height: number,
  targetHex: string,
  profile: BasePaintProfile,
  options: { isMatte?: boolean; accentHex?: string } = {},
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba);
  if (width <= 0 || height <= 0) {
    return out;
  }

  const [tr, tg, tb] = parseHexRgb(targetHex);
  const targetLum = (0.299 * tr + 0.587 * tg + 0.114 * tb) / 255;
  const isMatte = Boolean(options.isMatte);

  const hasAccent = Boolean(options.accentHex);
  const [ar, ag, ab] =
    hasAccent && options.accentHex
      ? parseHexRgb(options.accentHex)
      : [tr, tg, tb];
  const accentLum = Math.max(
    0.02,
    (0.299 * ar + 0.587 * ag + 0.114 * ab) / 255,
  );
  const flopScale = clamp(
    (Math.max(0.04, targetLum) * 0.9) / accentLum,
    0.55,
    1.35,
  );

  // Continuous percentile-anchored Schlick bias normalization
  const lowLum = clamp(profile.p15BodyLum * 0.68, 0.015, 0.48);
  const highLum = Math.max(
    lowLum + 0.14,
    Math.min(0.98, profile.p85BodyLum * 1.03),
  );
  const midLum = clamp(
    profile.medianBodyLum,
    lowLum + 0.02,
    highLum - 0.02,
  );
  const uMid = clamp((midLum - lowLum) / (highLum - lowLum), 0.12, 0.88);
  const schlickK = clamp((0.54 * (1 - uMid)) / (uMid * 0.46), 0.35, 3.2);

  const lumFactor = smoothstep(0.1, 0.88, targetLum);
  const glossShadowFloor = 0.22 + 0.36 * lumFactor;
  const glossGamma = 1.15 - 0.18 * smoothstep(0.15, 0.75, targetLum);
  const glossSpecAmp = 0.16 + 0.2 * (1 - smoothstep(0.08, 0.65, targetLum));
  const matteShadowFloor = 0.34 + 0.3 * lumFactor;
  const mattePeak = 0.96;

  // Pass 3: Continuous clearcoat / metallic (`accentHex`) / diffuse matte tone-mapping
  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      const idx = row + x;
      const paintMask = smoothMask[idx] ?? 0;
      if (paintMask <= 0.01) continue;

      const lum = lumMap[idx] ?? -1;
      if (lum < 0) continue;

      const o = idx * 4;
      const r = rgba[o] ?? 0;
      const g = rgba[o + 1] ?? 0;
      const b = rgba[o + 2] ?? 0;

      const u = clamp((lum - lowLum) / (highLum - lowLum), 0, 1);
      const relLum = (u * schlickK) / (u * (schlickK - 1) + 1);

      let shade: number;
      let spec: number;
      if (isMatte) {
        const tone = Math.pow(relLum, 0.82);
        shade = matteShadowFloor + tone * (mattePeak - matteShadowFloor);
        spec = Math.pow(smoothstep(0.62, 0.99, relLum), 1.35) * 0.055;
      } else {
        const tone = Math.pow(relLum, glossGamma);
        shade = glossShadowFloor + tone * (1.06 - glossShadowFloor);
        spec =
          Math.pow(smoothstep(0.8, 0.995, relLum), 2.1) * glossSpecAmp;
      }

      let baseR = tr;
      let baseG = tg;
      let baseB = tb;
      if (hasAccent) {
        const flopMix =
          (1 - smoothstep(0.18, 0.68, relLum)) * (isMatte ? 0.28 : 0.44);
        baseR = tr * (1 - flopMix) + ar * flopScale * flopMix;
        baseG = tg * (1 - flopMix) + ag * flopScale * flopMix;
        baseB = tb * (1 - flopMix) + ab * flopScale * flopMix;
      }

      let paintedR = baseR * shade;
      let paintedG = baseG * shade;
      let paintedB = baseB * shade;

      // Uniform peak scaling prevents channel clipping hue shifts on bright targets
      const maxPainted = Math.max(paintedR, paintedG, paintedB);
      if (maxPainted > 255) {
        const scale = 255 / maxPainted;
        paintedR *= scale;
        paintedG *= scale;
        paintedB *= scale;
      }

      if (isMatte && relLum < 0.35) {
        const matteDesat = (1 - relLum / 0.35) * 0.06;
        const paintedLum =
          0.299 * paintedR + 0.587 * paintedG + 0.114 * paintedB;
        paintedR = paintedR * (1 - matteDesat) + paintedLum * matteDesat;
        paintedG = paintedG * (1 - matteDesat) + paintedLum * matteDesat;
        paintedB = paintedB * (1 - matteDesat) + paintedLum * matteDesat;
      }

      paintedR = paintedR + spec * (255 - paintedR);
      paintedG = paintedG + spec * (255 - paintedG);
      paintedB = paintedB + spec * (255 - paintedB);

      out[o] = clamp(
        Math.round(r * (1 - paintMask) + paintedR * paintMask),
        0,
        255,
      );
      out[o + 1] = clamp(
        Math.round(g * (1 - paintMask) + paintedG * paintMask),
        0,
        255,
      );
      out[o + 2] = clamp(
        Math.round(b * (1 - paintMask) + paintedB * paintMask),
        0,
        255,
      );
    }
  }

  return out;
}

/**
 * Pure pixel-buffer recoloring (also unit-testable in Node/Vitest without DOM).
 */
export function applyBodyPaintRecolor(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  targetHex: string,
  options: ApplyBodyPaintRecolorOptions = {},
): Uint8ClampedArray {
  if (width <= 0 || height <= 0) {
    return new Uint8ClampedArray(rgba);
  }
  const profile =
    options.baseProfile ?? detectBasePaintProfile(rgba, width, height);
  const { lumMap, smoothMask } = computeBodyPaintMask(
    rgba,
    width,
    height,
    profile,
  );
  return applyToneMappingFromMask(
    rgba,
    lumMap,
    smoothMask,
    width,
    height,
    targetHex,
    profile,
    {
      isMatte: options.isMatte,
      accentHex: options.accentHex,
    },
  );
}

/**
 * Pure decision function determining whether a detected OEM paint profile
 * requires body-paint recoloring for the requested target color and finish.
 */
export function shouldRecolorForProfile(
  profile: BasePaintProfile | Omit<BasePaintProfile, 'bounds'>,
  colorId: string,
  targetHex?: string,
  options: RecolorDecisionOptions = {},
): boolean {
  if (options.isMatte) {
    return true;
  }

  let isTargetWhite =
    colorId === 'atlas-white' ||
    colorId.includes('white') ||
    colorId === 'cloud-pearl';
  let isTargetBlack = colorId.includes('black');

  if (targetHex) {
    const [tr, tg, tb] = parseHexRgb(targetHex);
    const { lum, sat } = rgbToHsvInfo(tr, tg, tb);
    const targetDelta = Math.max(tr, tg, tb) - Math.min(tr, tg, tb);
    isTargetWhite = lum >= 0.86 && sat <= 0.12;
    isTargetBlack = lum <= 0.16 && (sat <= 0.28 || targetDelta <= 22);
  }

  if (!isTargetWhite && !isTargetBlack) {
    return true;
  }

  const subType = inferBasePaintSubType(profile);
  if (
    isTargetWhite &&
    subType === 'white' &&
    profile.medianBodyLum >= 0.68 &&
    profile.p85BodyLum >= 0.8 &&
    profile.dominantSat < 0.12
  ) {
    return false;
  }

  if (
    isTargetBlack &&
    subType === 'dark-black' &&
    profile.medianBodyLum < 0.18 &&
    profile.dominantSat < 0.22
  ) {
    return false;
  }

  return true;
}

function sampleImageProfile(img: HTMLImageElement): BasePaintProfile | null {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w === 0 || h === 0 || typeof document === 'undefined') {
    return null;
  }
  try {
    const sampleW = Math.min(360, w);
    const sampleH = Math.max(1, Math.round((h / w) * sampleW));
    const canvas = document.createElement('canvas');
    canvas.width = sampleW;
    canvas.height = sampleH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, sampleW, sampleH);
    const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
    return detectBasePaintProfile(data, sampleW, sampleH);
  } catch {
    return null;
  }
}

export function primeCanonicalBaseProfile(
  img: HTMLImageElement,
  canonicalProfileKey: string,
): BasePaintProfile | null {
  const srcKey = img.currentSrc || img.src;
  const profile =
    (srcKey ? lruGet(profileUrlCache, srcKey) : undefined) ??
    sampleImageProfile(img);
  if (!profile) {
    return null;
  }
  if (srcKey) {
    lruSet(profileUrlCache, srcKey, profile, MAX_PROFILE_CACHE_ENTRIES);
  }
  setCanonicalBaseProfile(canonicalProfileKey, profile);
  return profile;
}

/**
 * Checks whether an image requires body-paint recoloring for the requested
 * color preset / matte finish.
 */
export function needsBodyPaintRecolorForImage(
  img: HTMLImageElement,
  colorId: string,
  targetHex?: string,
  options: RecolorDecisionOptions = {},
): boolean {
  if (options.isMatte) {
    return true;
  }

  let profile: BasePaintProfile | Omit<BasePaintProfile, 'bounds'> | undefined =
    options.canonicalProfileKey
      ? getCanonicalBaseProfile(options.canonicalProfileKey)
      : undefined;

  const srcKey = img.currentSrc || img.src;
  if (!profile && srcKey) {
    profile = lruGet(profileUrlCache, srcKey);
  }

  if (!profile) {
    const sampled = sampleImageProfile(img);
    if (!sampled) {
      return false;
    }
    profile = sampled;
    if (srcKey) {
      lruSet(profileUrlCache, srcKey, sampled, MAX_PROFILE_CACHE_ENTRIES);
    }
    if (options.canonicalProfileKey) {
      setCanonicalBaseProfile(options.canonicalProfileKey, sampled);
    }
  }

  return shouldRecolorForProfile(profile, colorId, targetHex, options);
}

export function getCachedRecoloredCanvas(
  cacheKey: string,
): HTMLCanvasElement | undefined {
  return lruGet(canvasRecolorCache, cacheKey);
}

export function getCachedRecoloredUrl(cacheKey: string): string | undefined {
  return lruGet(recolorCache, cacheKey);
}

function computeTargetDimensions(
  natW: number,
  natH: number,
  maxDimension?: number,
): { width: number; height: number } {
  if (!maxDimension || maxDimension <= 0) {
    return { width: natW, height: natH };
  }
  const longest = Math.max(natW, natH);
  if (longest <= maxDimension) {
    return { width: natW, height: natH };
  }
  const scale = maxDimension / longest;
  return {
    width: Math.max(1, Math.round(natW * scale)),
    height: Math.max(1, Math.round(natH * scale)),
  };
}

export function recolorCarImageToCanvas(
  img: HTMLImageElement,
  targetHex: string,
  cacheKey: string,
  options: RecolorImageOptions = {},
): HTMLCanvasElement {
  const existing = lruGet(canvasRecolorCache, cacheKey);
  if (existing) {
    return existing;
  }

  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  if (natW === 0 || natH === 0) {
    return canvas;
  }

  const { width: w, height: h } = computeTargetDimensions(
    natW,
    natH,
    options.maxDimension,
  );
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return canvas;
  }

  const srcKey = img.currentSrc || img.src || '';
  const canonical = options.canonicalProfileKey
    ? getCanonicalBaseProfile(options.canonicalProfileKey)
    : undefined;

  const maskCacheKey = `${options.canonicalProfileKey ?? ''}|${srcKey}|${w}x${h}|${canonical ? `${canonical.type}:${inferBasePaintSubType(canonical)}` : 'auto'}`;
  let maskEntry = lruGet(sourceMaskCache, maskCacheKey);

  if (!maskEntry) {
    ctx.drawImage(img, 0, 0, w, h);
    const imageData = ctx.getImageData(0, 0, w, h);
    let profile: BasePaintProfile;
    if (canonical) {
      const frameBounds = computeForegroundBounds(imageData.data, w, h);
      profile = {
        ...canonical,
        bounds: frameBounds,
      };
    } else {
      profile = detectBasePaintProfile(imageData.data, w, h);
      if (srcKey) {
        lruSet(profileUrlCache, srcKey, profile, MAX_PROFILE_CACHE_ENTRIES);
      }
      if (options.canonicalProfileKey) {
        setCanonicalBaseProfile(options.canonicalProfileKey, profile);
      }
    }

    const rawRgba = new Uint8ClampedArray(imageData.data);
    const { lumMap, smoothMask } = computeBodyPaintMask(
      rawRgba,
      w,
      h,
      profile,
    );
    maskEntry = {
      width: w,
      height: h,
      rawRgba,
      lumMap,
      smoothMask,
      profile,
    };
    lruSet(sourceMaskCache, maskCacheKey, maskEntry, MAX_SOURCE_MASK_ENTRIES);
  }

  const recolored = applyToneMappingFromMask(
    maskEntry.rawRgba,
    maskEntry.lumMap,
    maskEntry.smoothMask,
    maskEntry.width,
    maskEntry.height,
    targetHex,
    maskEntry.profile,
    {
      isMatte: options.isMatte,
      accentHex: options.accentHex,
    },
  );
  const outImageData = ctx.createImageData(w, h);
  outImageData.data.set(recolored);
  ctx.putImageData(outImageData, 0, 0);

  lruSet(
    canvasRecolorCache,
    cacheKey,
    canvas,
    MAX_CANVAS_CACHE_ENTRIES,
    releaseCanvasBackingStore,
  );
  return canvas;
}

export function recolorCarImageToDataUrl(
  img: HTMLImageElement,
  targetHex: string,
  cacheKey: string,
  isMatte = false,
  options: Omit<RecolorImageOptions, 'isMatte'> = {},
): string {
  const existing = lruGet(recolorCache, cacheKey);
  if (existing) {
    return existing;
  }

  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w === 0 || h === 0) {
    return img.src;
  }

  const canvas = recolorCarImageToCanvas(
    img,
    targetHex,
    `${cacheKey}|canvas`,
    {
      isMatte,
      accentHex: options.accentHex,
      canonicalProfileKey: options.canonicalProfileKey,
      maxDimension: options.maxDimension,
    },
  );

  const dataUrl = canvas.toDataURL('image/png');
  lruSet(recolorCache, cacheKey, dataUrl, MAX_URL_CACHE_ENTRIES);
  return dataUrl;
}
