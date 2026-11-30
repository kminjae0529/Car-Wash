import { describe, expect, it } from 'vitest';
import {
  calculateDilutionAmount,
  getProductGuideById,
} from '@/server/usage-guide-service';
import { WashProductSchema, type DilutionRatio } from '@/types/wash';

describe('usage-guide-service', () => {
  it('retrieves valid product guides by trimmed ID and returns undefined for missing/blank IDs', () => {
    const reset = getProductGuideById(' carpro-reset ');
    expect(reset).toBeDefined();
    expect(WashProductSchema.parse(reset).id).toBe('carpro-reset');

    expect(getProductGuideById('')).toBeUndefined();
    expect(getProductGuideById('   ')).toBeUndefined();
    expect(getProductGuideById('unknown-product-999')).toBeUndefined();
  });

  it('deep-clones returned WashProduct so mutating nested fields does not affect subsequent calls', () => {
    const first = getProductGuideById('carpro-reset');
    expect(first).toBeDefined();
    if (!first) {
      return;
    }

    const origNameKo = first.nameKo;
    const origPrecautionsLen = first.usageSummary.precautions.length;
    const origDilutionLen = first.usageDetail.dilutionRatios.length;

    first.nameKo = 'MUTATED_GUIDE_PRODUCT';
    first.usageSummary.precautions.push('MUTATED_PRECAUTION');
    first.usageDetail.dilutionRatios.push({
      method: '임의 희석',
      ratioText: '1:10',
      type: 'ratio',
      ratioDenominator: 10,
      note: 'mutated',
    });

    const second = getProductGuideById('carpro-reset');
    expect(second?.nameKo).toBe(origNameKo);
    expect(second?.usageSummary.precautions).toHaveLength(origPrecautionsLen);
    expect(second?.usageDetail.dilutionRatios).toHaveLength(origDilutionLen);
  });

  it('calculates 1-decimal dilution amounts for ratio mode (1:500, 1:256, 5:1)', () => {
    const carproReset = getProductGuideById('carpro-reset');
    const bucketRatio = carproReset?.usageDetail.dilutionRatios.find(
      (r) => r.type === 'ratio' && r.ratioDenominator === 500
    );
    expect(bucketRatio).toBeDefined();
    if (!bucketRatio) {
      return;
    }

    const res10L = calculateDilutionAmount(bucketRatio, 10000);
    expect(res10L.productMl).toBe(20);
    expect(res10L.waterMl).toBe(10000);
    expect(res10L.formulaNote).toContain('1:500');

    const onr = getProductGuideById('optimum-no-rinse');
    const onrRatio = onr?.usageDetail.dilutionRatios.find(
      (r) => r.type === 'ratio' && r.ratioDenominator === 256
    );
    expect(onrRatio).toBeDefined();
    if (!onrRatio) {
      return;
    }

    // 4000 / 256 = 15.625 -> 15.6
    const onr4L = calculateDilutionAmount(onrRatio, 4000);
    expect(onr4L.productMl).toBe(15.6);
    expect(onr4L.waterMl).toBe(4000);

    const brakeBuster = getProductGuideById('ps-brake-buster');
    const fiveToOne = brakeBuster?.usageDetail.dilutionRatios.find(
      (r) => r.type === 'ratio' && r.ratioDenominator === 5
    );
    expect(fiveToOne).toBeDefined();
    if (!fiveToOne) {
      return;
    }

    const bb500 = calculateDilutionAmount(fiveToOne, 500);
    expect(bb500.productMl).toBe(100);
    expect(bb500.waterMl).toBe(500);
  });

  it('calculates PIR percentage mode with default pirMinPercent, custom pirPercent, clamping, and recommended range note', () => {
    const touchLess = getProductGuideById('bilt-hamber-touch-less');
    const pirRatio = touchLess?.usageDetail.dilutionRatios.find(
      (r) => r.type === 'pir_percent'
    );
    expect(pirRatio).toBeDefined();
    if (!pirRatio) {
      return;
    }

    const defaultRes = calculateDilutionAmount(pirRatio, 10000);
    expect(defaultRes.productMl).toBe(50);
    expect(defaultRes.waterMl).toBe(10000);
    expect(defaultRes.formulaNote).toContain('0.5%');
    expect(defaultRes.formulaNote).toContain('2%');
    expect(defaultRes.formulaNote).toContain('50mL~200mL');

    const custom2Percent = calculateDilutionAmount(pirRatio, 10000, {
      pirPercent: 2,
    });
    expect(custom2Percent.productMl).toBe(200);
    expect(custom2Percent.waterMl).toBe(10000);

    // Clamps pirPercent > 100 to 100%
    const clamped = calculateDilutionAmount(pirRatio, 1000, {
      pirPercent: 150,
    });
    expect(clamped.productMl).toBe(1000);

    // Guards invalid pirPercent <= 0 or NaN
    const badPir = calculateDilutionAmount(pirRatio, 1000, { pirPercent: -1 });
    expect(badPir.productMl).toBe(0);
    expect(badPir.waterMl).toBe(1000);
  });

  it('handles RTU mode with zero added water and no 1:1 dilution assumption', () => {
    const cureMatte = getProductGuideById('gyeon-q2m-cure-matte');
    const rtuRatio = cureMatte?.usageDetail.dilutionRatios.find(
      (r) => r.type === 'rtu'
    );
    expect(rtuRatio).toBeDefined();
    if (!rtuRatio) {
      return;
    }

    const rtuResult = calculateDilutionAmount(rtuRatio, 250);
    expect(rtuResult.productMl).toBe(250);
    expect(rtuResult.waterMl).toBe(0);
    expect(rtuResult.formulaNote).toContain('RTU');
  });

  it('sanitizes boundary waterVolumeMl inputs (0, -500, NaN, Infinity, 20000) without NaN or Infinity', () => {
    const sampleRatio: DilutionRatio = {
      method: '버킷 세차',
      ratioText: '1:500',
      type: 'ratio',
      ratioDenominator: 500,
      note: '테스트용',
    };
    const rtuRatio: DilutionRatio = {
      method: '원액 사용',
      ratioText: 'RTU',
      type: 'rtu',
      note: '테스트용 RTU',
    };

    for (const badVolume of [0, -500, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      const ratioRes = calculateDilutionAmount(sampleRatio, badVolume);
      expect(ratioRes.productMl).toBe(0);
      expect(ratioRes.waterMl).toBe(0);
      expect(Number.isFinite(ratioRes.productMl)).toBe(true);
      expect(Number.isFinite(ratioRes.waterMl)).toBe(true);

      const rtuRes = calculateDilutionAmount(rtuRatio, badVolume);
      expect(rtuRes.productMl).toBe(0);
      expect(rtuRes.waterMl).toBe(0);
    }

    const largeRes = calculateDilutionAmount(sampleRatio, 20000);
    expect(largeRes.productMl).toBe(40);
    expect(largeRes.waterMl).toBe(20000);
  });

  it('handles extreme IEEE-754 float volumes (1e308) and extreme small denominators (1e-308) without Infinity/0 corruption', () => {
    const ratio500: DilutionRatio = {
      method: '버킷 세차',
      ratioText: '1:500',
      type: 'ratio',
      ratioDenominator: 500,
      note: '테스트용',
    };
    const extremeVolRes = calculateDilutionAmount(ratio500, 1e308);
    expect(Number.isFinite(extremeVolRes.waterMl)).toBe(true);
    expect(Number.isFinite(extremeVolRes.productMl)).toBe(true);
    expect(extremeVolRes.waterMl).toBe(1e308);
    expect(extremeVolRes.productMl).toBe(2e305);

    const tinyDenomRatio: DilutionRatio = {
      method: '극단 분모 테스트',
      ratioText: '1:1e-308',
      type: 'ratio',
      ratioDenominator: 1e-308,
      note: '테스트용',
    };
    const overflowDenomRes = calculateDilutionAmount(tinyDenomRatio, 1000);
    expect(overflowDenomRes.waterMl).toBe(1000);
    expect(overflowDenomRes.productMl).toBe(0);
    expect(Number.isFinite(overflowDenomRes.productMl)).toBe(true);
    expect(overflowDenomRes.formulaNote).toContain('범위');

    const rtuRatio: DilutionRatio = {
      method: '원액 사용',
      ratioText: 'RTU',
      type: 'rtu',
      note: '테스트용 RTU',
    };
    const rtuExtreme = calculateDilutionAmount(rtuRatio, 1e308);
    expect(rtuExtreme.productMl).toBe(1e308);
    expect(rtuExtreme.waterMl).toBe(0);

    const pirRatio: DilutionRatio = {
      method: '폼랜스 PIR',
      ratioText: '1%~5%',
      type: 'pir_percent',
      pirMinPercent: 1,
      pirMaxPercent: 5,
      note: '테스트용 PIR',
    };
    const pirExtreme = calculateDilutionAmount(pirRatio, 1e308, {
      pirPercent: 100,
    });
    expect(pirExtreme.waterMl).toBe(1e308);
    expect(pirExtreme.productMl).toBe(1e308);
  });
});
