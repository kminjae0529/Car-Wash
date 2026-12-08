import {
  COATING_PRODUCT_PRESETS,
  type CoatingProductPreset,
} from '@/lib/wash-log-storage';
import type { SurfaceMaterialId, WashProduct } from '@/types/wash';

export type StarterKitTier = 'light' | 'balanced' | 'thorough';

export interface StarterKitItem {
  roleLabel: string;
  product: WashProduct;
  minKrw: number;
  maxKrw: number;
}

export interface StarterKitPlan {
  tier: StarterKitTier;
  tierLabel: string;
  summary: string;
  items: StarterKitItem[];
  minTotalKrw: number;
  maxTotalKrw: number;
}

export function parsePriceRangeKrw(priceRangeKrw: string): {
  minKrw: number;
  maxKrw: number;
} {
  const matches = priceRangeKrw.match(/\d[\d,]*/g);
  if (!matches || matches.length === 0) {
    return { minKrw: 15_000, maxKrw: 25_000 };
  }
  const nums = matches
    .map((m) => Number.parseInt(m.replace(/,/g, ''), 10))
    .filter((n) => Number.isFinite(n) && n >= 1000);
  if (nums.length === 0) {
    return { minKrw: 15_000, maxKrw: 25_000 };
  }
  const minKrw = Math.min(...nums);
  const maxKrw = Math.max(...nums);
  return { minKrw, maxKrw };
}

export function buildSafeStarterKit(
  recommendedProducts: readonly WashProduct[],
  tier: StarterKitTier,
): StarterKitPlan {
  const usedIds = new Set<string>();
  const pickByCategories = (
    roleLabel: string,
    categories: readonly WashProduct['category'][],
  ): StarterKitItem | null => {
    const found = recommendedProducts.find(
      (p) => !usedIds.has(p.id) && categories.includes(p.category),
    );
    if (!found) return null;
    usedIds.add(found.id);
    const { minKrw, maxKrw } = parsePriceRangeKrw(found.priceRangeKrw);
    return { roleLabel, product: found, minKrw, maxKrw };
  };

  const candidates: Array<StarterKitItem | null> = [];

  if (tier === 'light') {
    candidates.push(
      pickByCategories('기본 세정', ['car_shampoo', 'rinseless', 'leather_interior', 'glass_care']),
      pickByCategories('도장 보호 마무리', ['sealant_qd', 'wheel_tire', 'glass_care']),
    );
  } else if (tier === 'balanced') {
    candidates.push(
      pickByCategories('1단계 프리워시', ['prewash', 'decontamination']),
      pickByCategories('2단계 본세차', ['car_shampoo', 'rinseless']),
      pickByCategories('3단계 휠·철분 케어', ['wheel_tire', 'decontamination']),
      pickByCategories('4단계 보호 코팅', ['sealant_qd']),
    );
  } else {
    candidates.push(
      pickByCategories('1단계 프리워시', ['prewash']),
      pickByCategories('2단계 본세차', ['car_shampoo', 'rinseless']),
      pickByCategories('3단계 철분·휠 케어', ['decontamination', 'wheel_tire']),
      pickByCategories('4단계 도장 코팅', ['sealant_qd']),
      pickByCategories('5단계 유리·실내 케어', ['glass_care', 'leather_interior']),
    );
  }

  const items = candidates.filter((x): x is StarterKitItem => x !== null);
  // Guarantee at least 1 item from safe recommendedProducts if category set was specialized (e.g. leather/glass)
  if (items.length === 0 && recommendedProducts.length > 0) {
    for (const p of recommendedProducts.slice(0, tier === 'light' ? 2 : 3)) {
      const { minKrw, maxKrw } = parsePriceRangeKrw(p.priceRangeKrw);
      items.push({ roleLabel: p.categoryLabelKo, product: p, minKrw, maxKrw });
    }
  }

  const minTotalKrw = items.reduce((acc, item) => acc + item.minKrw, 0);
  const maxTotalKrw = items.reduce((acc, item) => acc + item.maxKrw, 0);

  const meta: Record<StarterKitTier, { tierLabel: string; summary: string }> = {
    light: {
      tierLabel: '가볍게 시작',
      summary: '처음 세차를 시작할 때 꼭 필요한 핵심 2종만 안전하게 구성했습니다.',
    },
    balanced: {
      tierLabel: '표준 관리 세트',
      summary: '프리워시부터 본세차·휠·마무리 코팅까지 가장 균형 잡힌 구성입니다.',
    },
    thorough: {
      tierLabel: '풀 케어 구성',
      summary: '도장·휠·유리/실내까지 한 번에 체계적으로 관리하는 구성입니다.',
    },
  };

  return {
    tier,
    tierLabel: meta[tier].tierLabel,
    summary: meta[tier].summary,
    items,
    minTotalKrw,
    maxTotalKrw,
  };
}

