/**
 * Vehicle dirt overlay and part markers. Both are placed in car space and projected with
 * the photo's angle, so they rotate in sync with the 360° vehicle photos.
 */

import {
  approximateCarSurface,
  rasterizeCarMesh,
  type CarMesh,
} from '@/lib/car-surface';
import { paintCarDirt } from '@/lib/dirt-painter';
import {
  CAR_PART_IDS,
  type CarAngleId,
  type DirtAnalysisResult,
} from '@/types/wash';

export type CarPartDirtId =
  | 'hood'
  | 'wheel'
  | 'tire'
  | 'door'
  | 'glass'
  | 'bumper'
  | 'roof';

export type PartDirtInput = Partial<Record<CarPartDirtId, number>>;

export interface RenderProceduralDirtOptions {
  partDirt?: PartDirtInput;
  tiltDeg?: number;
  /** Reconstructed body of this vehicle, when it has one */
  mesh?: CarMesh | null;
}

export interface NormalizedBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface ProjectedPartScreenPoint {
  partId: CarPartDirtId;
  xPercent: number;
  yPercent: number;
  depth: number;
  visible: boolean;
  opacity: number;
}

export interface DirtSymptomDetail {
  zone: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
}

const DEFAULT_BOUNDS: NormalizedBounds = {
  minX: 0.12,
  maxX: 0.88,
  minY: 0.2,
  maxY: 0.82,
};

// Vehicle physical proportions for aspect-aware 3D rotation
const HALF_CAR_WIDTH = 0.48;
const HALF_CAR_LENGTH = 1.0;

const boundsWeakCache = new WeakMap<HTMLImageElement, NormalizedBounds>();
const boundsUrlCache = new Map<string, NormalizedBounds>();
const MAX_BOUNDS_URL_CACHE = 240;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function resolveDegreeFromAngleOrNumber(
  degreeOrAngle: number | CarAngleId,
): number {
  if (typeof degreeOrAngle === 'number' && Number.isFinite(degreeOrAngle)) {
    return ((degreeOrAngle % 360) + 360) % 360;
  }
  switch (degreeOrAngle) {
    case 'front':
      return 0;
    case 'right':
      return 90;
    case 'rear':
      return 180;
    case 'left':
      return 270;
    default:
      return 0;
  }
}

/**
 * Detects and caches the opaque car silhouette bounding box (ignoring low-alpha
 * ground shadows) so dirt and markers fit any frame resolution accurately.
 */
export function getImageVehicleBounds(
  carMaskImg: HTMLImageElement,
): NormalizedBounds {
  const weakHit = boundsWeakCache.get(carMaskImg);
  if (weakHit) {
    return weakHit;
  }
  const srcKey = carMaskImg.currentSrc || carMaskImg.src;
  if (srcKey) {
    const urlHit = boundsUrlCache.get(srcKey);
    if (urlHit) {
      boundsWeakCache.set(carMaskImg, urlHit);
      return urlHit;
    }
  }

  const nw = carMaskImg.naturalWidth || carMaskImg.width;
  const nh = carMaskImg.naturalHeight || carMaskImg.height;
  if (nw <= 0 || nh <= 0 || typeof document === 'undefined') {
    return DEFAULT_BOUNDS;
  }

  try {
    const sampleW = Math.min(240, nw);
    const sampleH = Math.max(1, Math.round((nh / nw) * sampleW));
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = sampleW;
    probeCanvas.height = sampleH;
    const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });
    if (!probeCtx) {
      return DEFAULT_BOUNDS;
    }
    probeCtx.drawImage(carMaskImg, 0, 0, sampleW, sampleH);
    const data = probeCtx.getImageData(0, 0, sampleW, sampleH).data;

    let minX = sampleW;
    let maxX = -1;
    let minY = sampleH;
    let maxY = -1;

    for (let y = 0; y < sampleH; y += 1) {
      for (let x = 0; x < sampleW; x += 1) {
        const alpha = data[(y * sampleW + x) * 4 + 3] ?? 0;
        // Threshold 175 filters out soft underbody studio drop shadows
        if (alpha >= 175) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX <= minX || maxY <= minY) {
      return DEFAULT_BOUNDS;
    }

    const bounds: NormalizedBounds = {
      minX: clamp(minX / sampleW, 0, 0.9),
      maxX: clamp((maxX + 1) / sampleW, 0.1, 1),
      minY: clamp(minY / sampleH, 0, 0.9),
      maxY: clamp((maxY + 1) / sampleH, 0.1, 1),
    };

    boundsWeakCache.set(carMaskImg, bounds);
    if (srcKey) {
      if (boundsUrlCache.size >= MAX_BOUNDS_URL_CACHE) {
        const oldestKey = boundsUrlCache.keys().next().value;
        if (oldestKey) {
          boundsUrlCache.delete(oldestKey);
        }
      }
      boundsUrlCache.set(srcKey, bounds);
    }
    return bounds;
  } catch {
    return DEFAULT_BOUNDS;
  }
}

