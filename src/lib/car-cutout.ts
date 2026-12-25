/** Cuts the car out of one photo, in the browser */
import type { VehicleCutoutClient } from '@/lib/vehicle-cutout-client';
import {
  isCutOffAtFrameEdge,
  measureAlphaBounds,
  type PixelBounds,
} from '@/lib/video-turntable';

const FIND_WIDTH = 480;
const CUTOUT_WIDTH = 900;

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('브라우저에서 이미지를 처리할 수 없습니다.');
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

function readScaled(
  source: HTMLCanvasElement,
  crop: { x: number; y: number; width: number; height: number },
  targetWidth: number,
): ImageData {
  const width = Math.round(Math.min(targetWidth, crop.width));
  const height = Math.max(1, Math.round((crop.height * width) / crop.width));
  const { ctx } = createCanvas(width, height);
  ctx.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height);
}

export function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

/** Finds the car in the whole photo first, then cuts it out again at a larger size */
export async function cutOutCar(
  worker: VehicleCutoutClient,
  photo: HTMLCanvasElement,
): Promise<{
  canvas: HTMLCanvasElement;
  /** Where the car is inside `canvas` */
  bounds: PixelBounds;
  /** Where `canvas` is inside the photo */
  crop: { x: number; y: number; width: number; height: number };
  isCutOff: boolean;
} | null> {
  const small = readScaled(
    photo,
    { x: 0, y: 0, width: photo.width, height: photo.height },
    FIND_WIDTH,
  );
  const { width: smallW, height: smallH } = small;
  const smallAlpha = await worker.segment(small);
  const found = measureAlphaBounds(smallAlpha, smallW, smallH);
  if (
    !found ||
    (found.maxX - found.minX) * (found.maxY - found.minY) < smallW * smallH * 0.03
  ) {
    return null;
  }

  const ratio = photo.width / smallW;
  const marginX = (found.maxX - found.minX) * 0.06;
  const marginY = (found.maxY - found.minY) * 0.1;
  const x = Math.max(0, Math.floor((found.minX - marginX) * ratio));
  const y = Math.max(0, Math.floor((found.minY - marginY) * ratio));
  const crop = {
    x,
    y,
    width: Math.min(photo.width - x, Math.ceil((found.maxX + marginX) * ratio) - x),
    height: Math.min(photo.height - y, Math.ceil((found.maxY + marginY) * ratio) - y),
  };
  const close = readScaled(photo, crop, CUTOUT_WIDTH);
  const { width: closeW, height: closeH } = close;
  const alpha = await worker.segment(close, {
    alpha: smallAlpha,
    width: smallW,
    height: smallH,
    crop: {
      x: crop.x / ratio,
      y: crop.y / ratio,
      width: crop.width / ratio,
      height: crop.height / ratio,
    },
  });
  const bounds = measureAlphaBounds(alpha, closeW, closeH);
  if (!bounds) return null;

  const maskPixels = new ImageData(closeW, closeH);
  for (let i = 0; i < alpha.length; i += 1) {
    maskPixels.data[i * 4 + 3] = alpha[i] ?? 0;
  }
  const mask = createCanvas(closeW, closeH);
  mask.ctx.putImageData(maskPixels, 0, 0);
  const car = createCanvas(crop.width, crop.height);
  car.ctx.drawImage(photo, -crop.x, -crop.y);
  car.ctx.globalCompositeOperation = 'destination-in';
  car.ctx.drawImage(mask.canvas, 0, 0, crop.width, crop.height);
  const closeRatio = crop.width / closeW;
  return {
    canvas: car.canvas,
    bounds: {
      minX: bounds.minX * closeRatio,
      maxX: bounds.maxX * closeRatio,
      minY: bounds.minY * closeRatio,
      maxY: bounds.maxY * closeRatio,
    },
    crop,
    isCutOff: isCutOffAtFrameEdge(found, smallW, smallH),
  };
}
