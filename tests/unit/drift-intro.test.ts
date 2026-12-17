import { describe, expect, it } from 'vitest';
import {
  computeDriftPose,
  DRIFT_FRAME_URLS,
  shouldAutoPlayDriftIntro,
} from '@/lib/drift-intro-physics';

describe('drift-intro-physics', () => {
  it('progresses through approach -> drift -> reveal phases smoothly', () => {
    const start = computeDriftPose(0);
    expect(start.phase).toBe('approach');
    expect(start.xPct).toBeLessThan(0);
    expect(start.frameIndex).toBe(0);
    expect(start.overlayOpacity).toBe(1);

    const midDrift = computeDriftPose(0.54);
    expect(midDrift.phase).toBe('drift');
    expect(midDrift.smokeIntensity).toBeGreaterThan(0.5);
    expect(midDrift.skidIntensity).toBeGreaterThan(0.5);
    expect(midDrift.frameIndex).toBeGreaterThan(0);

    const end = computeDriftPose(1);
    expect(end.phase).toBe('reveal');
    expect(end.xPct).toBe(50);
    expect(end.rotationDeg).toBe(0);
    expect(end.frameIndex).toBe(DRIFT_FRAME_URLS.length - 1);
    expect(end.overlayOpacity).toBe(0);
  });

  it('respects reduced-motion, session deduplication, webdriver, and URL flags', () => {
    expect(
      shouldAutoPlayDriftIntro({
        prefersReducedMotion: false,
        alreadySeenInSession: false,
        isWebdriver: false,
        forcePlayParam: false,
        skipParam: false,
      }),
    ).toBe(true);

    expect(
      shouldAutoPlayDriftIntro({
        prefersReducedMotion: true,
        alreadySeenInSession: false,
        isWebdriver: false,
        forcePlayParam: true,
        skipParam: false,
      }),
    ).toBe(false);

    expect(
      shouldAutoPlayDriftIntro({
        prefersReducedMotion: false,
        alreadySeenInSession: true,
        isWebdriver: false,
        forcePlayParam: false,
        skipParam: false,
      }),
    ).toBe(false);

    expect(
      shouldAutoPlayDriftIntro({
        prefersReducedMotion: false,
        alreadySeenInSession: false,
        isWebdriver: true,
        forcePlayParam: false,
        skipParam: false,
      }),
    ).toBe(false);

    expect(
      shouldAutoPlayDriftIntro({
        prefersReducedMotion: false,
        alreadySeenInSession: true,
        isWebdriver: true,
        forcePlayParam: true,
        skipParam: false,
      }),
    ).toBe(true);
  });
});