interface ProjectedLocal3D {
  normX: number; // 0..1 across full image
  normY: number; // 0..1 across full image
  depth: number; // roughly -1..+1 (positive = closer to viewer)
}

function projectVehicleLocalPoint(
  u: number,
  v: number,
  w: number,
  sinT: number,
  cosT: number,
  bounds: NormalizedBounds,
): ProjectedLocal3D {
  const wx = u * HALF_CAR_WIDTH;
  const wz = w * HALF_CAR_LENGTH;
  const rx = wx * cosT + wz * sinT;
  const maxRx =
    HALF_CAR_WIDTH * Math.abs(cosT) + HALF_CAR_LENGTH * Math.abs(sinT);
  const localNormX = 0.5 + 0.5 * (rx / Math.max(0.001, maxRx));

  const depth = w * cosT - u * sinT;
  // Slight elevated-camera perspective drop for nearer lower edges
  const localNormY = clamp(v - depth * 0.04 * (v - 0.35), 0.02, 0.98);

  const boxW = bounds.maxX - bounds.minX;
  const boxH = bounds.maxY - bounds.minY;

  return {
    normX: bounds.minX + localNormX * boxW,
    normY: bounds.minY + localNormY * boxH,
    depth,
  };
}

function resolveEffectivePartDirt(
  dirt: DirtAnalysisResult,
  partDirt?: PartDirtInput,
): Record<CarPartDirtId, number> {
  const embeddedPartDirt = (
    dirt as DirtAnalysisResult & { partDirt?: PartDirtInput }
  ).partDirt;
  const src = partDirt ?? embeddedPartDirt;
  return {
    hood: clamp(src?.hood ?? dirt.dustLevel, 0, 100),
    roof: clamp(src?.roof ?? dirt.dustLevel, 0, 100),
    door: clamp(src?.door ?? dirt.mudLevel, 0, 100),
    bumper: clamp(src?.bumper ?? dirt.bugLevel, 0, 100),
    glass: clamp(src?.glass ?? dirt.waterSpotLevel, 0, 100),
    wheel: clamp(src?.wheel ?? dirt.wheelDustLevel, 0, 100),
    tire: clamp(src?.tire ?? dirt.wheelDustLevel, 0, 100),
  };
}

/**
 * Projects a vehicle part's 3D car-local anchor continuously into screen
 * percentage coordinates `(xPercent, yPercent)` with back-face occlusion so
 * interactive markers stay synchronized with the canvas dirt at every degree.
 */
