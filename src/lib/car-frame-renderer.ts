/**
 * Shared vehicle frame renderer. The home studio viewer (`CarSilhouette360`) and the
 * Three.js wash bay (`WashBay3DCanvas`) both draw the car through this module, so the
 * same photo, OEM paint and dirt pixels appear in both places.
 */
import {
  getPaintAreaSrc,
  type TurntableFrame,
  type VehicleTurntableData,
} from '@/data/vehicle-photos';
import { getPhotoPlates } from '@/data/vehicle-photo-plates';
import { renderProceduralDirtCanvas } from '@/lib/car-dirt-renderer';
import type { CarMesh } from '@/lib/car-surface';
import type { CarColorPreset } from '@/lib/car-garage-storage';
import {
  getCanonicalBaseProfile,
  needsBodyPaintRecolorForImage,
  primeCanonicalBaseProfile,
  recolorCarImageToCanvas,
} from '@/lib/car-paint-recolor';
import { getPartDirtLevels } from '@/lib/dirt-analyzer';
import { repaintWithArea, setPaintArea } from '@/lib/paint-area';
import type { DirtAnalysisResult } from '@/types/wash';

const MAX_SHARED_IMAGE_CACHE = 96;
const loadedImageCache = new Map<string, HTMLImageElement>();
const inflightImageLoads = new Map<string, Promise<HTMLImageElement>>();

export function getLoadedSharedCarImage(src: string): HTMLImageElement | undefined {
  const cached = loadedImageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    loadedImageCache.delete(src);
    loadedImageCache.set(src, cached);
    return cached;
  }
  return undefined;
}

