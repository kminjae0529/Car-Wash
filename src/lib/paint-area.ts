/**
 * Repaints photos that come with a picture of where the body is painted (`getPaintAreaSrc`).
 * Windows, lamps and rims of a silver car are as bright as its paint, so looking at the
 * pixels cannot tell them apart. Here nothing is guessed.
 */
import {
  createPaintMapFromArea,
  repaintPhoto,
  type PaintMap,
} from '@/lib/tuning-photo-paint';

const areas = new WeakMap<HTMLImageElement, HTMLImageElement>();
/** Dirt is drawn over the same paint again and again */
let latest: { photo: HTMLImageElement; key: string; canvas: HTMLCanvasElement } | null = null;

/** `area` shows the painted body in white on black and has the proportions of `photo` */
export function setPaintArea(photo: HTMLImageElement, area: HTMLImageElement): void {
  areas.set(photo, area);
}

function drawScaled(image: HTMLImageElement, width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx?.drawImage(image, 0, 0, width, height);
  return ctx;
}

/** `pixels` is `photo` at any size. null when the photo has no area */
export function readPaintMap(photo: HTMLImageElement, pixels: ImageData): PaintMap | null {
  const { width, height } = pixels;
  const area = areas.get(photo);
  const shown = area && drawScaled(area, width, height)?.getImageData(0, 0, width, height).data;
  if (!shown) return null;
  const share = Uint8ClampedArray.from({ length: width * height }, (_, i) => shown[i * 4] ?? 0);
  return createPaintMapFromArea(pixels.data, share);
}

/** null when the photo has no area */
export function repaintWithArea(
  photo: HTMLImageElement,
  { hex, isMatte, width, height }: { hex: string; isMatte: boolean; width: number; height: number },
): HTMLCanvasElement | null {
  if (!areas.has(photo)) return null;
  const key = [hex, isMatte, width, height].join('|');
  if (latest?.photo === photo && latest.key === key) return latest.canvas;
  const ctx = drawScaled(photo, width, height);
  const pixels = ctx?.getImageData(0, 0, width, height);
  const map = pixels && readPaintMap(photo, pixels);
  if (!ctx || !map) return null;
  repaintPhoto(pixels.data, map, hex, isMatte);
  ctx.putImageData(pixels, 0, 0);
  latest = { photo, key, canvas: ctx.canvas };
  return ctx.canvas;
}
