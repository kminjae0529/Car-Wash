import { describe, expect, it } from 'vitest';
import { findOpaqueBox } from '@/lib/wash-effect-renderer';
import {
  getWashStage,
  WASH_FOAM_COVERED_MS,
  WASH_STAGES,
  WASH_TOTAL_MS,
} from '@/lib/wash-sequence';

describe('wash sequence', () => {
  it('runs the stages one after another without gaps', () => {
    expect(WASH_STAGES[0]?.startMs).toBe(0);
    WASH_STAGES.slice(1).forEach((stage, i) => {
      expect(stage.startMs).toBe(WASH_STAGES[i]?.endMs);
    });
    expect(WASH_STAGES.at(-1)?.endMs).toBe(WASH_TOTAL_MS);
  });

  it('swaps the dirt only while the car is hidden under foam', () => {
    expect(getWashStage(WASH_FOAM_COVERED_MS).id).toBe('dwell');
  });

  it('finds the stage for any time', () => {
    expect(getWashStage(-5).id).toBe('prerinse');
    expect(getWashStage(2000).id).toBe('foam');
    expect(getWashStage(6000).id).toBe('rinse');
    expect(getWashStage(WASH_TOTAL_MS + 1000).id).toBe('finish');
  });
});

describe('car outline', () => {
  const picture = (opaque: readonly number[], width: number, height: number) => {
    const rgba = new Uint8ClampedArray(width * height * 4);
    opaque.forEach((index) => {
      rgba[index * 4 + 3] = 255;
    });
    return rgba;
  };

  it('returns the edges of the car and ignores the faint floor shadow', () => {
    const rgba = picture([7, 8, 13], 6, 4);
    rgba[23 * 4 + 3] = 60;
    expect(findOpaqueBox(rgba, 6, 4)).toEqual({ left: 1, top: 1, right: 3, bottom: 3 });
  });

  it('returns null when there is no car', () => {
    expect(findOpaqueBox(picture([], 4, 4), 4, 4)).toBeNull();
  });
});
