export const DRIFT_INTRO_DURATION_MS = 2600;
export const DRIFT_INTRO_SESSION_KEY = 'washguide_drift_intro_seen_v1';

/**
 * Real Hyundai IONIQ 5 360° VR studio frames transitioning from side profile
 * through a sweeping drift arc into the exact 324° hero front-left 3/4 pose.
 */
export const DRIFT_FRAME_URLS: readonly string[] = [
  '/cars/hyundai-ioniq-5/vr20/14.png',
  '/cars/hyundai-ioniq-5/vr20/15.png',
  '/cars/hyundai-ioniq-5/vr20/16.png',
  '/cars/hyundai-ioniq-5/vr20/17.png',
  '/cars/hyundai-ioniq-5/vr20/18.png',
  '/cars/hyundai-ioniq-5/vr20/19.png',
];

export interface DriftPose {
  /** Horizontal center position as percentage of viewport width (0..100+) */
  xPct: number;
  /** Vertical center position as percentage of viewport height (0..100) */
  yPct: number;
  /** Body yaw/pitch tilt in degrees during drift & counter-steer */
  rotationDeg: number;
  /** Slight scale push during drift settle */
  scale: number;
  /** Active index into DRIFT_FRAME_URLS */
  frameIndex: number;
  /** 0..1 intensity of rear-tire smoke generation */
  smokeIntensity: number;
  /** 0..1 intensity of asphalt tire skid mark deposition */
  skidIntensity: number;
  /** 0..1 horizontal speed-line intensity during high-speed approach */
  speedLineAlpha: number;
  /** 0..1 overall overlay opacity (fades out cleanly in reveal phase) */
  overlayOpacity: number;
  /** Current choreography phase */
  phase: 'approach' | 'drift' | 'reveal';
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function easeOutCubic(t: number): number {
  const p = clamp01(t);
  return 1 - (1 - p) ** 3;
}

function easeInOutQuad(t: number): number {
  const p = clamp01(t);
  return p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
}

/**
 * Computes deterministic 60fps drift choreography for normalized progress t in [0, 1].
 */
export function computeDriftPose(rawProgress: number): DriftPose {
  const t = clamp01(rawProgress);

  // Phase 1 (0.00 ~ 0.34): High-speed horizontal entry from left edge (matching car facing right)
  if (t < 0.34) {
    const p = t / 0.34;
    const eased = easeOutCubic(p);
    return {
      xPct: -28 + eased * 74, // -28% -> 46%
      yPct: 57 - eased * 1.5, // slight studio perspective
      rotationDeg: 2.2 * (1 - eased * 0.3),
      scale: 0.92 + eased * 0.06,
      frameIndex: 0,
      smokeIntensity: p > 0.72 ? (p - 0.72) / 0.28 : 0,
      skidIntensity: p > 0.78 ? (p - 0.78) / 0.22 : 0,
      speedLineAlpha: 1 - p * 0.45,
      overlayOpacity: 1,
      phase: 'approach',
    };
  }

  // Phase 2 (0.34 ~ 0.74): Hard J-turn drift, counter-steer whip & frame rotation
  if (t < 0.74) {
    const p = (t - 0.34) / 0.4;
    const eased = easeInOutQuad(p);
    // Sweeping overshoot right (46% -> 56%) then snap cleanly to center (50%)
    const overshoot = Math.sin(p * Math.PI) * 5.5;
    const xPct = 46 + eased * 4 + overshoot;
    const yPct = 55.5 - Math.sin(p * Math.PI) * 2.4;
    // Counter-steer body roll: whips into drift (+9.5deg) then counter-snaps (-2.8deg) -> 0deg
    const rotationDeg =
      p < 0.62
        ? 1.5 + Math.sin((p / 0.62) * Math.PI) * 8.0
        : -Math.sin(((p - 0.62) / 0.38) * Math.PI) * 2.8;

    const maxFrameIdx = DRIFT_FRAME_URLS.length - 1;
    const frameIndex = Math.min(
      maxFrameIdx,
      Math.floor(eased * (maxFrameIdx + 0.99)),
    );

    const smokeBell = Math.sin(p * Math.PI);
    return {
      xPct,
      yPct,
      rotationDeg,
      scale: 0.98 + eased * 0.04,
      frameIndex,
      smokeIntensity: clamp01(smokeBell * 1.15),
      skidIntensity: clamp01(smokeBell * 1.1),
      speedLineAlpha: Math.max(0, 0.55 * (1 - p * 1.8)),
      overlayOpacity: 1,
      phase: 'drift',
    };
  }

  // Phase 3 (0.74 ~ 1.00): Suspension settle & cross-fade reveal into live studio hero
  const p = (t - 0.74) / 0.26;
  const fadeEase = easeInOutQuad(p);
  return {
    xPct: 50,
    yPct: 55.5,
    rotationDeg: 0,
    scale: 1.02 - fadeEase * 0.02,
    frameIndex: DRIFT_FRAME_URLS.length - 1,
    smokeIntensity: Math.max(0, 0.25 * (1 - p * 2)),
    skidIntensity: 0,
    speedLineAlpha: 0,
    overlayOpacity: clamp01(1 - fadeEase),
    phase: 'reveal',
  };
}

export interface DriftAutoPlayOptions {
  prefersReducedMotion: boolean;
  alreadySeenInSession: boolean;
  isWebdriver: boolean;
  forcePlayParam: boolean;
  skipParam: boolean;
}

/**
 * Determines whether the drift entrance intro should play automatically.
 * Respects reduced-motion accessibility, session deduplication, and automated E2E runs.
 */
export function shouldAutoPlayDriftIntro(opts: DriftAutoPlayOptions): boolean {
  if (opts.prefersReducedMotion || opts.skipParam) {
    return false;
  }
  if (opts.forcePlayParam) {
    return true;
  }
  if (opts.isWebdriver || opts.alreadySeenInSession) {
    return false;
  }
  return true;
}
