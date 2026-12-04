import { describe, expect, it } from 'vitest';
import {
  computeWashWeatherScore,
  type DailyWeatherSummary,
} from '@/server/weather-service';
import {
  computeNextWashDateIso,
  formatKoreanShortDate,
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
});
