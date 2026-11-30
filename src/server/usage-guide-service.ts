import { WASH_PRODUCT_BY_ID } from '@/data';
import type { DilutionRatio, WashProduct } from '@/types/wash';
import { cloneDomainValue } from './catalog-service';

export interface DilutionCalculationOptions {
  pirPercent?: number;
}

export interface DilutionCalculationResult {
  productMl: number;
  waterMl: number;
  formulaNote: string;
}

function round1(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  const scaled = value * 10;
  if (!Number.isFinite(scaled)) {
    return value;
  }
  const rounded = Math.round(scaled) / 10;
  return rounded === 0 ? 0 : rounded;
}

export function getProductGuideById(productId: string): WashProduct | undefined {
  const trimmed = productId.trim();
  if (trimmed.length === 0) {
    return undefined;
  }
  const product = WASH_PRODUCT_BY_ID.get(trimmed);
  return product ? cloneDomainValue(product) : undefined;
}

export function calculateDilutionAmount(
  ratio: DilutionRatio,
  waterVolumeMl: number,
  options?: DilutionCalculationOptions
): DilutionCalculationResult {
  if (!Number.isFinite(waterVolumeMl) || waterVolumeMl <= 0) {
    return {
      productMl: 0,
      waterMl: 0,
      formulaNote:
        ratio.type === 'rtu'
          ? '원액 사용 (RTU) — 0보다 큰 기준 용량(mL)을 입력해 주세요.'
          : '물 용량은 0보다 큰 유한한 값이어야 합니다.',
    };
  }

  if (ratio.type === 'rtu') {
    const productMl = round1(waterVolumeMl);
    return {
      productMl,
      waterMl: 0,
      formulaNote: `희석 없이 원액 그대로 사용 (RTU · 기준 용량 ${productMl}mL, 물 추가 없음)`,
    };
  }

  if (ratio.type === 'ratio') {
    const denominator = ratio.ratioDenominator;
    if (
      denominator === undefined ||
      !Number.isFinite(denominator) ||
      denominator <= 0
    ) {
      return {
        productMl: 0,
        waterMl: round1(waterVolumeMl),
        formulaNote: '유효하지 않은 희석 비율입니다.',
      };
    }

    const waterMl = round1(waterVolumeMl);
    const rawProductMl = waterVolumeMl / denominator;
    if (!Number.isFinite(rawProductMl)) {
      return {
        productMl: 0,
        waterMl,
        formulaNote: '계산 가능한 범위를 초과한 희석 비율입니다.',
      };
    }
    const productMl = round1(rawProductMl);
    return {
      productMl,
      waterMl,
      formulaNote: `1:${denominator} 희석 기준 (물 ${waterMl}mL당 원액 ${productMl}mL)`,
    };
  }

  // ratio.type === 'pir_percent'
  const defaultPir = ratio.pirMinPercent ?? 1;
  const rawPir = options?.pirPercent ?? defaultPir;

  if (!Number.isFinite(rawPir) || rawPir <= 0) {
    return {
      productMl: 0,
      waterMl: round1(waterVolumeMl),
      formulaNote: 'PIR(%)는 0보다 큰 유한한 값이어야 합니다.',
    };
  }

  const effectivePir = Math.min(100, rawPir);
  const waterMl = round1(waterVolumeMl);
  const productMl = round1(waterVolumeMl * (effectivePir / 100));

  let rangeNote = '';
  if (
    ratio.pirMinPercent !== undefined &&
    ratio.pirMaxPercent !== undefined
  ) {
    const minMl = round1(waterVolumeMl * (ratio.pirMinPercent / 100));
    const maxMl = round1(waterVolumeMl * (ratio.pirMaxPercent / 100));
    rangeNote = ` · 권장 범위 ${ratio.pirMinPercent}%~${ratio.pirMaxPercent}% (${minMl}mL~${maxMl}mL)`;
  } else if (ratio.pirMinPercent !== undefined) {
    const minMl = round1(waterVolumeMl * (ratio.pirMinPercent / 100));
    rangeNote = ` · 최소 권장 ${ratio.pirMinPercent}% (${minMl}mL)`;
  }

  return {
    productMl,
    waterMl,
    formulaNote: `PIR ${effectivePir}% 기준 (총 토출량 ${waterMl}mL당 원액 ${productMl}mL${rangeNote})`,
  };
}
