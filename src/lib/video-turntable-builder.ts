/** Browser pipeline: one lap video of a car -> background-free turntable photos */
import { createCanvas, cutOutCar, releaseCanvas } from '@/lib/car-cutout';
import { combinePhotoDirt, measurePhotoDirt } from '@/lib/photo-dirt';
import { measureSurroundingLight } from '@/lib/photo-dirt-scanner';
import { createVehicleCutoutClient } from '@/lib/vehicle-cutout-client';
import { openLocalVideo, seekVideo } from '@/lib/video-360-analyzer';
import {
  alignTurntableFrames,
  measureBodyColor,
  suggestFrontPosition,
  type PixelBounds,
} from '@/lib/video-turntable';
import type { PartDirtLevels } from '@/types/wash';

export const VIDEO_TURNTABLE_FRAME_COUNT = 24;
const MIN_USABLE_FRAMES = 18;
const MAX_VIDEO_WIDTH = 1920;

export interface VideoTurntableResult {
  frames: Array<{ position: number; image: Blob }>;
  paintHex: string;
  /** Dirt of each part, read from all sides of the car */
  partDirt: PartDirtLevels | null;
  /** Best guess of where the front of the car is visible (0..1 of the lap) */
  frontPosition: number;
  /** Frames left out because no car was found in them */
  skippedCount: number;
  /** Frames where part of the car is outside the video */
  cutOffCount: number;
}

interface CutoutFrame {
  position: number;
  partDirt: PartDirtLevels;
  canvas: HTMLCanvasElement;
  bounds: PixelBounds;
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

/** Each worker uses one processor core; phones keep some free for the page itself */
function countCutoutWorkers(): number {
  const cores = navigator.hardwareConcurrency || 2;
  return Math.min(cores >= 8 ? 3 : 2, Math.max(1, Math.floor(cores / 2)));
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
          const cast = found ? measureSurroundingLight(photo, found.crop) : undefined;
          releaseCanvas(photo);
          if (found) {
            const pixels = found.canvas
              .getContext('2d', { willReadFrequently: true })!
              .getImageData(0, 0, found.canvas.width, found.canvas.height);
            cutouts.push({
              position,
              canvas: found.canvas,
              bounds: found.bounds,
              partDirt: measurePhotoDirt(pixels, found.bounds, cast),
            });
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
      partDirt: combinePhotoDirt(cutouts.map((frame) => frame.partDirt)),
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
