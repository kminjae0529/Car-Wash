import type { DirtAnalysisResult, SurfaceMaterialId } from '@/types/wash';

export interface PixelMetrics {
  /** Ratio (0..1) of brownish/earthy pixels (mud/road film) mostly in lower body */
  brownishRatio: number;
  /** Ratio (0..1) of muted/dusty grey-beige pixels */
  dustyRatio: number;
  /** Normalized local luminance contrast/speckle variance (0..1) for water spots & bugs */
  speckleVariance: number;
  /** Ratio (0..1) of very dark/sooty pixels in lower wheel zones */
  lowerDarkRatio: number;
  /** Average brightness (0..1) */
  avgBrightness: number;
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function describeDirtStatus(overallDirtScore: number): {
  statusLabel: string;
  summary: string;
  recommendedAction: string;
  recommendedMaterialHint: SurfaceMaterialId;
} {
  const score = clampScore(overallDirtScore);
  if (score <= 15) {
    return {
      statusLabel: '매우 깨끗함',
      summary: '도장면 광택과 유리 시야가 깔끔한 최상 상태입니다.',
      recommendedAction: '가벼운 퀵 디테일러(QD) 또는 먼지털이 수준의 관리만 권장합니다.',
      recommendedMaterialHint: 'gloss-paint',
    };
  }
  if (score <= 40) {
    return {
      statusLabel: '가벼운 일상 먼지',
      summary: '주차 중 쌓인 미세먼지·꽃가루와 가벼운 주행 오염이 감지되었습니다.',
      recommendedAction: '고압수 예비 세척 후 중성 카샴푸 2버킷 세차 또는 린스리스 워시를 권장합니다.',
      recommendedMaterialHint: 'gloss-paint',
    };
  }
  if (score <= 70) {
    return {
      statusLabel: '세차 권장 (오염 누적)',
      summary: '하단 진흙·빗물 얼룩과 전면 벌레자국/휠 분진이 눈에 띄게 쌓여 있습니다.',
      recommendedAction: '프리워시(APC/스노우폼)로 1차 오염을 불린 뒤 본세차 + 휠 클리너 사용을 권장합니다.',
      recommendedMaterialHint: 'wheels-tires',
    };
  }
  return {
    statusLabel: '긴급 풀 디테일링 필요',
    summary: '강한 진흙 튐·고착 물때·철분/분진이 광범위하게 감지되어 도장 손상 위험이 있습니다.',
    recommendedAction: '즉시 고압수 + 프리워시 스노우폼 + 벌레/철분 제거 후 2버킷 정밀 손세차를 진행하세요.',
    recommendedMaterialHint: 'wheels-tires',
  };
}

export function analyzeDirtFromPixelMetrics(
  metrics: PixelMetrics,
  analyzedAt = new Date().toISOString(),
): DirtAnalysisResult {
  const mudLevel = clampScore(metrics.brownishRatio * 220 + metrics.lowerDarkRatio * 35);
  const dustLevel = clampScore(
    metrics.dustyRatio * 145 + (1 - Math.abs(metrics.avgBrightness - 0.55) * 1.4) * 18,
  );
  const waterSpotLevel = clampScore(metrics.speckleVariance * 155);
  const bugLevel = clampScore(metrics.speckleVariance * 95 + metrics.brownishRatio * 80);
  const wheelDustLevel = clampScore(metrics.lowerDarkRatio * 135 + metrics.brownishRatio * 60);

  const weighted =
    mudLevel * 0.28 +
    dustLevel * 0.27 +
    waterSpotLevel * 0.18 +
    bugLevel * 0.12 +
    wheelDustLevel * 0.15;

  const overallDirtScore = clampScore(weighted);
  const cleanlinessScore = 100 - overallDirtScore;
  const info = describeDirtStatus(overallDirtScore);

  return {
    overallDirtScore,
    cleanlinessScore,
    statusLabel: info.statusLabel,
    dustLevel,
    mudLevel,
    waterSpotLevel,
    bugLevel,
    wheelDustLevel,
    summary: info.summary,
    recommendedAction: info.recommendedAction,
    recommendedMaterialHint: info.recommendedMaterialHint,
    analyzedAt,
  };
}

export function createManualDirtResult(
  overallDirtScore: number,
  analyzedAt = new Date().toISOString(),
): DirtAnalysisResult {
  const score = clampScore(overallDirtScore);
  const info = describeDirtStatus(score);

  return {
    overallDirtScore: score,
    cleanlinessScore: 100 - score,
    statusLabel: info.statusLabel,
    dustLevel: clampScore(score * 1.05),
    mudLevel: clampScore(score * 0.92),
    waterSpotLevel: clampScore(score * 0.85),
    bugLevel: clampScore(score * 0.72),
    wheelDustLevel: clampScore(score * 0.98),
    summary: info.summary,
    recommendedAction: info.recommendedAction,
    recommendedMaterialHint: info.recommendedMaterialHint,
    analyzedAt,
  };
}

export function createCustomDirtResult(
  parts: {
    dustLevel: number;
    mudLevel: number;
    waterSpotLevel: number;
    bugLevel: number;
    wheelDustLevel: number;
  },
  analyzedAt = new Date().toISOString(),
): DirtAnalysisResult {
  const dustLevel = clampScore(parts.dustLevel);
  const mudLevel = clampScore(parts.mudLevel);
  const waterSpotLevel = clampScore(parts.waterSpotLevel);
  const bugLevel = clampScore(parts.bugLevel);
  const wheelDustLevel = clampScore(parts.wheelDustLevel);

  const overallDirtScore = clampScore(
    mudLevel * 0.28 +
      dustLevel * 0.27 +
      waterSpotLevel * 0.18 +
      bugLevel * 0.12 +
      wheelDustLevel * 0.15,
  );
  const info = describeDirtStatus(overallDirtScore);

  return {
    overallDirtScore,
    cleanlinessScore: 100 - overallDirtScore,
    statusLabel: info.statusLabel,
    dustLevel,
    mudLevel,
    waterSpotLevel,
    bugLevel,
    wheelDustLevel,
    summary: info.summary,
    recommendedAction: info.recommendedAction,
    recommendedMaterialHint: info.recommendedMaterialHint,
    analyzedAt,
  };
}

export function createCleanDirtResult(
  analyzedAt = new Date().toISOString(),
): DirtAnalysisResult {
  return createManualDirtResult(0, analyzedAt);
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('이미지를 불러올 수 없습니다.'));
    };
    img.src = objectUrl;
  });
}