export type WaterBeadingState = 'strong' | 'weak' | 'flat';
export type ParkingEnvironment = 'indoor' | 'mixed' | 'outdoor';
export type WashFrequency = 'weekly' | 'biweekly' | 'monthly_plus';

export interface CoatingSelfCheckInput {
  beading: WaterBeadingState;
  parking: ParkingEnvironment;
  washFreq: WashFrequency;
  materialId: SurfaceMaterialId;
}

export interface CoatingSelfCheckResult {
  healthScore: number;
  status: 'healthy' | 'refresh_soon' | 'recoat_needed';
  statusLabel: string;
  advice: string;
  recommendedPreset: CoatingProductPreset;
  suggestedReminderDays: number;
}

export function evaluateCoatingSelfCheck(
  input: CoatingSelfCheckInput,
): CoatingSelfCheckResult {
  let score = 80;
  if (input.beading === 'strong') score += 15;
  else if (input.beading === 'weak') score -= 25;
  else score -= 50;

  if (input.parking === 'outdoor') score -= 15;
  else if (input.parking === 'mixed') score -= 5;
  else score += 5;

  if (input.washFreq === 'monthly_plus') score -= 10;
  else if (input.washFreq === 'weekly') score += 5;

  const healthScore = Math.max(10, Math.min(100, score));

  const findPreset = (id: string): CoatingProductPreset =>
    COATING_PRODUCT_PRESETS.find((p) => p.id === id) ??
    COATING_PRODUCT_PRESETS[0]!;

  let recommendedPreset: CoatingProductPreset;
  if (input.materialId === 'matte-paint') {
    recommendedPreset = findPreset('gyeon-q2m-cure-matte');
  } else if (input.materialId === 'ppf') {
    recommendedPreset = findPreset('xpel-ceramic-boost');
  } else if (input.parking === 'outdoor' && input.beading !== 'strong') {
    recommendedPreset = findPreset('turtlewax-hybrid-ceramic');
  } else if (input.beading === 'flat') {
    recommendedPreset = findPreset('gyeon-q2m-wetcoat');
  } else if (input.beading === 'weak') {
    recommendedPreset = findPreset('sonax-bsd');
  } else {
    recommendedPreset = findPreset('bullsone-crystal-coat-plus');
  }

  const suggestedReminderDays = Math.max(
    14,
    recommendedPreset.durationDays - 14,
  );

  if (healthScore >= 70) {
    return {
      healthScore,
      status: 'healthy',
      statusLabel: '보호막 양호 · 유지 세차 권장',
      advice:
        '현재 발수·방오층이 잘 살아 있습니다. pH 중성 카샴푸 위주로 관리하고 가벼운 부스터로 광택만 유지해 주세요.',
      recommendedPreset,
      suggestedReminderDays,
    };
  }
  if (healthScore >= 40) {
    return {
      healthScore,
      status: 'refresh_soon',
      statusLabel: '발수력 저하 · 보강 시기',
      advice:
        '도장 보호막이 서서히 약해지고 있습니다. 다음 세차 시 물기 제거 후 실런트/QD를 한 번 레이어링하면 방오력이 회복됩니다.',
      recommendedPreset,
      suggestedReminderDays,
    };
  }
  return {
    healthScore,
    status: 'recoat_needed',
    statusLabel: '코팅 재시공 필요',
    advice:
      '물방울이 퍼지는 상태로 오염물 고착 위험이 높습니다. 프리워시·철분 제거 후 지속력이 긴 코팅제로 새로 보호막을 올려 주세요.',
    recommendedPreset,
    suggestedReminderDays,
  };
}
