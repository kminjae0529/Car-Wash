/** The car exactly as shown on screen, with its color and dirt, as a small PNG data URL */
export function captureCarStage(stageEl: HTMLElement | null): string | null {
  if (!stageEl) return null;

  const outW = 128;
  const outH = 72;
  const offscreen = document.createElement('canvas');
  offscreen.width = outW;
  offscreen.height = outH;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return null;

  const canvases = Array.from(stageEl.querySelectorAll('canvas'));
  const paintCanvas =
    stageEl.querySelector<HTMLCanvasElement>(
      '[data-testid="car-360-canvas"], [data-testid="car-360-canvas-compact"]',
    ) ?? canvases[0] ?? null;
  const dirtCanvas =
    canvases.find((c) => c !== paintCanvas && c.width > 0 && c.height > 0) ??
    null;
  const rawImg = stageEl.querySelector<HTMLImageElement>('img');

  let drewBase = false;
  if (paintCanvas && paintCanvas.width > 0 && paintCanvas.height > 0) {
    const style = window.getComputedStyle(paintCanvas);
    if (style.opacity !== '0' && style.display !== 'none') {
      try {
        ctx.drawImage(paintCanvas, 0, 0, outW, outH);
        drewBase = true;
      } catch {
        drewBase = false;
      }
    }
  }
  if (!drewBase && rawImg && rawImg.complete && rawImg.naturalWidth > 0) {
    try {
      ctx.drawImage(rawImg, 0, 0, outW, outH);
      drewBase = true;
    } catch {
      drewBase = false;
    }
  }
  if (!drewBase) return null;

  if (dirtCanvas) {
    try {
      ctx.drawImage(dirtCanvas, 0, 0, outW, outH);
    } catch {
      // Ignore dirt draw failure
    }
  }

  try {
    return offscreen.toDataURL('image/png');
  } catch {
    return null;
  }
}
