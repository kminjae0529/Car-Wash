import { describe, expect, it } from 'vitest';
import { calculateClientDilutionAmount } from '@/components/features/DilutionCalculator';
import { isSafeHttpsUrl } from '@/components/features/ResearchSourceList';
import { calculateDilutionAmount } from '@/server/usage-guide-service';
import type { DilutionRatio } from '@/types/wash';

describe('calculateClientDilutionAmount', () => {
  const ratio1to256: DilutionRatio = {
    method: '버킷 세차',
    ratioText: '1:256',
    type: 'ratio',
    ratioDenominator: 256,
    defaultWaterMl: 10000,
    defaultProductMl: 39.1,
    note: '표준 버킷 세차 희석비',
  };

  const rtuRatio: DilutionRatio = {
    method: '원액 분사',
    ratioText: '원액 사용 (RTU)',
    type: 'rtu',
    defaultWaterMl: 500,
    defaultProductMl: 500,
    note: '희석 없이 원액 그대로 분사',
  };

  const pirRatio: DilutionRatio = {
    method: '폼랜스',
    ratioText: 'PIR 1% ~ 2%',
    type: 'pir_percent',
    pirMinPercent: 1,
    pirMaxPercent: 2,
    defaultWaterMl: 1000,
    defaultProductMl: 10,
    note: '토출량 기준 1~2% PIR 세팅',
  };

  it('matches server calculateDilutionAmount across ratio, rtu, and pir_percent modes', () => {
    for (const vol of [500, 1000, 10000, 20000]) {
      expect(calculateClientDilutionAmount(ratio1to256, vol)).toEqual(
        calculateDilutionAmount(ratio1to256, vol),
      );
      expect(calculateClientDilutionAmount(rtuRatio, vol)).toEqual(
        calculateDilutionAmount(rtuRatio, vol),
      );
      expect(
        calculateClientDilutionAmount(pirRatio, vol, { pirPercent: 1.5 }),
      ).toEqual(calculateDilutionAmount(pirRatio, vol, { pirPercent: 1.5 }));
    }
  });

  it('returns 0 mL and never NaN or Infinity for zero, negative, or non-finite inputs', () => {
    for (const invalid of [0, -500, Number.NaN, Number.POSITIVE_INFINITY]) {
      const res = calculateClientDilutionAmount(ratio1to256, invalid);
      expect(res.productMl).toBe(0);
      expect(res.waterMl).toBe(0);
      expect(Number.isFinite(res.productMl)).toBe(true);
      expect(res.formulaNote).not.toContain('NaN');
      expect(res.formulaNote).not.toContain('Infinity');
    }
  });
});

describe('isSafeHttpsUrl', () => {
  it('accepts valid https URLs including whitespace-trimmed URLs', () => {
    expect(isSafeHttpsUrl('https://example.com/guide?id=1')).toBe(true);
    expect(isSafeHttpsUrl('  https://sub.example.co.kr/path  ')).toBe(true);
  });

  it('rejects empty-host https://, malformed URLs, and non-https schemes', () => {
    for (const bad of [
      '',
      '   ',
      'https://',
      'https:///',
      'https://:443',
      'http://example.com',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      '//evil.example.com',
    ]) {
      expect(isSafeHttpsUrl(bad)).toBe(false);
    }
  });
});
