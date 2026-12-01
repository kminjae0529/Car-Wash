import { describe, expect, it } from 'vitest';
import {
  analyzeDirtFromPixelMetrics,
  createCleanDirtResult,
  createManualDirtResult,
} from '@/lib/dirt-analyzer';

describe('dirt-analyzer', () => {
  it('detects clean car with low dirt score and 100% cleanliness on reset', () => {
    const clean = createCleanDirtResult('2026-12-01T00:00:00.000Z');
    expect(clean.overallDirtScore).toBe(0);
    expect(clean.cleanlinessScore).toBe(100);
    expect(clean.statusLabel).toBe('매우 깨끗함');
  });

  it('produces high dirt scores for muddy, dusty, speckled pixel metrics', () => {
    const muddy = analyzeDirtFromPixelMetrics(
      {
        brownishRatio: 0.42,
        dustyRatio: 0.55,
        speckleVariance: 0.48,
        lowerDarkRatio: 0.65,
        avgBrightness: 0.45,
      },
      '2026-12-01T00:00:00.000Z',
    );

    expect(muddy.overallDirtScore).toBeGreaterThan(70);
    expect(muddy.cleanlinessScore).toBe(100 - muddy.overallDirtScore);
    expect(muddy.mudLevel).toBeGreaterThan(75);
    expect(muddy.wheelDustLevel).toBeGreaterThan(70);
    expect(muddy.statusLabel).toBe('긴급 풀 디테일링 필요');
  });

  it('clamps manual dirt scores safely into [0, 100]', () => {
    expect(createManualDirtResult(-20).overallDirtScore).toBe(0);
    expect(createManualDirtResult(250).overallDirtScore).toBe(100);
    expect(createManualDirtResult(50).cleanlinessScore).toBe(50);
  });
});
