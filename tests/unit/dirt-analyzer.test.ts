import { describe, expect, it } from 'vitest';
import {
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

  it('clamps manual dirt scores safely into [0, 100]', () => {
    expect(createManualDirtResult(-20).overallDirtScore).toBe(0);
    expect(createManualDirtResult(250).overallDirtScore).toBe(100);
    expect(createManualDirtResult(50).cleanlinessScore).toBe(50);
  });
});