export function projectVehiclePartToScreen(
  partId: CarPartDirtId,
  degreeOrAngle: number | CarAngleId,
  bounds: NormalizedBounds = DEFAULT_BOUNDS,
  tiltDeg = 0,
): ProjectedPartScreenPoint {
  const baseDeg = resolveDegreeFromAngleOrNumber(degreeOrAngle);
  const totalDeg = baseDeg + tiltDeg;
  const theta = (totalDeg * Math.PI) / 180;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  // Pick viewer-facing side (+1 = left/driver, -1 = right/passenger)
  const facingSideU = sinT >= 0 ? -0.92 : 0.92;
  const absSin = Math.abs(sinT);

  let u = 0;
  let v = 0.5;
  let w = 0;
  let opacity = 1;

  switch (partId) {
    case 'bumper': {
      u = 0;
      v = 0.7;
      w = 0.96;
      opacity = smoothstep(-0.18, 0.25, cosT);
      break;
    }
    case 'hood': {
      u = 0;
      v = 0.46;
      w = 0.62;
      // Hood visible from front and side 3/4, occluded when viewing pure rear
      opacity = smoothstep(-0.55, 0.15, cosT);
      break;
    }
    case 'roof': {
      u = 0;
      v = 0.13;
      w = -0.14;
      opacity = 1;
      break;
    }
    case 'door': {
      u = facingSideU;
      v = 0.6;
      w = -0.02;
      opacity = smoothstep(0.14, 0.42, absSin);
      break;
    }
    case 'wheel': {
      u = facingSideU;
      v = 0.77;
      // Pick the front wheel when front-ish/side, rear wheel when rear-ish
      w = cosT >= -0.25 ? 0.61 : -0.61;
      opacity = smoothstep(0.12, 0.38, absSin);
      break;
    }
    case 'tire': {
      if (absSin >= 0.2) {
        // Use opposite longitudinal wheel from `wheel` marker on side views to prevent overlap
        u = facingSideU;
        v = 0.85;
        w = cosT >= -0.25 ? -0.61 : 0.61;
        opacity = 1;
      } else {
        // Nearly head-on front or rear: anchor on visible outer tire tread
        u = cosT >= 0 ? 0.84 : -0.84;
        v = 0.89;
        w = cosT >= 0 ? 0.64 : -0.64;
        opacity = 0.92;
      }
      break;
    }
    case 'glass': {
      if (cosT >= 0.28) {
        // Windshield
        u = 0;
        v = 0.26;
        w = 0.3;
      } else if (cosT <= -0.28) {
        // Rear window
        u = 0;
        v = 0.25;
        w = -0.64;
      } else {
        // Side window on viewer-facing side
        u = sinT >= 0 ? -0.78 : 0.78;
        v = 0.26;
        w = -0.04;
      }
      opacity = 1;
      break;
    }
  }

  const projected = projectVehicleLocalPoint(u, v, w, sinT, cosT, bounds);
  return {
    partId,
    xPercent: clamp(projected.normX * 100, 4, 96),
    yPercent: clamp(projected.normY * 100, 6, 94),
    depth: projected.depth,
    visible: opacity > 0.08,
    opacity,
  };
}

export function describeDirtSymptoms(
  dirt: DirtAnalysisResult,
): DirtSymptomDetail[] {
  const effective = resolveEffectivePartDirt(dirt);
  const symptoms: DirtSymptomDetail[] = [];

  if (effective.door >= 20) {
    symptoms.push({
      zone: '하단 도어 · 로커패널',
      description:
        effective.door >= 65
          ? '빗길·비포장 주행 진흙 튐이 도어 하단과 휠아치 주변에 진하게 고착됨'
          : '타이어에서 튄 흙탕물·도로 유막 자국이 도어 하단 패널에 분포함',
      severity: effective.door >= 65 ? 'high' : 'medium',
    });
  }
  if (Math.max(effective.hood, effective.roof) >= 15) {
    const topMax = Math.max(effective.hood, effective.roof);
    symptoms.push({
      zone: '보닛 · 루프 · 트렁크 상단',
      description:
        topMax >= 60
          ? '미세먼지·황사·꽃가루 막이 두껍게 쌓여 도장 광택이 크게 저하됨'
          : '야외 주차 중 쌓인 얇은 먼지 필름이 수평 도장면에 덮여 있음',
      severity: topMax >= 60 ? 'high' : topMax >= 35 ? 'medium' : 'low',
    });
  }
  if (effective.glass >= 20) {
    symptoms.push({
      zone: '유리창 · 썬루프',
      description:
        effective.glass >= 60
          ? '비가 마르면서 생긴 미네랄 물때(워터스팟) 얼룩이 유리창에 다수 고착됨'
          : '가벼운 빗방울 건조 자국과 워터스팟 링이 유리에 보임',
      severity: effective.glass >= 60 ? 'high' : 'medium',
    });
  }
  if (effective.bumper >= 20) {
    symptoms.push({
      zone: '전면 범퍼 · 그릴 · 사이드미러',
      description:
        effective.bumper >= 60
          ? '고속 주행 중 충돌한 벌레 사체·산성 자국이 전면부에 다량 부착됨'
          : '전면 범퍼와 헤드램프 주변에 벌레 자국이 군데군데 남아 있음',
      severity: effective.bumper >= 60 ? 'high' : 'medium',
    });
  }
  if (Math.max(effective.wheel, effective.tire) >= 20) {
    const wheelMax = Math.max(effective.wheel, effective.tire);
    symptoms.push({
      zone:
        effective.tire > effective.wheel + 15
          ? '타이어 사이드월 · 트레드'
          : effective.wheel > effective.tire + 15
            ? '알로이 휠 · 브레이크 캘리퍼'
            : '휠 · 타이어 사이드월',
      description:
        wheelMax >= 60
          ? '검은 브레이크 철분 분진과 타이어 갈변이 휠·타이어에 짙게 쌓임'
          : '브레이크 분진과 도로 먼지가 휠 스포크·타이어 측면에 내려앉아 있음',
      severity: wheelMax >= 60 ? 'high' : 'medium',
    });
  }
  if (dirt.overallDirtScore >= 75 || Math.max(effective.hood, effective.roof) >= 75) {
    symptoms.push({
      zone: '루프 · 보닛 국소 부위',
      description:
        '장기 미세차로 인한 새 배설물/나무 수액 의심 오염점 감지 (즉시 제거 권장)',
      severity: 'high',
    });
  }
  return symptoms;
}

