'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  computeDriftPose,
  DRIFT_FRAME_URLS,
  DRIFT_INTRO_DURATION_MS,
  DRIFT_INTRO_SESSION_KEY,
  shouldAutoPlayDriftIntro,
  type DriftPose,
} from '@/lib/drift-intro-physics';

export interface DriftIntroOverlayProps {
  brandName: string;
  vehicleName: string;
}

interface SmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  grow: number;
  fade: number;
  tint: 'smoke' | 'spark';
}

interface SkidPoint {
  x: number;
  y: number;
  alpha: number;
}

export function DriftIntroOverlay({
  brandName,
  vehicleName,
}: DriftIntroOverlayProps) {
  const [visible, setVisible] = useState(false);
  const [pose, setPose] = useState<DriftPose>(() => computeDriftPose(0));
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const dismissIntro = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    try {
      window.sessionStorage.setItem(DRIFT_INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
    setVisible(false);
  }, []);

  // Decide on mount whether to play the responsive drift entrance
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const forcePlayParam = params.get('playIntro') === '1';
    const skipParam = params.get('skipIntro') === '1';
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isWebdriver = Boolean(
      typeof navigator !== 'undefined' && navigator.webdriver,
    );
    let alreadySeenInSession = false;
    try {
      alreadySeenInSession =
        window.sessionStorage.getItem(DRIFT_INTRO_SESSION_KEY) === '1';
    } catch {
      alreadySeenInSession = false;
    }

    const shouldPlay = shouldAutoPlayDriftIntro({
      prefersReducedMotion,
      alreadySeenInSession,
      isWebdriver,
      forcePlayParam,
      skipParam,
    });
    if (!shouldPlay) return;

    // Preload all 6 drift frames immediately for stutter-free 60fps rotation
    for (const src of DRIFT_FRAME_URLS) {
      const img = new Image();
      img.src = src;
    }

    const timer = window.setTimeout(() => {
      setVisible(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Escape key dismissal while intro is visible
  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dismissIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, dismissIntro]);

  // 60fps Canvas drift skid marks, billowing tire smoke & speed lines loop
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const particles: SmokeParticle[] = [];
    const rearSkidLeft: SkidPoint[] = [];
    const rearSkidRight: SkidPoint[] = [];
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / DRIFT_INTRO_DURATION_MS);
      const nextPose = computeDriftPose(progress);
      setPose(nextPose);

      ctx.clearRect(0, 0, width, height);

      const carX = (nextPose.xPct / 100) * width;
      const carY = (nextPose.yPct / 100) * height;
      const carWidth = Math.max(250, Math.min(width * 0.64, 680));
      const tireY = carY + carWidth * 0.145;
      // Rear wheels are on the left side of the car as it drives left -> center-right
      const rearTireX = carX - carWidth * 0.29;
      const rearTireInnerX = carX - carWidth * 0.15;

      // 1) Dynamic horizontal speed lines during high-speed approach
      if (nextPose.speedLineAlpha > 0.02) {
        ctx.save();
        ctx.strokeStyle = `rgba(17, 17, 17, ${0.09 * nextPose.speedLineAlpha})`;
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 10; i += 1) {
          const lineY = height * (0.28 + i * 0.055);
          const lineLen = 90 + ((i * 53) % 160);
          const lineX =
            ((carX + i * 170 + elapsed * 1.4) % (width + 260)) - 130;
          ctx.beginPath();
          ctx.moveTo(lineX, lineY);
          ctx.lineTo(lineX + lineLen, lineY);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2) Record curved dual tire skid marks during drift
      if (nextPose.skidIntensity > 0.08) {
        rearSkidLeft.push({
          x: rearTireX,
          y: tireY,
          alpha: nextPose.skidIntensity * 0.32,
        });
        rearSkidRight.push({
          x: rearTireInnerX,
          y: tireY + 11,
          alpha: nextPose.skidIntensity * 0.24,
        });
      }

      const drawSkidTrail = (trail: SkidPoint[], strokeW: number) => {
        if (trail.length < 2) return;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = strokeW;
        for (let i = 1; i < trail.length; i += 1) {
          const prev = trail[i - 1]!;
          const curr = trail[i]!;
          ctx.strokeStyle = `rgba(28, 25, 23, ${curr.alpha * nextPose.overlayOpacity})`;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
        ctx.restore();
      };
      drawSkidTrail(rearSkidLeft, Math.max(4, carWidth * 0.014));
      drawSkidTrail(rearSkidRight, Math.max(3, carWidth * 0.011));

      // 3) Spawn volumetric drift tire smoke + subtle Washguide orange sparks
      if (nextPose.smokeIntensity > 0.05) {
        const spawnCount = Math.ceil(nextPose.smokeIntensity * 4);
        for (let s = 0; s < spawnCount; s += 1) {
          particles.push({
            x: rearTireX + (Math.random() - 0.5) * 36,
            y: tireY + (Math.random() - 0.5) * 14,
            vx: -1.6 - Math.random() * 2.8,
            vy: -0.7 - Math.random() * 1.9,
            radius: 16 + Math.random() * 26,
            alpha: (0.42 + Math.random() * 0.28) * nextPose.smokeIntensity,
            grow: 1.15 + Math.random() * 1.5,
            fade: 0.011 + Math.random() * 0.009,
            tint: 'smoke',
          });
        }
        if (nextPose.smokeIntensity > 0.6 && Math.random() < 0.45) {
          particles.push({
            x: rearTireX,
            y: tireY + 2,
            vx: -3.5 - Math.random() * 4.5,
            vy: -1.5 - Math.random() * 2.2,
            radius: 2.2 + Math.random() * 2,
            alpha: 0.85,
            grow: 0,
            fade: 0.045,
            tint: 'spark',
          });
        }
      }

      // 4) Update and render smoke puffs & sparks
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i]!;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.97;
        p.radius += p.grow;
        p.alpha -= p.fade;
        if (p.alpha <= 0.01) {
          particles.splice(i, 1);
          continue;
        }
        if (p.tint === 'spark') {
          ctx.fillStyle = `rgba(255, 90, 31, ${p.alpha * nextPose.overlayOpacity})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const grad = ctx.createRadialGradient(
            p.x,
            p.y,
            p.radius * 0.12,
            p.x,
            p.y,
            p.radius,
          );
          grad.addColorStop(
            0,
            `rgba(255, 255, 255, ${p.alpha * nextPose.overlayOpacity})`,
          );
          grad.addColorStop(
            0.55,
            `rgba(226, 224, 219, ${p.alpha * 0.65 * nextPose.overlayOpacity})`,
          );
          grad.addColorStop(1, 'rgba(226, 224, 219, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        dismissIntro();
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      ro?.disconnect();
      // Release GPU backing store cleanly
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [visible, dismissIntro]);

  if (!visible) {
    return null;
  }

  const activeFrameUrl =
    DRIFT_FRAME_URLS[pose.frameIndex] ?? DRIFT_FRAME_URLS[0]!;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Washguide 드리프트 인트로"
      data-testid="drift-intro-overlay"
      className="fixed inset-0 z-50 overflow-hidden select-none"
      style={{
        opacity: pose.overlayOpacity,
        background:
          'radial-gradient(circle at 68% 36%, #f8f6f2 0%, #eae6df 52%, #dad4ca 100%)',
      }}
    >
      {/* Subtle architectural diagonal sunlight beam matching sh_qa_2 studio */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(122deg, transparent 28%, rgba(255,255,255,0.48) 44%, transparent 62%)',
        }}
      />

      {/* Studio floor horizon line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%]"
        style={{
          background:
            'linear-gradient(180deg, rgba(168,162,154,0.18) 0%, rgba(168,162,154,0.04) 45%, rgba(140,134,126,0.14) 100%)',
          borderTop: '1px solid rgba(17, 17, 17, 0.06)',
        }}
      />

      {/* 60fps Tire Skid Marks, Smoke Clouds & Speed Streaks Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Top Brand Header + Accessible Skip Button */}
      <div className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 pt-5 sm:px-8 sm:pt-7">
        <div className="inline-flex items-center gap-2 font-black tracking-tight text-[#111111]">
          <svg
            aria-hidden="true"
            viewBox="0 0 42 30"
            width="34"
            height="26"
            className="text-[#FF5A1F]"
            fill="currentColor"
          >
            <path d="M0 3h8l3 16L19 3h7l3 16 6-16h7L32 27h-8l-3-14-7 14H6Z" />
          </svg>
          <span className="text-lg sm:text-xl">Washguide</span>
        </div>

        <button
          type="button"
          data-testid="drift-intro-skip-btn"
          aria-label="드리프트 인트로 건너뛰기"
          onClick={dismissIntro}
          className="inline-flex min-h-[44px] items-center rounded-full border border-black/15 bg-white/85 px-4 text-xs font-bold text-[#111111] shadow-xs backdrop-blur-xs transition hover:bg-white sm:min-h-[36px]"
        >
          건너뛰기
        </button>
      </div>

      {/* Studio Title Tagline (responsive left/top placement) */}
      <div className="pointer-events-none relative z-10 mx-auto mt-6 max-w-7xl px-6 sm:mt-10 sm:px-10">
        <p className="text-[11px] font-extrabold tracking-[0.22em] text-[#FF5A1F] uppercase sm:text-xs">
          DRIFT INTO CLEAN STUDIO
        </p>
        <p className="mt-1.5 text-2xl font-black tracking-tight text-[#111111] sm:text-4xl">
          {brandName} {vehicleName}
        </p>
        <p className="mt-1 text-xs font-medium text-neutral-600 sm:text-sm">
          차량·재질별 맞춤 세차 스튜디오로 진입 중...
        </p>
      </div>

      {/* Drifting Real 360° Vehicle Sprite */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute z-10 will-change-transform"
        style={{
          left: `${pose.xPct}%`,
          top: `${pose.yPct}%`,
          width: 'clamp(250px, 64vw, 680px)',
          transform: `translate(-50%, -50%) rotate(${pose.rotationDeg.toFixed(2)}deg) scale(${pose.scale.toFixed(3)})`,
        }}
      >
        {/* Dynamic ground contact shadow */}
        <div
          className="absolute right-[10%] bottom-[11%] left-[10%] h-[14%] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(17,17,17,0.34) 0%, rgba(17,17,17,0) 72%)',
            filter: 'blur(6px)',
          }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={activeFrameUrl}
          alt=""
          draggable={false}
          className="relative h-auto w-full object-contain drop-shadow-[0_14px_22px_rgba(17,17,17,0.16)]"
        />
      </div>
    </div>
  );
}
