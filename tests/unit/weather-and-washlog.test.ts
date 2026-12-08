import { describe, expect, it } from 'vitest';
import {
  computeWashWeatherScore,
  type DailyWeatherSummary,
} from '@/server/weather-service';
import {
  COATING_PRODUCT_PRESETS,
  computeNextWashDateIso,
  computeWashSchedule,
  findCoatingPresetByProductName,
  formatKoreanShortDate,
  getActiveCoatingState,
  type WashLogEntry,
} from '@/lib/wash-log-storage';

describe('weather-service & wash-log-storage', () => {
  it('recommends washing when 3-day rain probability is low and temp is mild', () => {
    const sunnyDays: DailyWeatherSummary[] = [
      { dateLabel: '오늘', weatherCode: 0, conditionKo: '맑음', rainProb: 5, tempMax: 20, tempMin: 11 },
      { dateLabel: '내일', weatherCode: 1, conditionKo: '구름 조금', rainProb: 10, tempMax: 19, tempMin: 10 },
      { dateLabel: '모레', weatherCode: 0, conditionKo: '맑음', rainProb: 10, tempMax: 21, tempMin: 12 },
    ];
    const result = computeWashWeatherScore(sunnyDays, 18);
    expect(result.verdict).toBe('recommended');
    expect(result.score).toBeGreaterThanOrEqual(75);
  });

  it('warns not_recommended when rain is forecasted tomorrow', () => {
    const rainTomorrow: DailyWeatherSummary[] = [
      { dateLabel: '오늘', weatherCode: 1, conditionKo: '구름 조금', rainProb: 15, tempMax: 18, tempMin: 10 },
      { dateLabel: '내일', weatherCode: 63, conditionKo: '비', rainProb: 80, tempMax: 14, tempMin: 8 },
      { dateLabel: '모레', weatherCode: 2, conditionKo: '구름 조금', rainProb: 20, tempMax: 16, tempMin: 7 },
    ];
    const result = computeWashWeatherScore(rainTomorrow, 16);
    expect(result.verdict).toBe('not_recommended');
    expect(result.headline).toContain('내일 비 예보');
  });

  it('computes next recommended wash date 14 days ahead and formats Korean date', () => {
    const base = '2026-12-01T00:00:00.000Z';
    const nextIso = computeNextWashDateIso(base, 14);
    expect(formatKoreanShortDate(nextIso)).toBe('2026.12.15');
  });

  it('sets next wash date to D-14 from coating expiration when coating is applied', () => {
    const res = computeWashSchedule({
      washedAtIso: '2026-12-01T00:00:00.000Z',
      coatingApplied: true,
      coatingProductName: '기온쿼츠 Q²M 웻코트',
      coatingDurationDays: 90,
      previousVehicleLogs: [],
    });
    expect(res.nextWashRule).toBe('coating_d14');
    expect(res.coatingDurationDays).toBe(90);
    // 2026-12-01 + 90d = 2027-03-01; D-14 from expiry = 2027-02-15
    expect(formatKoreanShortDate(res.coatingExpiresAt ?? '')).toBe('2027.03.01');
    expect(formatKoreanShortDate(res.nextRecommendedAt)).toBe('2027.02.15');
  });

  it('extends coating expiration from the new wash date when re-coating', () => {
    const firstLog: WashLogEntry = {
      id: 'wlog-1',
      vehicleId: 'hyundai-ioniq5',
      vehicleLabel: '현대자동차 아이오닉 5',
      washedAt: '2026-12-01T00:00:00.000Z',
      washType: 'self',
      preWashDirtScore: 40,
      productsUsed: ['기온쿼츠 Q²M 웻코트'],
      note: '',
      coatingApplied: true,
      coatingProductName: '기온쿼츠 Q²M 웻코트',
      coatingDurationDays: 90,
      coatingExpiresAt: '2027-03-01T00:00:00.000Z',
      nextRecommendedAt: '2027-02-15T00:00:00.000Z',
      nextWashRule: 'coating_d14',
    };

    const second = computeWashSchedule({
      washedAtIso: '2027-01-01T00:00:00.000Z',
      coatingApplied: true,
      coatingProductName: '기온쿼츠 Q²M 웻코트',
      coatingDurationDays: 90,
      previousVehicleLogs: [firstLog],
    });

    expect(second.nextWashRule).toBe('coating_d14');
    // 2027-01-01 + 90d = 2027-04-01; D-14 = 2027-03-18
    expect(formatKoreanShortDate(second.coatingExpiresAt ?? '')).toBe('2027.04.01');
    expect(formatKoreanShortDate(second.nextRecommendedAt)).toBe('2027.03.18');
  });

  it('keeps counting from previous wash/coating date when no coating is applied', () => {
    const prevCoatingLog: WashLogEntry = {
      id: 'wlog-1',
      vehicleId: 'hyundai-ioniq5',
      vehicleLabel: '현대자동차 아이오닉 5',
      washedAt: '2026-12-01T00:00:00.000Z',
      washType: 'self',
      preWashDirtScore: 40,
      productsUsed: ['기온쿼츠 Q²M 웻코트'],
      note: '',
      coatingApplied: true,
      coatingProductName: '기온쿼츠 Q²M 웻코트',
      coatingDurationDays: 90,
      coatingExpiresAt: '2027-03-01T00:00:00.000Z',
      nextRecommendedAt: '2027-02-15T00:00:00.000Z',
      nextWashRule: 'coating_d14',
    };

    const washWithoutCoating = computeWashSchedule({
      washedAtIso: '2026-12-20T00:00:00.000Z',
      coatingApplied: false,
      previousVehicleLogs: [prevCoatingLog],
    });

    expect(washWithoutCoating.coatingApplied).toBe(false);
    expect(washWithoutCoating.nextWashRule).toBe('inherited_previous');
    // Must stay anchored to the previous coating expiration D-14 (2027.02.15), NOT extend from Dec 20
    expect(formatKoreanShortDate(washWithoutCoating.nextRecommendedAt)).toBe('2027.02.15');

    const latestWithoutCoating: WashLogEntry = {
      ...prevCoatingLog,
      id: 'wlog-2',
      washedAt: '2026-12-20T00:00:00.000Z',
      coatingApplied: false,
      coatingProductName: undefined,
      coatingDurationDays: undefined,
      coatingExpiresAt: undefined,
      nextRecommendedAt: washWithoutCoating.nextRecommendedAt,
      nextWashRule: washWithoutCoating.nextWashRule,
    };

    const active = getActiveCoatingState([latestWithoutCoating, prevCoatingLog]);
    expect(active?.coatingProductName).toBe('기온쿼츠 Q²M 웻코트');
    expect(formatKoreanShortDate(active?.coatingExpiresAt ?? '')).toBe('2027.03.01');
  });

  it('uses user-entered custom next wash date when provided', () => {
    const res = computeWashSchedule({
      washedAtIso: '2026-12-01T00:00:00.000Z',
      coatingApplied: true,
      coatingProductName: '소낙스 익스트림 BSD',
      coatingDurationDays: 60,
      customNextWashDate: '2026-12-25',
      previousVehicleLogs: [],
    });
    expect(res.nextWashRule).toBe('custom');
    expect(formatKoreanShortDate(res.nextRecommendedAt)).toBe('2026.12.25');
    expect(formatKoreanShortDate(res.coatingExpiresAt ?? '')).toBe('2027.01.30');
  });

  it('defaults to +14d on first wash without coating and matches known coating presets', () => {
    const res = computeWashSchedule({
      washedAtIso: '2026-12-01T00:00:00.000Z',
      coatingApplied: false,
      previousVehicleLogs: [],
    });
    expect(res.nextWashRule).toBe('default_14d');
    expect(formatKoreanShortDate(res.nextRecommendedAt)).toBe('2026.12.15');

    expect(COATING_PRODUCT_PRESETS.length).toBeGreaterThanOrEqual(8);
    expect(findCoatingPresetByProductName('기온쿼츠 Q²M 웻코트')?.durationDays).toBe(90);
    expect(findCoatingPresetByProductName('소낙스 익스트림 BSD')?.durationDays).toBe(60);
    expect(findCoatingPresetByProductName('카프로 리셋 카샴푸')).toBeUndefined();
  });
});
