import { describe, expect, it } from 'vitest';
import { WASH_PRODUCTS } from '@/data/products';
import {
  buildSafeStarterKit,
  evaluateCoatingSelfCheck,
  parsePriceRangeKrw,
} from '@/lib/care-planner';
import {
  computeWashWeatherScore,
  evaluatePaintWorkEnvironment,
  type DailyWeatherSummary,
} from '@/server/weather-service';

describe('care-planner & paint weather environment', () => {
  it('parses KRW price ranges and builds tiered safe starter kits', () => {
    expect(parsePriceRangeKrw('25,000원 ~ 35,000원 (500ml)')).toEqual({
      minKrw: 25_000,
      maxKrw: 35_000,
    });

    const light = buildSafeStarterKit(WASH_PRODUCTS, 'light');
    const thorough = buildSafeStarterKit(WASH_PRODUCTS, 'thorough');
    expect(light.items.length).toBeGreaterThanOrEqual(2);
    expect(thorough.items.length).toBeGreaterThan(light.items.length);
    expect(thorough.minTotalKrw).toBeGreaterThan(light.minTotalKrw);
  });

  it('recommends matte-safe coating preset on matte-paint self-check', () => {
    const matteRes = evaluateCoatingSelfCheck({
      beading: 'flat',
      parking: 'outdoor',
      washFreq: 'monthly_plus',
      materialId: 'matte-paint',
    });
    expect(matteRes.status).toBe('recoat_needed');
    expect(matteRes.recommendedPreset.id).toBe('gyeon-q2m-cure-matte');

    const healthyRes = evaluateCoatingSelfCheck({
      beading: 'strong',
      parking: 'indoor',
      washFreq: 'weekly',
      materialId: 'gloss-paint',
    });
    expect(healthyRes.status).toBe('healthy');
    expect(healthyRes.healthScore).toBeGreaterThanOrEqual(70);
  });

  it('evaluates PM10 dust risk, wind/humidity coating work environment, and clean streak days', () => {
    const clearDays: DailyWeatherSummary[] = [
      { dateLabel: '오늘', weatherCode: 0, conditionKo: '맑음', rainProb: 10, tempMax: 20, tempMin: 11 },
      { dateLabel: '내일', weatherCode: 1, conditionKo: '구름 조금', rainProb: 20, tempMax: 19, tempMin: 10 },
      { dateLabel: '모레', weatherCode: 63, conditionKo: '비', rainProb: 70, tempMax: 16, tempMin: 9 },
    ];

    const env = evaluatePaintWorkEnvironment({
      currentTemp: 18,
      humidity: 85,
      windKmh: 12,
      pm10: 95,
      pm25: 42,
      days: clearDays,
    });
    expect(env.cleanStreakDays).toBe(2);
    expect(env.dustLevel).toBe('high');
    expect(env.coatingWorkStatus).toBe('caution_humidity');
    expect(env.drivingAlerts).toContain('high_dust');

    const dustyScore = computeWashWeatherScore(clearDays, 18, {
      humidity: 85,
      windKmh: 12,
      pm10: 95,
      pm25: 42,
    });
    expect(dustyScore.verdict).toBe('moderate');
    expect(dustyScore.verdictLabel).toContain('미세먼지');
  });
});
