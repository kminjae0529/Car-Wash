import {
  CAR_PART_IDS,
  type CarAngleId,
  type CarPartId,
  type DirtAnalysisResult,
  type PartDirtLevels,
  type ProductCategory,
  type SurfaceMaterialId,
} from '@/types/wash';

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

export interface CarPartMeta {
  id: CarPartId;
  labelKo: string;
  shortLabelKo: string;
  dirtTypeKo: string;
  preferredAngle: CarAngleId;
  materialHint: SurfaceMaterialId;
  categoryHint: ProductCategory;
  legacyMetricKey:
    | 'dustLevel'
    | 'mudLevel'
    | 'waterSpotLevel'
    | 'bugLevel'
    | 'wheelDustLevel';
}

export const CAR_PART_META: readonly CarPartMeta[] = [
  {
    id: 'hood',
    labelKo: '본닛',
    shortLabelKo: '본닛',
    dirtTypeKo: '먼지·꽃가루',
    preferredAngle: 'front',
    materialHint: 'gloss-paint',
    categoryHint: 'car_shampoo',
    legacyMetricKey: 'dustLevel',
  },
  {
    id: 'wheel',
    labelKo: '휠',
    shortLabelKo: '휠',
    dirtTypeKo: '브레이크 분진',
    preferredAngle: 'right',
    materialHint: 'wheels-tires',
    categoryHint: 'wheel_tire',
    legacyMetricKey: 'wheelDustLevel',
  },
  {
    id: 'tire',
    labelKo: '타이어',
    shortLabelKo: '타이어',
    dirtTypeKo: '갈변·도로 오염',
    preferredAngle: 'right',
    materialHint: 'wheels-tires',
    categoryHint: 'wheel_tire',
    legacyMetricKey: 'wheelDustLevel',
  },
  {
    id: 'door',
    labelKo: '도어',
    shortLabelKo: '도어',
    dirtTypeKo: '진흙·도로 유막',
    preferredAngle: 'right',
    materialHint: 'gloss-paint',
    categoryHint: 'decontamination',
    legacyMetricKey: 'mudLevel',
  },
  {
    id: 'glass',
    labelKo: '유리',
    shortLabelKo: '유리',
    dirtTypeKo: '물때·워터스팟',
    preferredAngle: 'front',
    materialHint: 'glass',
    categoryHint: 'glass_care',
    legacyMetricKey: 'waterSpotLevel',
  },
  {
    id: 'bumper',
    labelKo: '전면 범퍼·그릴',
    shortLabelKo: '전면 범퍼',
    dirtTypeKo: '벌레·타르',
    preferredAngle: 'front',
    materialHint: 'gloss-paint',
    categoryHint: 'prewash',
    legacyMetricKey: 'bugLevel',
  },
  {
    id: 'roof',
    labelKo: '루프·트렁크',
    shortLabelKo: '루프·트렁크',
    dirtTypeKo: '먼지·새배설물',
    preferredAngle: 'rear',
    materialHint: 'gloss-paint',
    categoryHint: 'car_shampoo',
    legacyMetricKey: 'dustLevel',
  },
] as const;

export const CAR_PART_META_MAP: Record<CarPartId, CarPartMeta> = {
  hood: CAR_PART_META[0]!,
  wheel: CAR_PART_META[1]!,
  tire: CAR_PART_META[2]!,
  door: CAR_PART_META[3]!,
  glass: CAR_PART_META[4]!,
  bumper: CAR_PART_META[5]!,
  roof: CAR_PART_META[6]!,
};

