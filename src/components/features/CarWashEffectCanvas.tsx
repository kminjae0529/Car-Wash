'use client';

import { useEffect, useRef } from 'react';

interface WaterStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  width: number;
  alpha: number;
}

interface FoamBubble {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  life: number;
  maxLife: number;
}

interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

interface SparkleStar {
  x: number;
  y: number;
  size: number;
  delay: number;
  duration: number;
}

export interface CarWashEffectCanvasProps {
  /** Monotonic counter to restart animation cleanly */
  sequenceId: number;
  /** Duration in ms (default 2500ms) */
  durationMs?: number;
}

/**
 * 60fps HTML5 Canvas automatic car wash animation:
 * Top-down organic water streams + undulating snow-foam wave + parabolic water
 * splash droplets + post-rinse diamond clearcoat sparkles.
 */
export function CarWashEffectCanvas({
  sequenceId,
  durationMs = 2500,
}: CarWashEffectCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const totalMs = prefersReduced ? 400 : durationMs;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(320, Math.round(rect.width || 640));
    const height = Math.max(200, Math.round(rect.height || 340));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Seed water streaks falling from top
    const streaks: WaterStreak[] = Array.from({ length: 78 }, () => ({
      x: Math.random() * width,
      y: -Math.random() * height * 0.85,
      len: 28 + Math.random() * 58,
      speed: 9 + Math.random() * 11,
      width: 1.1 + Math.random() * 2.2,
      alpha: 0.28 + Math.random() * 0.48,
    }));

    const bubbles: FoamBubble[] = [];
    const splashes: SplashDrop[] = [];

    // Post-rinse diamond sparkles across the car silhouette area
    const sparkles: SparkleStar[] = [
      { x: width * 0.28, y: height * 0.42, size: 13, delay: 0.62, duration: 0.34 },
      { x: width * 0.52, y: height * 0.31, size: 17, delay: 0.68, duration: 0.32 },
      { x: width * 0.72, y: height * 0.45, size: 14, delay: 0.73, duration: 0.27 },
      { x: width * 0.38, y: height * 0.62, size: 11, delay: 0.76, duration: 0.24 },
      { x: width * 0.63, y: height * 0.58, size: 12, delay: 0.79, duration: 0.21 },
    ];

    const startTime = performance.now();
    let rafId = 0;

    const drawSparkle = (cx: number, cy: number, radius: number, alpha: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = alpha;
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.45, 'rgba(186, 230, 253, 0.85)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();

      // 4-point star flare
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i < 4; i += 1) {
        const angle = (i * Math.PI) / 2;
        const inner = (angle + Math.PI / 4);
        const px = Math.cos(angle) * radius * 1.15;
        const py = Math.sin(angle) * radius * 1.15;
        const ix = Math.cos(inner) * radius * 0.2;
        const iy = Math.sin(inner) * radius * 0.2;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / totalMs);
      ctx.clearRect(0, 0, width, height);

      // Smooth S-curve wave progress from top (0) to bottom (1) over first 78% of duration
      const sweepT = Math.min(1, t / 0.78);
      const easeSweep =
        sweepT < 0.5
          ? 2 * sweepT * sweepT
          : 1 - Math.pow(-2 * sweepT + 2, 2) / 2;
      const waveY = -24 + easeSweep * (height + 56);

      // 1) Organic translucent waterfall sheet above the active rinse wave
      if (t < 0.86) {
        const sheetFade = t > 0.68 ? Math.max(0, 1 - (t - 0.68) / 0.18) : 1;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(width, 0);
        ctx.lineTo(width, waveY);
        // Undulating organic water wave front
        const segments = 24;
        for (let i = segments; i >= 0; i -= 1) {
          const px = (width * i) / segments;
          const ripple =
            Math.sin(px * 0.032 + elapsed * 0.012) * 7 +
            Math.cos(px * 0.065 - elapsed * 0.016) * 4;
          ctx.lineTo(px, waveY + ripple);
        }
        ctx.closePath();

        const waterGrad = ctx.createLinearGradient(0, Math.max(0, waveY - 120), 0, waveY + 12);
        waterGrad.addColorStop(0, `rgba(186, 230, 253, ${0.06 * sheetFade})`);
        waterGrad.addColorStop(0.55, `rgba(56, 189, 248, ${0.18 * sheetFade})`);
        waterGrad.addColorStop(0.88, `rgba(224, 242, 254, ${0.52 * sheetFade})`);
        waterGrad.addColorStop(1, `rgba(255, 255, 255, ${0.88 * sheetFade})`);
        ctx.fillStyle = waterGrad;
        ctx.fill();
        ctx.restore();

        // 2) Falling high-pressure water streaks
        ctx.save();
        ctx.lineCap = 'round';
        for (const s of streaks) {
          s.y += s.speed;
          if (s.y - s.len > waveY + 18) {
            s.y = -Math.random() * 60;
            s.x = Math.random() * width;
          }
          if (s.y > 0 && s.y - s.len < waveY + 12) {
            const topY = Math.max(0, s.y - s.len);
            const botY = Math.min(waveY + 10, s.y);
            if (botY > topY) {
              const g = ctx.createLinearGradient(s.x, topY, s.x, botY);
              g.addColorStop(0, `rgba(255, 255, 255, 0)`);
              g.addColorStop(0.65, `rgba(125, 211, 252, ${s.alpha * sheetFade})`);
              g.addColorStop(1, `rgba(255, 255, 255, ${Math.min(1, s.alpha * 1.4) * sheetFade})`);
              ctx.strokeStyle = g;
              ctx.lineWidth = s.width;
              ctx.beginPath();
              ctx.moveTo(s.x, topY);
              ctx.lineTo(s.x, botY);
              ctx.stroke();
            }
          }
        }
        ctx.restore();

        // 3) Spawn snow-foam bubbles & parabolic water splashes along the wave front
        if (sweepT > 0.04 && sweepT < 0.96) {
          for (let i = 0; i < 5; i += 1) {
            const bx = Math.random() * width;
            const ripple =
              Math.sin(bx * 0.032 + elapsed * 0.012) * 7 +
              Math.cos(bx * 0.065 - elapsed * 0.016) * 4;
            bubbles.push({
              x: bx,
              y: waveY + ripple + (Math.random() - 0.5) * 14,
              r: 2.5 + Math.random() * 6.5,
              vx: (Math.random() - 0.5) * 0.9,
              vy: 0.6 + Math.random() * 1.6,
              alpha: 0.55 + Math.random() * 0.4,
              life: 0,
              maxLife: 24 + Math.random() * 22,
            });
          }
          for (let i = 0; i < 4; i += 1) {
            const sx = width * (0.12 + Math.random() * 0.76);
            splashes.push({
              x: sx,
              y: waveY + (Math.random() - 0.5) * 6,
              vx: (Math.random() - 0.5) * 4.2,
              vy: -(2.2 + Math.random() * 3.8),
              r: 1.4 + Math.random() * 2.2,
              life: 0,
              maxLife: 18 + Math.random() * 14,
            });
          }
        }
      }

      // Update & draw snow-foam bubbles
      for (let i = bubbles.length - 1; i >= 0; i -= 1) {
        const b = bubbles[i]!;
        b.life += 1;
        b.x += b.vx;
        b.y += b.vy;
        const progress = b.life / b.maxLife;
        if (progress >= 1) {
          bubbles.splice(i, 1);
          continue;
        }
        const a = b.alpha * (1 - progress);
        ctx.save();
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${a * 0.85})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(186, 230, 253, ${a})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
        // Bubble specular highlight
        ctx.beginPath();
        ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, Math.max(0.8, b.r * 0.25), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, a * 1.2)})`;
        ctx.fill();
        ctx.restore();
      }

      // Update & draw parabolic water splash droplets
      for (let i = splashes.length - 1; i >= 0; i -= 1) {
        const sp = splashes[i]!;
        sp.life += 1;
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.28; // gravity
        const progress = sp.life / sp.maxLife;
        if (progress >= 1) {
          splashes.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(224, 242, 254, ${(1 - progress) * 0.95})`;
        ctx.fill();
        ctx.restore();
      }

      // 4) Post-rinse diamond sparkles on freshly washed car
      for (const star of sparkles) {
        if (t >= star.delay && t <= star.delay + star.duration) {
          const st = (t - star.delay) / star.duration;
          const pulse = Math.sin(st * Math.PI);
          drawSparkle(star.x, star.y, star.size * (0.5 + 0.5 * pulse), pulse);
        }
      }

      if (t < 1) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [sequenceId, durationMs]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