function fetchImage(
  src: string,
  priority: 'high' | 'low' | 'auto',
): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    if ('fetchPriority' in img) {
      img.fetchPriority = priority;
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load vehicle image: ${src}`));
    img.src = src;
  });
}

export function loadSharedCarImage(
  src: string,
  priority: 'high' | 'low' | 'auto' = 'auto',
): Promise<HTMLImageElement> {
  const ready = getLoadedSharedCarImage(src);
  if (ready) {
    return Promise.resolve(ready);
  }
  const existingPromise = inflightImageLoads.get(src);
  if (existingPromise) {
    return existingPromise;
  }
  const areaSrc = getPaintAreaSrc(src);
  const promise = Promise.all([
    fetchImage(src, priority),
    // Without this file the paint is detected in the photo, so the car still shows up
    areaSrc ? fetchImage(areaSrc, priority).catch(() => null) : null,
  ])
    .then(([img, area]) => {
      if (area) {
        setPaintArea(img, area);
      }
      if (loadedImageCache.size >= MAX_SHARED_IMAGE_CACHE) {
        const oldestKey = loadedImageCache.keys().next().value;
        if (oldestKey !== undefined) {
          loadedImageCache.delete(oldestKey);
        }
      }
      loadedImageCache.set(src, img);
      return img;
    })
    .finally(() => inflightImageLoads.delete(src));
  inflightImageLoads.set(src, promise);
  return promise;
}

export function resolveEffectiveVr360(
  turntable: VehicleTurntableData,
  overridePhotoSrc?: string,
): boolean {
  return (
    !overridePhotoSrc &&
    turntable.mode === 'vr360' &&
    turntable.frames.length > 1
  );
}

export function resolveCanonicalProfileKey(
  vehicleId: string,
  overridePhotoSrc?: string,
): string {
  return overridePhotoSrc
    ? `${vehicleId}:override:${overridePhotoSrc}`
    : vehicleId;
}

/** The photo already shows this paint: draw it untouched. Year-specific photos may differ. */
export function isPhotoShownAsIs(
  color: CarColorPreset,
  isMatte: boolean,
  canonicalProfileKey: string,
): boolean {
  return (
    color.isPhotoNative === true &&
    isMatte === Boolean(color.isMatteDefault) &&
    !canonicalProfileKey.includes(':override:')
  );
}

export function selectCanonicalReferenceFrame(
  turntable: VehicleTurntableData,
): TurntableFrame | null {
  if (turntable.frames.length === 0) {
    return null;
  }
  let bestSideFrame: TurntableFrame | null = null;
  let bestSideScore = Number.POSITIVE_INFINITY;
  for (const frame of turntable.frames) {
    const norm = ((frame.degree % 360) + 360) % 360;
    const inRightBand = norm >= 60 && norm <= 110;
    const inLeftBand = norm >= 250 && norm <= 300;
    if (inRightBand || inLeftBand) {
      const score = Math.min(Math.abs(norm - 75), Math.abs(norm - 285));
      if (score < bestSideScore) {
        bestSideScore = score;
        bestSideFrame = frame;
      }
    }
  }
  if (bestSideFrame) {
    return bestSideFrame;
  }
  const defaultFrame =
    turntable.frames[turntable.defaultFrameIndex] ?? turntable.frames[0] ?? null;
  if (defaultFrame && turntable.frames.length > 1) {
    const deg = ((defaultFrame.degree % 360) + 360) % 360;
    const nearFrontOrRear =
      deg <= 20 || deg >= 340 || Math.abs(deg - 180) <= 20;
    if (nearFrontOrRear) {
      const nonEndFrame = turntable.frames.find((frame) => {
        const d = ((frame.degree % 360) + 360) % 360;
        return d > 20 && d < 340 && Math.abs(d - 180) > 20;
      });
      if (nonEndFrame) {
        return nonEndFrame;
      }
    }
  }
  return defaultFrame;
}

export function buildRenderStateKey(params: {
  vehicleId: string;
  rawImageSrc: string;
  colorId: string;
  targetHex: string;
  accentHex?: string;
  isMatte: boolean;
  maxDimension?: number;
}): string {
  return [
    params.vehicleId,
    params.rawImageSrc,
    params.colorId,
    params.targetHex.toLowerCase(),
    (params.accentHex ?? '').toLowerCase(),
    params.isMatte ? 'm' : 'g',
    String(params.maxDimension ?? 0),
  ].join('|');
}

export function drawSourceToCanvas(
  canvas: HTMLCanvasElement,
  source: HTMLCanvasElement | HTMLImageElement,
  targetW: number,
  targetH: number,
): void {
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(source, 0, 0, targetW, targetH);
}

/** Blurred plates are as smooth as paint and get its color, so show them as in the photo again */
export function restorePlates(canvas: HTMLCanvasElement, photo: HTMLImageElement): void {
  const plates = getPhotoPlates(photo.src);
  const ctx = plates.length > 0 && canvas.getContext('2d');
  if (!ctx) return;
  ctx.save();
  ctx.scale(canvas.width / photo.naturalWidth, canvas.height / photo.naturalHeight);
  ctx.clip(new Path2D(plates.map((corners) => `M${corners.join('L')}Z`).join('')));
  ctx.drawImage(photo, 0, 0);
  ctx.restore();
}

export function computeBoundedSize(
  natW: number,
  natH: number,
  maxDimension: number,
): { width: number; height: number } {
  const longest = Math.max(natW, natH);
  if (longest <= maxDimension || maxDimension <= 0) {
    return { width: natW, height: natH };
  }
  const scale = maxDimension / longest;
  return {
    width: Math.max(1, Math.round(natW * scale)),
    height: Math.max(1, Math.round(natH * scale)),
  };
}

export interface PaintVehicleFrameOptions {
  color: CarColorPreset;
  isMatte: boolean;
  renderStateKey: string;
  canonicalProfileKey: string;
  maxDimension: number;
}

/** Draws one turntable photo with the selected OEM paint. Returns whether it was recolored. */
export function paintVehicleFrame(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  options: PaintVehicleFrameOptions,
): boolean {
  const { color, isMatte, renderStateKey, canonicalProfileKey, maxDimension } =
    options;
  const isShownAsIs = isPhotoShownAsIs(color, isMatte, canonicalProfileKey);
  const { width, height } = computeBoundedSize(
    img.naturalWidth || img.width || 940,
    img.naturalHeight || img.height || 515,
    maxDimension,
  );
  const exact = isShownAsIs
    ? null
    : repaintWithArea(img, { hex: color.hex, isMatte, width, height });
  if (exact) {
    drawSourceToCanvas(canvas, exact, width, height);
    return true;
  }
  if (!getCanonicalBaseProfile(canonicalProfileKey)) {
    primeCanonicalBaseProfile(img, canonicalProfileKey);
  }
  const needsRecolor =
    !isShownAsIs &&
    needsBodyPaintRecolorForImage(img, color.id, color.hex, {
      isMatte,
      canonicalProfileKey,
      accentHex: color.accentHex,
    });
  if (needsRecolor) {
    const resultCanvas = recolorCarImageToCanvas(img, color.hex, renderStateKey, {
      isMatte,
      accentHex: color.accentHex,
      canonicalProfileKey,
      maxDimension,
    });
    if (resultCanvas.width > 0 && resultCanvas.height > 0) {
      drawSourceToCanvas(
        canvas,
        resultCanvas,
        resultCanvas.width,
        resultCanvas.height,
      );
      restorePlates(canvas, img);
    }
  } else {
    drawSourceToCanvas(canvas, img, width, height);
  }
  return needsRecolor;
}

export interface DirtPhotoFilter {
  saturate: number;
  contrast: number;
  sepia: number;
  brightness: number;
}

/** Overall dulling applied to the painted photo underneath the dirt particles */
export function resolveDirtPhotoFilter(
  dirt: DirtAnalysisResult,
): DirtPhotoFilter | null {
  if (dirt.overallDirtScore <= 5) return null;
  const round2 = (value: number) => Number(value.toFixed(2));
  return {
    saturate: round2(Math.max(0.75, 1 - (dirt.dustLevel / 100) * 0.25)),
    contrast: round2(Math.max(0.88, 1 - (dirt.dustLevel / 100) * 0.12)),
    sepia: round2((dirt.mudLevel / 100) * 0.08),
    brightness: round2(Math.max(0.9, 1 - (dirt.overallDirtScore / 100) * 0.08)),
  };
}

export function toCssFilter(filter: DirtPhotoFilter | null): string | undefined {
  if (!filter) return undefined;
  return `saturate(${filter.saturate}) contrast(${filter.contrast}) sepia(${filter.sepia}) brightness(${filter.brightness})`;
}

/**
 * Pixel equivalent of `toCssFilter` (same order and W3C matrices). `ctx.filter` is not
 * available in every Safari version, so the wash bay applies it directly.
 */
export function applyDirtPhotoFilter(
  data: Uint8ClampedArray,
  { saturate: s, contrast: c, sepia, brightness: b }: DirtPhotoFilter,
): void {
  const k = 1 - sepia;
  const offset = 127.5 * (1 - c);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const r0 = data[i] ?? 0;
    const g0 = data[i + 1] ?? 0;
    const b0 = data[i + 2] ?? 0;
    const luma = (0.213 * r0 + 0.715 * g0 + 0.072 * b0) * (1 - s);
    const r = Math.min(255, Math.max(0, luma + r0 * s)) * c + offset;
    const g = Math.min(255, Math.max(0, luma + g0 * s)) * c + offset;
    const bl = Math.min(255, Math.max(0, luma + b0 * s)) * c + offset;
    data[i] =
      Math.min(255, (0.393 + 0.607 * k) * r + 0.769 * sepia * g + 0.189 * sepia * bl) * b;
    data[i + 1] =
      Math.min(255, 0.349 * sepia * r + (0.686 + 0.314 * k) * g + 0.168 * sepia * bl) * b;
    data[i + 2] =
      Math.min(255, 0.272 * sepia * r + 0.534 * sepia * g + (0.131 + 0.869 * k) * bl) * b;
  }
}

export interface ComposeVehicleFrameOptions extends PaintVehicleFrameOptions {
  dirt: DirtAnalysisResult;
  dirtSeed: number;
  degree: number;
  mesh?: CarMesh | null;
}

/** Paint + dirt filter + dirt particles flattened into one canvas (used as a WebGL texture) */
export function composeVehicleFrame(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  options: ComposeVehicleFrameOptions,
): void {
  // First getContext call decides the backing store: keep it on the CPU for pixel reads
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  paintVehicleFrame(canvas, img, options);

  const filter = resolveDirtPhotoFilter(options.dirt);
  if (filter) {
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    applyDirtPhotoFilter(pixels.data, filter);
    ctx.putImageData(pixels, 0, 0);
  }

  const partDirt = getPartDirtLevels(options.dirt);
  if (
    options.dirt.overallDirtScore > 0 ||
    Object.values(partDirt).some((level) => level > 0)
  ) {
    const dirtCanvas = document.createElement('canvas');
    dirtCanvas.width = img.naturalWidth || 940;
    dirtCanvas.height = img.naturalHeight || 515;
    renderProceduralDirtCanvas(
      dirtCanvas,
      img,
      options.dirt,
      options.degree,
      options.dirtSeed,
      { partDirt, mesh: options.mesh },
    );
    ctx.drawImage(dirtCanvas, 0, 0, canvas.width, canvas.height);
  }
}
