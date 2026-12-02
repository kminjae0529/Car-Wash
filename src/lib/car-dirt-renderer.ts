/**
 * Procedural photorealistic 3D vehicle-local dirt & grime Canvas renderer.
 * Models deterministic seeded dirt particles/patches in 3D car-local space
 * (u = left/right [-1..1], v = top/bottom [0..1], w = rear/front [-1..1])
 * and projects them continuously by true vehicle yaw (degree + tiltDeg) with
 * back-face occlusion, silhouette bounding-box fitting, and `destination-in`
 * alpha clipping so dirt rotates in exact sync with the 360° vehicle model.
 */

import type { CarAngleId, DirtAnalysisResult } from '@/types/wash';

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

/** Deterministic PRNG (Mulberry32) so a given seed produces a stable 3D pattern */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

/**
 * Renders procedural 3D vehicle-local dirt onto a transparent canvas matching
 * `(width x height)`, clipped strictly to the car image's opaque silhouette
 * using `destination-in`.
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

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const effective = resolveEffectivePartDirt(dirt, options?.partDirt);
  const maxPartLevel = Math.max(
    effective.hood,
    effective.roof,
    effective.door,
    effective.bumper,
    effective.glass,
    effective.wheel,
    effective.tire,
  );
  if (dirt.overallDirtScore <= 0 && maxPartLevel <= 0) {
    return;
  }

  const bounds = getImageVehicleBounds(carMaskImg);
  const boxW = (bounds.maxX - bounds.minX) * w;
  const boxH = (bounds.maxY - bounds.minY) * h;

  const degree =
    resolveDegreeFromAngleOrNumber(degreeOrAngle) + (options?.tiltDeg ?? 0);
  const theta = (degree * Math.PI) / 180;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  // Seed ONLY depends on `seed`, so 3D dirt stays anchored to the same car spots across 360°
  const rand = mulberry32(seed);

  // Pre-generate deterministic 3D particles in fixed order so PRNG stays stable
  const hoodSpecks = Array.from({ length: 190 }, () => ({
    u: (rand() - 0.5) * 1.38,
    v: 0.39 + rand() * 0.13,
    w: 0.3 + rand() * 0.58,
    r: 0.8 + rand() * 2.1,
    alpha: 0.16 + rand() * 0.45,
  }));

  const roofSpecks = Array.from({ length: 120 }, () => ({
    u: (rand() - 0.5) * 1.12,
    v: 0.06 + rand() * 0.1,
    w: -0.52 + rand() * 0.68,
    r: 0.8 + rand() * 2.0,
    alpha: 0.16 + rand() * 0.42,
  }));

  const trunkSpecks = Array.from({ length: 90 }, () => ({
    u: (rand() - 0.5) * 1.28,
    v: 0.36 + rand() * 0.14,
    w: -0.94 + rand() * 0.3,
    r: 0.8 + rand() * 1.9,
    alpha: 0.15 + rand() * 0.42,
  }));

  const doorMudSplats = Array.from({ length: 96 }, (_, idx) => {
    const side: 1 | -1 = idx % 2 === 0 ? 1 : -1;
    const hasDroplets = rand() > 0.42;
    return {
      side,
      u: side * (0.93 + rand() * 0.05),
      v: 0.54 + Math.pow(rand(), 0.72) * 0.3,
      w: -0.6 + rand() * 1.2,
      rx: 2.4 + rand() * 13,
      ry: 1.5 + rand() * 6.5,
      rot: (rand() - 0.5) * 0.65,
      shade: rand() > 0.45 ? '64, 40, 20' : '96, 66, 36',
      alpha: 0.25 + rand() * 0.62,
      droplets: hasDroplets
        ? Array.from({ length: 3 }, () => ({
            dw: (rand() - 0.5) * 0.09,
            dv: (rand() - 0.6) * 0.05,
            dr: 0.9 + rand() * 2.1,
          }))
        : [],
    };
  });

  const waterSpots = Array.from({ length: 96 }, (_, idx) => {
    const zoneChoice = idx % 4;
    if (zoneChoice === 0) {
      // Windshield
      return {
        u: (rand() - 0.5) * 1.22,
        v: 0.16 + rand() * 0.2,
        w: 0.22 + rand() * 0.2,
        nu: 0,
        nw: 0.85,
        upBias: 0.45,
        r: 2.0 + rand() * 4.8,
      };
    }
    if (zoneChoice === 1) {
      // Rear glass
      return {
        u: (rand() - 0.5) * 1.18,
        v: 0.16 + rand() * 0.2,
        w: -0.74 + rand() * 0.2,
        nu: 0,
        nw: -0.85,
        upBias: 0.45,
        r: 2.0 + rand() * 4.8,
      };
    }
    // Side windows (left/right)
    const side = zoneChoice === 2 ? 1 : -1;
    return {
      u: side * 0.82,
      v: 0.18 + rand() * 0.16,
      w: -0.46 + rand() * 0.64,
      nu: side,
      nw: 0,
      upBias: 0.12,
      r: 1.8 + rand() * 4.2,
    };
  });

  const bugSplats = Array.from({ length: 64 }, () => ({
    u: (rand() - 0.5) * 1.54,
    v: 0.5 + rand() * 0.3,
    w: 0.92 + rand() * 0.08,
    r: 1.3 + rand() * 2.7,
    amber: rand() > 0.48,
  }));

  const birdDrops = Array.from({ length: 4 }, () => ({
    u: (rand() - 0.5) * 0.88,
    v: rand() > 0.45 ? 0.42 + rand() * 0.08 : 0.08 + rand() * 0.05,
    w: rand() > 0.45 ? 0.36 + rand() * 0.46 : -0.35 + rand() * 0.4,
    rx: 4.5 + rand() * 4,
    ry: 2.8 + rand() * 2.4,
    rot: rand() * Math.PI,
  }));

  // -------------------------------------------------------------------------
  // 1. Dust & Pollen Haze Layer (hood & roof weighted in 3D bands)
  // -------------------------------------------------------------------------
  const maxDust = Math.max(effective.hood, effective.roof);
  if (maxDust > 5) {
    const hoodAlpha = Math.min(0.58, (effective.hood / 100) * 0.58);
    const roofAlpha = Math.min(0.55, (effective.roof / 100) * 0.55);
    const bodyGrad = ctx.createLinearGradient(
      0,
      bounds.minY * h,
      0,
      bounds.maxY * h,
    );
    bodyGrad.addColorStop(0, `rgba(176, 162, 134, ${roofAlpha * 0.48})`);
    bodyGrad.addColorStop(0.45, `rgba(164, 148, 122, ${hoodAlpha * 0.44})`);
    bodyGrad.addColorStop(
      1,
      `rgba(118, 98, 70, ${Math.max(hoodAlpha, roofAlpha) * 0.34})`,
    );
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(bounds.minX * w, bounds.minY * h, boxW, boxH);

    // Hood dust grains (occluded when looking straight at rear trunk)
    const hoodVis = smoothstep(-0.55, 0.25, cosT) * 0.85 + 0.15;
    if (effective.hood > 8 && hoodVis > 0.15) {
      const count = Math.round((effective.hood / 100) * hoodSpecks.length);
      for (let i = 0; i < count; i += 1) {
        const sp = hoodSpecks[i];
        if (!sp) continue;
        const p = projectVehicleLocalPoint(sp.u, sp.v, sp.w, sinT, cosT, bounds);
        const a = sp.alpha * hoodAlpha * hoodVis;
        ctx.fillStyle = `rgba(174, 154, 122, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.normX * w, p.normY * h, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Roof dust grains
    if (effective.roof > 8) {
      const count = Math.round((effective.roof / 100) * roofSpecks.length);
      for (let i = 0; i < count; i += 1) {
        const sp = roofSpecks[i];
        if (!sp) continue;
        const p = projectVehicleLocalPoint(sp.u, sp.v, sp.w, sinT, cosT, bounds);
        const a = sp.alpha * roofAlpha;
        ctx.fillStyle = `rgba(178, 160, 128, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.normX * w, p.normY * h, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Rear trunk dust (visible from rear & side 3/4)
      const trunkVis = smoothstep(-0.25, 0.45, -cosT);
      if (trunkVis > 0.08) {
        const tCount = Math.round((effective.roof / 100) * trunkSpecks.length);
        for (let i = 0; i < tCount; i += 1) {
          const sp = trunkSpecks[i];
          if (!sp) continue;
          const p = projectVehicleLocalPoint(sp.u, sp.v, sp.w, sinT, cosT, bounds);
          const a = sp.alpha * roofAlpha * trunkVis;
          ctx.fillStyle = `rgba(170, 150, 118, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.normX * w, p.normY * h, sp.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // 2. Lower Door & Rocker Panel Mud Splatters (side-face projected + culled)
  // -------------------------------------------------------------------------
  if (effective.door > 8) {
    const mudRatio = effective.door / 100;
    const mudGrad = ctx.createLinearGradient(
      0,
      (bounds.minY + (bounds.maxY - bounds.minY) * 0.5) * h,
      0,
      bounds.maxY * h,
    );
    mudGrad.addColorStop(0, 'rgba(72, 46, 24, 0)');
    mudGrad.addColorStop(0.55, `rgba(78, 50, 26, ${mudRatio * 0.42})`);
    mudGrad.addColorStop(1, `rgba(54, 34, 16, ${mudRatio * 0.78})`);
    ctx.fillStyle = mudGrad;
    ctx.fillRect(
      bounds.minX * w,
      (bounds.minY + (bounds.maxY - bounds.minY) * 0.48) * h,
      boxW,
      boxH * 0.52,
    );

    const activeCount = Math.round(18 + mudRatio * (doorMudSplats.length - 18));
    const foreshortenX = Math.max(0.24, Math.abs(sinT));
    const scaleFactor = clamp(w / 940, 0.55, 1.45);

    for (let i = 0; i < activeCount; i += 1) {
      const splat = doorMudSplats[i];
      if (!splat) continue;
      const sideFacing = splat.side * -sinT;
      const vis = smoothstep(-0.08, 0.25, sideFacing);
      if (vis <= 0.02) continue;

      const p = projectVehicleLocalPoint(
        splat.u,
        splat.v,
        splat.w,
        sinT,
        cosT,
        bounds,
      );
      const sx = p.normX * w;
      const sy = p.normY * h;
      const rx = splat.rx * foreshortenX * scaleFactor;
      const ry = splat.ry * scaleFactor;
      const alpha = splat.alpha * mudRatio * vis;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(splat.rot * Math.sign(-sinT || 1));
      ctx.fillStyle = `rgba(${splat.shade}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      for (const drop of splat.droplets) {
        const dp = projectVehicleLocalPoint(
          splat.u,
          clamp(splat.v + drop.dv, 0.48, 0.9),
          splat.w + drop.dw,
          sinT,
          cosT,
          bounds,
        );
        ctx.beginPath();
        ctx.arc(
          dp.normX * w - sx,
          dp.normY * h - sy,
          drop.dr * scaleFactor,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // 3. Separate Wheel Rim Brake Dust (`wheel`) & Tire Sidewall (`tire`)
  // -------------------------------------------------------------------------
  if (effective.wheel > 8 || effective.tire > 8) {
    const wheelAnchors: ReadonlyArray<{ side: 1 | -1; w: number }> = [
      { side: 1, w: 0.61 },
      { side: -1, w: 0.61 },
      { side: 1, w: -0.61 },
      { side: -1, w: -0.61 },
    ];
    const baseRadius = boxH * 0.165;

    for (const wa of wheelAnchors) {
      const sideFacing = wa.side * -sinT;
      const sideVis = smoothstep(0.05, 0.28, sideFacing);
      const proj = projectVehicleLocalPoint(
        wa.side * 0.92,
        0.78,
        wa.w,
        sinT,
        cosT,
        bounds,
      );
      const cx = proj.normX * w;
      const cy = proj.normY * h;

      if (sideVis > 0.02) {
        const rx = baseRadius * Math.max(0.2, Math.abs(sinT));
        const ry = baseRadius;

        // 3a. Tire sidewall browning & road grime (outer annulus 0.65R .. 1.04R)
        if (effective.tire > 8) {
          const tireRatio = effective.tire / 100;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(rx / Math.max(1, ry), 1);

          const tireGrad = ctx.createRadialGradient(
            0,
            0,
            ry * 0.56,
            0,
            0,
            ry * 1.06,
          );
          tireGrad.addColorStop(0, 'rgba(92, 68, 44, 0)');
          tireGrad.addColorStop(
            0.35,
            `rgba(104, 76, 48, ${(tireRatio * 0.72 * sideVis).toFixed(3)})`,
          );
          tireGrad.addColorStop(
            0.78,
            `rgba(72, 52, 34, ${(tireRatio * 0.78 * sideVis).toFixed(3)})`,
          );
          tireGrad.addColorStop(1, 'rgba(54, 38, 24, 0)');
          ctx.fillStyle = tireGrad;
          ctx.beginPath();
          ctx.arc(0, 0, ry * 1.06, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 3b. Wheel alloy rim iron-oxide brake dust (inner 0 .. 0.65R)
        if (effective.wheel > 8) {
          const wheelRatio = effective.wheel / 100;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(rx / Math.max(1, ry), 1);

          const rimGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, ry * 0.66);
          rimGrad.addColorStop(
            0,
            `rgba(32, 22, 16, ${(wheelRatio * 0.84 * sideVis).toFixed(3)})`,
          );
          rimGrad.addColorStop(
            0.65,
            `rgba(62, 34, 20, ${(wheelRatio * 0.58 * sideVis).toFixed(3)})`,
          );
          rimGrad.addColorStop(1, 'rgba(62, 34, 20, 0)');
          ctx.fillStyle = rimGrad;
          ctx.beginPath();
          ctx.arc(0, 0, ry * 0.66, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (effective.tire > 10) {
        // Head-on front/rear views: show tread browning on the facing axle tires
        const axleVisible =
          (wa.w > 0 && cosT > 0.55) || (wa.w < 0 && cosT < -0.55);
        if (axleVisible) {
          const treadProj = projectVehicleLocalPoint(
            wa.side * 0.84,
            0.88,
            wa.w,
            sinT,
            cosT,
            bounds,
          );
          const tireRatio = effective.tire / 100;
          const tx = treadProj.normX * w;
          const ty = treadProj.normY * h;
          const treadGrad = ctx.createRadialGradient(
            tx,
            ty,
            2,
            tx,
            ty,
            baseRadius * 0.72,
          );
          treadGrad.addColorStop(
            0,
            `rgba(94, 70, 44, ${(tireRatio * 0.68).toFixed(3)})`,
          );
          treadGrad.addColorStop(1, 'rgba(94, 70, 44, 0)');
          ctx.fillStyle = treadGrad;
          ctx.beginPath();
          ctx.arc(tx, ty, baseRadius * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // 4. Glass Mineral Water Spots (windshield, rear glass, side windows)
  // -------------------------------------------------------------------------
  if (effective.glass > 10) {
    const wsRatio = effective.glass / 100;
    const spotCount = Math.round(16 + wsRatio * (waterSpots.length - 16));
    const scaleFactor = clamp(w / 940, 0.55, 1.45);

    for (let i = 0; i < spotCount; i += 1) {
      const ws = waterSpots[i];
      if (!ws) continue;
      const facing = ws.nw * cosT - ws.nu * sinT + ws.upBias;
      const vis = smoothstep(0.05, 0.42, facing);
      if (vis <= 0.02) continue;

      const p = projectVehicleLocalPoint(ws.u, ws.v, ws.w, sinT, cosT, bounds);
      const wx = p.normX * w;
      const wy = p.normY * h;
      const wr = ws.r * scaleFactor;
      const foreshorten = clamp(facing, 0.35, 1);

      ctx.save();
      ctx.translate(wx, wy);
      ctx.fillStyle = `rgba(226, 232, 240, ${((0.08 + wsRatio * 0.14) * vis).toFixed(3)})`;
      ctx.strokeStyle = `rgba(203, 213, 225, ${((0.3 + wsRatio * 0.54) * vis).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.8, 1.1 * scaleFactor);
      ctx.beginPath();
      ctx.ellipse(0, 0, wr * foreshorten, wr, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // 5. Front Bumper Bug Splatters (strictly culled when rear faces viewer!)
  // -------------------------------------------------------------------------
  const frontFacing = cosT;
  const bugVisibility = smoothstep(-0.1, 0.25, frontFacing);
  if (effective.bumper > 10 && bugVisibility > 0.02) {
    const bugRatio = effective.bumper / 100;
    const bugCount = Math.round(12 + bugRatio * (bugSplats.length - 12));
    const foreshortenX = Math.max(0.28, frontFacing);
    const scaleFactor = clamp(w / 940, 0.55, 1.45);

    for (let i = 0; i < bugCount; i += 1) {
      const bug = bugSplats[i];
      if (!bug) continue;
      const p = projectVehicleLocalPoint(
        bug.u,
        bug.v,
        bug.w,
        sinT,
        cosT,
        bounds,
      );
      const bx = p.normX * w;
      const by = p.normY * h;
      const alpha = (0.42 + bugRatio * 0.48) * bugVisibility;

      ctx.fillStyle = bug.amber
        ? `rgba(113, 63, 18, ${alpha.toFixed(3)})`
        : `rgba(161, 98, 7, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(
        bx,
        by,
        bug.r * foreshortenX * scaleFactor,
        bug.r * scaleFactor,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }

  // -------------------------------------------------------------------------
  // 6. Extreme Dirt (>=75%): 3D-anchored bird-dropping / sap spots on hood/roof
  // -------------------------------------------------------------------------
  const topExtreme = Math.max(effective.hood, effective.roof);
  if (dirt.overallDirtScore >= 75 || topExtreme >= 75) {
    const dropCount =
      dirt.overallDirtScore >= 90 || topExtreme >= 90 ? 3 : 2;
    const scaleFactor = clamp(w / 940, 0.55, 1.45);

    for (let i = 0; i < dropCount; i += 1) {
      const drop = birdDrops[i];
      if (!drop) continue;
      const isHoodDrop = drop.w > 0.15;
      const dropVis = isHoodDrop ? smoothstep(-0.45, 0.2, cosT) : 1;
      if (dropVis <= 0.05) continue;

      const p = projectVehicleLocalPoint(
        drop.u,
        drop.v,
        drop.w,
        sinT,
        cosT,
        bounds,
      );
      const dx = p.normX * w;
      const dy = p.normY * h;

      ctx.fillStyle = `rgba(241, 245, 235, ${(0.82 * dropVis).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(
        dx,
        dy,
        drop.rx * scaleFactor,
        drop.ry * scaleFactor,
        drop.rot,
        0,
        Math.PI * 2,
      );
      ctx.fill();

      ctx.fillStyle = `rgba(82, 74, 58, ${(0.72 * dropVis).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(dx + 1, dy, 2.2 * scaleFactor, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Clip ALL drawn dirt strictly to the car's opaque silhouette!
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(carMaskImg, 0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
}