function clampScore(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

function isPartDirtLevels(value: unknown): value is PartDirtLevels {
  if (!value || typeof value !== 'object') {
    return false;
  }
  return CAR_PART_IDS.every(
    (partId) => typeof (value as Record<string, unknown>)[partId] === 'number',
  );
}

export function getPartDirtLevels(
  dirt: Pick<
    DirtAnalysisResult,
    | 'partDirt'
    | 'dustLevel'
    | 'mudLevel'
    | 'waterSpotLevel'
    | 'bugLevel'
    | 'wheelDustLevel'
  >,
): PartDirtLevels {
  if (dirt.partDirt) {
    return {
      hood: clampScore(dirt.partDirt.hood),
      wheel: clampScore(dirt.partDirt.wheel),
      tire: clampScore(dirt.partDirt.tire),
      door: clampScore(dirt.partDirt.door),
      glass: clampScore(dirt.partDirt.glass),
      bumper: clampScore(dirt.partDirt.bumper),
      roof: clampScore(dirt.partDirt.roof),
    };
  }
  return {
    hood: clampScore(dirt.dustLevel),
    wheel: clampScore(dirt.wheelDustLevel),
    tire: clampScore(dirt.wheelDustLevel * 0.92),
    door: clampScore(dirt.mudLevel),
    glass: clampScore(dirt.waterSpotLevel),
    bumper: clampScore(dirt.bugLevel),
    roof: clampScore(dirt.dustLevel * 0.92),
  };
}

function computeOverallScoreFromPartDirt(partDirt: PartDirtLevels): number {
  return clampScore(
    partDirt.hood * 0.18 +
      partDirt.door * 0.2 +
      partDirt.glass * 0.14 +
      partDirt.bumper * 0.12 +
      partDirt.wheel * 0.13 +
      partDirt.tire * 0.11 +
      partDirt.roof * 0.12,
  );
}

function resolveHintsForPart(
  partId: CarPartId,
  partScore: number,
): {
  recommendedMaterialHint: SurfaceMaterialId;
  recommendedCategoryHint: ProductCategory;
  partActionText: string;
} {
  switch (partId) {
    case 'wheel':
      return {
        recommendedMaterialHint: 'wheels-tires',
        recommendedCategoryHint: 'wheel_tire',
        partActionText:
          '알로이 휠 전용 철분/분진 클리너와 휠 브러시로 브레이크 분진을 먼저 세정하세요.',
      };
    case 'tire':
      return {
        recommendedMaterialHint: 'wheels-tires',
        recommendedCategoryHint: 'wheel_tire',
        partActionText:
          '타이어 갈변 전용 클리너로 사이드월을 브러싱 세정한 뒤 전용 드레싱으로 보호하세요.',
      };
    case 'glass':
      return {
        recommendedMaterialHint: 'glass',
        recommendedCategoryHint: 'glass_care',
        partActionText:
          '유리 전용 세정제 및 유막·워터스팟 제거제로 시야 방해 얼룩을 맑게 정리하세요.',
      };
    case 'bumper':
      return {
        recommendedMaterialHint: 'gloss-paint',
        recommendedCategoryHint: 'prewash',
        partActionText:
          '전면 범퍼·그릴의 벌레 자국과 타르를 프리워시(버그 리무버/스노우폼)로 불린 뒤 고압수로 헹구세요.',
      };
    case 'door':
      return {
        recommendedMaterialHint: 'gloss-paint',
        recommendedCategoryHint:
          partScore >= 60 ? 'decontamination' : 'prewash',
        partActionText:
          partScore >= 60
            ? '도어 하단 진흙·철분·타르 고착 오염은 프리워시 후 철분/디컨 케어와 2버킷 세차를 병행하세요.'
            : '도어 하단 흙탕물은 프리워시로 1차 불린 뒤 미트질 시 하부 전용 미트로 분리 세차하세요.',
      };
    case 'hood':
    case 'roof':
      return {
        recommendedMaterialHint: 'gloss-paint',
        recommendedCategoryHint:
          partScore >= 65 ? 'decontamination' : 'car_shampoo',
        partActionText:
          partScore >= 65
            ? '본닛·루프에 쌓인 고착 먼지와 산성 오염은 프리워시·철분 제거 후 고윤활 카샴푸로 정밀 세차하세요.'
            : '고윤활 중성 카샴푸 2버킷 세차 또는 린스리스 워시로 수평면 먼지를 안전하게 제거하세요.',
      };
  }
}

export function describeDirtStatus(
  input:
    | number
    | PartDirtLevels
    | Pick<
        DirtAnalysisResult,
        | 'overallDirtScore'
        | 'partDirt'
        | 'dustLevel'
        | 'mudLevel'
        | 'waterSpotLevel'
        | 'bugLevel'
        | 'wheelDustLevel'
      >,
  partDirtOverride?: PartDirtLevels,
): {
  statusLabel: string;
  summary: string;
  recommendedAction: string;
  recommendedMaterialHint: SurfaceMaterialId;
  recommendedCategoryHint: ProductCategory;
} {
  let score: number;
  let partDirt: PartDirtLevels | null = partDirtOverride ?? null;

  if (typeof input === 'number') {
    score = clampScore(input);
  } else if (isPartDirtLevels(input)) {
    partDirt = getPartDirtLevels({
      partDirt: input,
      dustLevel: input.hood,
      mudLevel: input.door,
      waterSpotLevel: input.glass,
      bugLevel: input.bumper,
      wheelDustLevel: input.wheel,
    });
    score = computeOverallScoreFromPartDirt(partDirt);
  } else {
    score = clampScore(input.overallDirtScore);
    partDirt = partDirt ?? getPartDirtLevels(input);
  }

  if (!partDirt) {
    if (score <= 15) {
      return {
        statusLabel: '매우 깨끗함',
        summary: '도장면 광택과 유리 시야가 깔끔한 최상 상태입니다.',
        recommendedAction:
          '가벼운 퀵 디테일러(QD) 또는 먼지털이 수준의 관리만 권장합니다.',
        recommendedMaterialHint: 'gloss-paint',
        recommendedCategoryHint: 'sealant_qd',
      };
    }
    if (score <= 40) {
      return {
        statusLabel: '가벼운 일상 먼지',
        summary:
          '주차 중 쌓인 미세먼지·꽃가루와 가벼운 주행 오염이 감지되었습니다.',
        recommendedAction:
          '고압수 예비 세척 후 중성 카샴푸 2버킷 세차 또는 린스리스 워시를 권장합니다.',
        recommendedMaterialHint: 'gloss-paint',
        recommendedCategoryHint: 'car_shampoo',
      };
    }
    if (score <= 70) {
      return {
        statusLabel: '세차 권장 (오염 누적)',
        summary:
          '하단 진흙·빗물 얼룩과 전면 벌레자국/휠 분진이 눈에 띄게 쌓여 있습니다.',
        recommendedAction:
          '프리워시(APC/스노우폼)로 1차 오염을 불린 뒤 본세차 + 휠 클리너 사용을 권장합니다.',
        recommendedMaterialHint: 'wheels-tires',
        recommendedCategoryHint: 'wheel_tire',
      };
    }
    return {
      statusLabel: '긴급 풀 디테일링 필요',
      summary:
        '강한 진흙 튐·고착 물때·철분/분진이 광범위하게 감지되어 도장 손상 위험이 있습니다.',
      recommendedAction:
        '즉시 고압수 + 프리워시 스노우폼 + 벌레/철분 제거 후 2버킷 정밀 손세차를 진행하세요.',
      recommendedMaterialHint: 'wheels-tires',
      recommendedCategoryHint: 'wheel_tire',
    };
  }

  const rankedParts = CAR_PART_IDS.map((id) => ({
    id,
    score: clampScore(partDirt[id]),
    meta: CAR_PART_META_MAP[id],
  })).sort((a, b) => b.score - a.score);

  const topPart = rankedParts[0]!;
  const dirtyParts = rankedParts.filter((p) => p.score >= 20).slice(0, 3);

  if (score <= 15 && topPart.score < 20) {
    return {
      statusLabel: '매우 깨끗함',
      summary:
        '본닛·휠·타이어·도어·유리 전 부위가 깔끔한 최상 상태입니다.',
      recommendedAction:
        '가벼운 퀵 디테일러(QD) 또는 먼지털이 수준의 관리만 권장합니다.',
      recommendedMaterialHint: 'gloss-paint',
      recommendedCategoryHint: 'sealant_qd',
    };
  }

  const hints = resolveHintsForPart(topPart.id, topPart.score);
  const topListText =
    dirtyParts.length > 0
      ? dirtyParts.map((p) => `${p.meta.shortLabelKo}(${p.score}%)`).join('·')
      : `${topPart.meta.shortLabelKo}(${topPart.score}%)`;

  if (score <= 15 && topPart.score >= 20) {
    return {
      statusLabel:
        topPart.score >= 60 ? '국소 집중 세차 필요' : '가벼운 부분 오염',
      summary: `${topListText} 부위 중심의 국소 오염이 설정되었습니다.`,
      recommendedAction: hints.partActionText,
      recommendedMaterialHint: hints.recommendedMaterialHint,
      recommendedCategoryHint: hints.recommendedCategoryHint,
    };
  }

  if (score <= 40) {
    return {
      statusLabel:
        topPart.score >= 70 ? '집중 부위 세차 권장' : '가벼운 일상 먼지',
      summary: `${topListText} 중심으로 가벼운 주행·주차 오염이 누적되었습니다.`,
      recommendedAction: hints.partActionText,
      recommendedMaterialHint: hints.recommendedMaterialHint,
      recommendedCategoryHint: hints.recommendedCategoryHint,
    };
  }

  if (score <= 70) {
    return {
      statusLabel: '세차 권장 (오염 누적)',
      summary: `${topListText} 부위를 중심으로 오염이 눈에 띄게 쌓여 있습니다.`,
      recommendedAction: hints.partActionText,
      recommendedMaterialHint: hints.recommendedMaterialHint,
      recommendedCategoryHint: hints.recommendedCategoryHint,
    };
  }

  return {
    statusLabel: '긴급 풀 디테일링 필요',
    summary: `${topListText} 등 전방위 고착 오염이 심해 도장·부품 손상 방지를 위한 즉각 세차가 필요합니다.`,
    recommendedAction: hints.partActionText,
    recommendedMaterialHint: hints.recommendedMaterialHint,
    recommendedCategoryHint: hints.recommendedCategoryHint,
  };
}

export function createPartDirtResult(
  partDirtInput: Partial<PartDirtLevels> | PartDirtLevels,
  note?: string,
  analyzedAt = new Date().toISOString(),
): DirtAnalysisResult {
  const partDirt: PartDirtLevels = {
    hood: clampScore(partDirtInput.hood ?? 0),
    wheel: clampScore(partDirtInput.wheel ?? 0),
    tire: clampScore(partDirtInput.tire ?? 0),
    door: clampScore(partDirtInput.door ?? 0),
    glass: clampScore(partDirtInput.glass ?? 0),
    bumper: clampScore(partDirtInput.bumper ?? 0),
    roof: clampScore(partDirtInput.roof ?? 0),
  };

  const dustLevel = clampScore(partDirt.hood * 0.65 + partDirt.roof * 0.35);
  const mudLevel = partDirt.door;
  const waterSpotLevel = partDirt.glass;
  const bugLevel = partDirt.bumper;
  const wheelDustLevel = clampScore(
    Math.max(partDirt.wheel, partDirt.tire) * 0.65 +
      Math.min(partDirt.wheel, partDirt.tire) * 0.35,
  );
  const overallDirtScore = computeOverallScoreFromPartDirt(partDirt);
  const info = describeDirtStatus(overallDirtScore, partDirt);
  const trimmedNote = note?.trim();

  return {
    overallDirtScore,
    cleanlinessScore: 100 - overallDirtScore,
    statusLabel: info.statusLabel,
    dustLevel,
    mudLevel,
    waterSpotLevel,
    bugLevel,
    wheelDustLevel,
    partDirt,
    summary: trimmedNote ? `${info.summary} (${trimmedNote})` : info.summary,
    recommendedAction: info.recommendedAction,
    recommendedMaterialHint: info.recommendedMaterialHint,
    recommendedCategoryHint: info.recommendedCategoryHint,
    analyzedAt,
  };
}

export function analyzeDirtFromPixelMetrics(
  metrics: PixelMetrics,
  analyzedAt = new Date().toISOString(),
): DirtAnalysisResult {
  const mudLevel = clampScore(
    metrics.brownishRatio * 220 + metrics.lowerDarkRatio * 35,
  );
  const dustLevel = clampScore(
    metrics.dustyRatio * 145 +
      (1 - Math.abs(metrics.avgBrightness - 0.55) * 1.4) * 18,
  );
  const waterSpotLevel = clampScore(metrics.speckleVariance * 155);
  const bugLevel = clampScore(
    metrics.speckleVariance * 95 + metrics.brownishRatio * 80,
  );
  const wheelDustLevel = clampScore(
    metrics.lowerDarkRatio * 135 + metrics.brownishRatio * 60,
  );

  const partDirt: PartDirtLevels = {
    hood: dustLevel,
    roof: clampScore(dustLevel * 0.92),
    door: mudLevel,
    glass: waterSpotLevel,
    bumper: bugLevel,
    wheel: wheelDustLevel,
    tire: clampScore(wheelDustLevel * 0.94),
  };

  const weighted =
    mudLevel * 0.28 +
    dustLevel * 0.27 +
    waterSpotLevel * 0.18 +
    bugLevel * 0.12 +
    wheelDustLevel * 0.15;

  const overallDirtScore = clampScore(weighted);
  const cleanlinessScore = 100 - overallDirtScore;
  const info = describeDirtStatus(overallDirtScore, partDirt);

  return {
    overallDirtScore,
    cleanlinessScore,
    statusLabel: info.statusLabel,
    dustLevel,
    mudLevel,
    waterSpotLevel,
    bugLevel,
    wheelDustLevel,
    partDirt,
    summary: info.summary,
    recommendedAction: info.recommendedAction,
    recommendedMaterialHint: info.recommendedMaterialHint,
    recommendedCategoryHint: info.recommendedCategoryHint,
    analyzedAt,
  };
}

export function createManualDirtResult(
  overallDirtScore: number,
  analyzedAt = new Date().toISOString(),
): DirtAnalysisResult {
  const score = clampScore(overallDirtScore);
  const dustLevel = clampScore(score * 1.05);
  const mudLevel = clampScore(score * 0.92);
  const waterSpotLevel = clampScore(score * 0.85);
  const bugLevel = clampScore(score * 0.72);
  const wheelDustLevel = clampScore(score * 0.98);
  const partDirt: PartDirtLevels = {
    hood: dustLevel,
    roof: clampScore(score * 0.96),
    door: mudLevel,
    glass: waterSpotLevel,
    bumper: bugLevel,
    wheel: wheelDustLevel,
    tire: clampScore(score * 0.9),
  };
  const info = describeDirtStatus(score, partDirt);

  return {
    overallDirtScore: score,
    cleanlinessScore: 100 - score,
    statusLabel: info.statusLabel,
    dustLevel,
    mudLevel,
    waterSpotLevel,
    bugLevel,
    wheelDustLevel,
    partDirt,
    summary: info.summary,
    recommendedAction: info.recommendedAction,
    recommendedMaterialHint: info.recommendedMaterialHint,
    recommendedCategoryHint: info.recommendedCategoryHint,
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

  const partDirt: PartDirtLevels = {
    hood: dustLevel,
    roof: clampScore(dustLevel * 0.92),
    door: mudLevel,
    glass: waterSpotLevel,
    bumper: bugLevel,
    wheel: wheelDustLevel,
    tire: clampScore(wheelDustLevel * 0.94),
  };

  const overallDirtScore = clampScore(
    mudLevel * 0.28 +
      dustLevel * 0.27 +
      waterSpotLevel * 0.18 +
      bugLevel * 0.12 +
      wheelDustLevel * 0.15,
  );
  const info = describeDirtStatus(overallDirtScore, partDirt);

  return {
    overallDirtScore,
    cleanlinessScore: 100 - overallDirtScore,
    statusLabel: info.statusLabel,
    dustLevel,
    mudLevel,
    waterSpotLevel,
    bugLevel,
    wheelDustLevel,
    partDirt,
    summary: info.summary,
    recommendedAction: info.recommendedAction,
    recommendedMaterialHint: info.recommendedMaterialHint,
    recommendedCategoryHint: info.recommendedCategoryHint,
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

export async function analyzeCarPhotoFile(
  file: File,
): Promise<DirtAnalysisResult> {
  const img = await loadImageElement(file);
  const sampleWidth = 128;
  const sampleHeight = Math.max(
    64,
    Math.min(
      128,
      Math.round((img.height / Math.max(1, img.width)) * sampleWidth),
    ),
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
      if (
        r > g + 10 &&
        g >= b &&
        r > 55 &&
        r < 200 &&
        sat > 0.15 &&
        sat < 0.72
      ) {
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
    speckleVariance: Math.min(
      1,
      (speckleDiffSum / Math.max(1, specklePairs)) * 4.2,
    ),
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