/** Dirt is soft enough to be painted at this width and scaled to the photo */
const MAX_DIRT_WIDTH = 800;

/** Finished layers of the last few turntable angles, so rotating back is instant */
const layerCache = new Map<string, HTMLCanvasElement>();
const MAX_CACHED_LAYERS = 24;

/**
 * Renders dirt onto a transparent canvas matching the photo. With `mesh` the stains
 * follow the real body shape; without it they follow a box fitted to the silhouette.
 */
export function renderProceduralDirtCanvas(
  canvas: HTMLCanvasElement,
  carMaskImg: HTMLImageElement,
  dirt: DirtAnalysisResult,
  degreeOrAngle: number | CarAngleId,
  seed = 42,
  options?: RenderProceduralDirtOptions,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const levels = resolveEffectivePartDirt(dirt, options?.partDirt);
  if (Object.values(levels).every((level) => level <= 0)) return;

  const scale = Math.min(1, MAX_DIRT_WIDTH / canvas.width);
  const width = Math.max(1, Math.round(canvas.width * scale));
  const height = Math.max(1, Math.round(canvas.height * scale));
  const degree =
    resolveDegreeFromAngleOrNumber(degreeOrAngle) + (options?.tiltDeg ?? 0);
  const cacheKey = [
    carMaskImg.currentSrc || carMaskImg.src,
    width,
    degree,
    seed,
    options?.mesh ? 'mesh' : 'box',
    ...CAR_PART_IDS.map((id) => levels[id]),
  ].join('|');
  const cached = layerCache.get(cacheKey);
  if (cached) {
    ctx.drawImage(cached, 0, 0, canvas.width, canvas.height);
    return;
  }

  const layer = document.createElement('canvas');
  layer.width = width;
  layer.height = height;
  const layerCtx = layer.getContext('2d', { willReadFrequently: true });
  if (!layerCtx) return;
  layerCtx.drawImage(carMaskImg, 0, 0, width, height);
  const photo = layerCtx.getImageData(0, 0, width, height);
  const surface = options?.mesh
    ? rasterizeCarMesh(options.mesh, degree, width, height)
    : approximateCarSurface(
        getImageVehicleBounds(carMaskImg),
        degree,
        width,
        height,
      );
  const painted = layerCtx.createImageData(width, height);
  paintCarDirt(painted.data, photo.data, surface, levels, seed);
  layerCtx.putImageData(painted, 0, 0);
  if (layerCache.size >= MAX_CACHED_LAYERS) {
    const oldest = layerCache.keys().next().value;
    if (oldest !== undefined) layerCache.delete(oldest);
  }
  layerCache.set(cacheKey, layer);
  ctx.drawImage(layer, 0, 0, canvas.width, canvas.height);
}