export async function analyzeCarPhotoFile(file: File): Promise<DirtAnalysisResult> {
  const img = await loadImageElement(file);
  const sampleWidth = 128;
  const sampleHeight = Math.max(
    64,
    Math.min(128, Math.round((img.height / Math.max(1, img.width)) * sampleWidth)),
  );

  const canvas = document.createElement('canvas');
  canvas.width = sampleWidth;
  canvas.height = sampleHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return createManualDirtResult(48);
  }

  ctx.drawImage(img, 0, 0, sampleWidth, sampleHeight);
  const { data } = ctx.getImageData(0, 0, sampleWidth, sampleHeight);

  const totalPixels = sampleWidth * sampleHeight;
  let brownishCount = 0;
  let dustyCount = 0;
  let lowerDarkCount = 0;
  let lowerTotal = 0;
  let brightnessSum = 0;
  let speckleDiffSum = 0;
  let specklePairs = 0;

  const lowerStartY = Math.floor(sampleHeight * 0.6);

  for (let y = 0; y < sampleHeight; y += 1) {
    for (let x = 0; x < sampleWidth; x += 1) {
      const idx = (y * sampleWidth + x) * 4;
      const r = data[idx] ?? 0;
      const g = data[idx + 1] ?? 0;
      const b = data[idx + 2] ?? 0;

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      brightnessSum += lum;

      // Mud / brown-ochre road film detection
      if (r > g + 10 && g >= b && r > 55 && r < 200 && sat > 0.15 && sat < 0.72) {
        brownishCount += 1;
      }

      // Dusty hazy film detection (mid-tone low-saturation grey/beige)
      if (sat < 0.18 && lum > 0.28 && lum < 0.78) {
        dustyCount += 1;
      }

      if (y >= lowerStartY) {
        lowerTotal += 1;
        if (lum < 0.25) {
          lowerDarkCount += 1;
        }
      }

      if (x + 1 < sampleWidth) {
        const nextIdx = idx + 4;
        const nr = data[nextIdx] ?? 0;
        const ng = data[nextIdx + 1] ?? 0;
        const nb = data[nextIdx + 2] ?? 0;
        const nLum = (0.299 * nr + 0.587 * ng + 0.114 * nb) / 255;
        speckleDiffSum += Math.abs(lum - nLum);
        specklePairs += 1;
      }
    }
  }

  const metrics: PixelMetrics = {
    brownishRatio: brownishCount / Math.max(1, totalPixels),
    dustyRatio: dustyCount / Math.max(1, totalPixels),
    speckleVariance: Math.min(1, (speckleDiffSum / Math.max(1, specklePairs)) * 4.2),
    lowerDarkRatio: lowerDarkCount / Math.max(1, lowerTotal),
    avgBrightness: brightnessSum / Math.max(1, totalPixels),
  };

  return analyzeDirtFromPixelMetrics(metrics);
}

export async function resizeImageFileToDataUrl(
  file: File,
  maxDimension = 720,
  quality = 0.78,
): Promise<string> {
  const img = await loadImageElement(file);
  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height, 1));
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('브라우저 캔버스를 초기화할 수 없습니다.');
  }
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvas.toDataURL('image/jpeg', quality);
}
