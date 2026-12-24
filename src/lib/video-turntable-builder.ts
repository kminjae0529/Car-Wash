/** Browser pipeline: one lap video of a car -> background-free turntable photos */
import {
  createVehicleCutoutClient,
  type VehicleCutoutClient,
} from '@/lib/vehicle-cutout-client';
import { openLocalVideo, seekVideo } from '@/lib/video-360-analyzer';
import {
  alignTurntableFrames,
  isCutOffAtFrameEdge,
  measureAlphaBounds,
  measureBodyColor,
  suggestFrontPosition,
  type PixelBounds,
} from '@/lib/video-turntable';

export const VIDEO_TURNTABLE_FRAME_COUNT = 24;
const MIN_USABLE_FRAMES = 18;
const MAX_VIDEO_WIDTH = 1920;
const FIND_WIDTH = 480;
const CUTOUT_WIDTH = 900;

export interface VideoTurntableResult {
  frames: Array<{ position: number; image: Blob }>;
  paintHex: string;
  /** Best guess of where the front of the car is visible (0..1 of the lap) */
  frontPosition: number;
  /** Frames left out because no car was found in them */
  skippedCount: number;
  /** Frames where part of the car is outside the video */
  cutOffCount: number;
}

interface CutoutFrame {
  position: number;
  canvas: HTMLCanvasElement;
  bounds: PixelBounds;
}

function createCanvas(width: number, height: number) {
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

function encodeImage(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    // Browsers without a WebP encoder (Safari) return a PNG, which also keeps transparency
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('차량 사진을 저장할 수 없습니다.')),
      'image/webp',
      0.9,
    );
  });
}

function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

/** Each worker uses one processor core; phones keep some free for the page itself */
function countCutoutWorkers(): number {
  const cores = navigator.hardwareConcurrency || 2;
  return Math.min(cores >= 8 ? 3 : 2, Math.max(1, Math.floor(cores / 2)));
}

/** Finds the car in the whole photo first, then cuts it out again at a larger size */
async function cutOutCar(
  worker: VehicleCutoutClient,
  photo: HTMLCanvasElement,
): Promise<{
  canvas: HTMLCanvasElement;
  bounds: PixelBounds;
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
    isCutOff: isCutOffAtFrameEdge(found, smallW, smallH),
  };
}

export async function buildTurntableFromVideo(
  file: Blob,
  options: {
    startSec: number;
    endSec: number;
    signal: AbortSignal;
    onProgress: (done: number, total: number) => void;
  },
): Promise<VideoTurntableResult> {
  const { startSec, endSec, signal, onProgress } = options;
  const { video, durationSec, close } = await openLocalVideo(file);
  const workers = Array.from({ length: countCutoutWorkers() }, () =>
    createVehicleCutoutClient(),
  );
  const cancel = () => workers.forEach((worker) => worker.close());
  signal.addEventListener('abort', cancel);
  const cutouts: CutoutFrame[] = [];
  try {
    const shrink = Math.min(1, MAX_VIDEO_WIDTH / Math.max(1, video.videoWidth));
    const width = Math.max(1, Math.round(video.videoWidth * shrink));
    const height = Math.max(1, Math.round(video.videoHeight * shrink));

    // One video element can show only one moment, so photos are taken in turn
    let camera: Promise<unknown> = Promise.resolve();
    const takePhoto = (position: number): Promise<HTMLCanvasElement> => {
      const photo = camera.then(async () => {
        signal.throwIfAborted();
        const time = startSec + (endSec - startSec) * position;
        await seekVideo(
          video,
          Math.min(Math.max(0.01, time), Math.max(0.01, durationSec - 0.05)),
          6000,
        );
        const { canvas, ctx } = createCanvas(width, height);
        ctx.drawImage(video, 0, 0, width, height);
        return canvas;
      });
      camera = photo.catch(() => {});
      return photo;
    };

    let next = 0;
    let done = 0;
    let cutOffCount = 0;
    onProgress(0, VIDEO_TURNTABLE_FRAME_COUNT);
    await Promise.all(
      workers.map(async (worker) => {
        while (next < VIDEO_TURNTABLE_FRAME_COUNT) {
          const position = next / VIDEO_TURNTABLE_FRAME_COUNT;
          next += 1;
          const photo = await takePhoto(position);
          const found = await cutOutCar(worker, photo);
          releaseCanvas(photo);
          if (found) {
            cutouts.push({ position, canvas: found.canvas, bounds: found.bounds });
            if (found.isCutOff) cutOffCount += 1;
          }
          done += 1;
          onProgress(done, VIDEO_TURNTABLE_FRAME_COUNT);
        }
      }),
    );
    signal.throwIfAborted();
    cutouts.sort((a, b) => a.position - b.position);
    if (cutouts.length < MIN_USABLE_FRAMES) {
      throw new Error(
        `차를 찾은 장면이 ${VIDEO_TURNTABLE_FRAME_COUNT}장 중 ${cutouts.length}장뿐입니다. 차 전체가 화면에 들어오도록 밝은 곳에서 다시 촬영해 주세요.`,
      );
    }

    const widest = Math.max(
      ...cutouts.map(({ bounds }) => bounds.maxX - bounds.minX),
    );
    const outputWidth = widest >= 1000 ? 1280 : 960;
    const outputHeight = Math.round(outputWidth * 0.55);
    const placements = alignTurntableFrames(
      cutouts.map((frame) => frame.bounds),
      outputWidth,
      outputHeight,
    );
    const frames: VideoTurntableResult['frames'] = [];
    let paintHex = '#808080';
    let widestShown = 0;
    for (const [i, frame] of cutouts.entries()) {
      signal.throwIfAborted();
      const placement = placements[i];
      if (!placement) continue;
      const { canvas, ctx } = createCanvas(outputWidth, outputHeight);
      ctx.drawImage(
        frame.canvas,
        placement.x,
        placement.y,
        frame.canvas.width * placement.scale,
        frame.canvas.height * placement.scale,
      );
      const { minX, maxX, minY, maxY } = frame.bounds;
      if (maxX - minX > widestShown) {
        // The widest view is a side view: read the paint between the windows and the sill
        widestShown = maxX - minX;
        const band = ctx.getImageData(
          Math.round(placement.x + (minX + (maxX - minX) * 0.3) * placement.scale),
          Math.round(placement.y + (minY + (maxY - minY) * 0.42) * placement.scale),
          Math.max(1, Math.round((maxX - minX) * 0.4 * placement.scale)),
          Math.max(1, Math.round((maxY - minY) * 0.22 * placement.scale)),
        );
        paintHex = measureBodyColor(band.data, band.width, band.height);
      }
      frames.push({ position: frame.position, image: await encodeImage(canvas) });
      releaseCanvas(canvas);
    }
    onProgress(VIDEO_TURNTABLE_FRAME_COUNT, VIDEO_TURNTABLE_FRAME_COUNT);
    return {
      frames,
      paintHex,
      frontPosition: suggestFrontPosition(cutouts),
      skippedCount: VIDEO_TURNTABLE_FRAME_COUNT - cutouts.length,
      cutOffCount,
    };
  } finally {
    signal.removeEventListener('abort', cancel);
    cancel();
    close();
    for (const frame of cutouts) releaseCanvas(frame.canvas);
  }
}
