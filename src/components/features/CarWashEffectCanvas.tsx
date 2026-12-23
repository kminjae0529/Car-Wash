'use client';

import { useEffect, useRef, useState } from 'react';
import {
  createWashEffectRenderer,
  type DrawCarOnScreen,
  type WashEffectRenderer,
} from '@/lib/wash-effect-renderer';
import { getWashStage, WASH_STAGES, WASH_TOTAL_MS } from '@/lib/wash-sequence';

export interface CarWashEffectCanvasProps {
  /** Draws the car as it is on screen, so water and foam stick to its shape */
  drawCar: DrawCarOnScreen;
  /** Dirt score before the wash (0..100) */
  dirtScore: number;
  isLightRoom: boolean;
  onSkip: () => void;
}

/** The camera may still glide back to the whole car during this time */
const CAMERA_SETTLE_MS = 1800;
const MAX_RENDER_WIDTH = 1280;
const SLOW_FRAME_MS = 30;

/** Pressure rinse, snow foam, second rinse and drying, played over the car. Remount to restart */
export function CarWashEffectCanvas({
  drawCar,
  dirtScore,
  isLightRoom,
  onSkip,
}: CarWashEffectCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawCarRef = useRef(drawCar);
  const onSkipRef = useRef(onSkip);
  const [stageId, setStageId] = useState(WASH_STAGES[0]!.id);
  const [dirtiness] = useState(() => Math.min(1, dirtScore / 80));

  useEffect(() => {
    drawCarRef.current = drawCar;
    onSkipRef.current = onSkip;
  }, [drawCar, onSkip]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer: WashEffectRenderer;
    try {
      renderer = createWashEffectRenderer(canvas, { dirtiness, isLightRoom });
    } catch {
      onSkipRef.current(); // Without WebGL2 there is nothing to show
      return;
    }

    // The button can sit far below the car, so bring the car into view
    canvas.parentElement?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    let quality = Math.min(window.devicePixelRatio || 1, 1.5);
    const fit = () => {
      const width = Math.min(MAX_RENDER_WIDTH, canvas.clientWidth * quality);
      renderer.resize(width, (width * canvas.clientHeight) / Math.max(1, canvas.clientWidth));
    };
    fit();

    const startedAt = performance.now();
    let previous = startedAt;
    let averageFrame = 16;
    let lastCarRead = -Infinity;
    let rafId = 0;
    const draw = (now: number) => {
      const elapsed = Math.max(0, now - startedAt);
      averageFrame += (Math.min(200, now - previous) - averageFrame) * 0.12;
      previous = now;
      if (averageFrame > SLOW_FRAME_MS && quality > 0.4) {
        quality *= 0.7;
        averageFrame = 16;
        fit();
      }
      if (now - lastCarRead > (elapsed < CAMERA_SETTLE_MS ? 100 : 900)) {
        lastCarRead = now;
        renderer.updateCar(drawCarRef.current);
      }
      renderer.render(elapsed / 1000);
      setStageId(getWashStage(elapsed).id);
      if (elapsed < WASH_TOTAL_MS) rafId = window.requestAnimationFrame(draw);
    };
    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      renderer.dispose();
    };
  }, [dirtiness, isLightRoom]);

  const stageIndex = WASH_STAGES.findIndex(({ id }) => id === stageId);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
      />
      <div className="absolute inset-x-0 bottom-3 z-10 flex flex-wrap items-center justify-center gap-2 px-3">
        <p
          role="status"
          data-testid="wash-stage-label"
          data-stage={stageId}
          className="rounded-full bg-slate-950/80 px-3.5 py-2 text-xs font-bold text-white"
        >
          {stageIndex + 1}/{WASH_STAGES.length} ·{' '}
          {WASH_STAGES[stageIndex]?.labelKo}
        </p>
        <button
          type="button"
          onClick={onSkip}
          data-testid="wash-skip-btn"
          className="min-h-9 rounded-full bg-white px-3.5 text-xs font-bold text-slate-900 shadow-md hover:bg-slate-100"
        >
          건너뛰기
        </button>
      </div>
    </>
  );
}
