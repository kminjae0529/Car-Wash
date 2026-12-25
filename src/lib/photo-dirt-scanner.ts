/** Browser side of the dirt scan: photo or video file -> dirt of each car part */
import { createCanvas, cutOutCar, releaseCanvas } from '@/lib/car-cutout';
import {
  combinePhotoDirt,
  measureLightCast,
  measurePhotoDirt,
  type LightCast,
} from '@/lib/photo-dirt';
import { createVehicleCutoutClient, type VehicleCutoutClient } from '@/lib/vehicle-cutout-client';
import { openLocalVideo, seekVideo } from '@/lib/video-360-analyzer';
import type { PartDirtLevels } from '@/types/wash';

const MAX_PHOTO_WIDTH = 1280;
const PREVIEW_WIDTH = 320;
const MASK_WIDTH = 240;
const VIDEO_PHOTO_COUNT = 6;

export interface PhotoDirtScan {
  partDirt: PartDirtLevels;
  /** Small JPEG of the first photo that shows the car */
  preview: string;
  /** Small PNG that is opaque where the car is, in the shape of the photo */
  mask: string;
  photoCount: number;
}

export class CarNotFoundError extends Error {
  constructor() {
    super('차를 찾지 못했습니다. 차 전체가 보이도록 밝은 곳에서 다시 찍어 주세요.');
  }
}

interface ScannedPhoto {
  partDirt: PartDirtLevels;
  preview: string;
  mask: string;
}

function shrinkToUrl(
  draw: (ctx: CanvasRenderingContext2D, scale: number) => void,
  photo: HTMLCanvasElement,
  width: number,
  type: 'image/jpeg' | 'image/png',
): string {
  const scale = Math.min(1, width / photo.width);
  const { canvas, ctx } = createCanvas(photo.width * scale, photo.height * scale);
  draw(ctx, scale);
  const url = canvas.toDataURL(type, 0.7);
  releaseCanvas(canvas);
  return url;
}

/** Color of the light, read from the road and walls outside the area of the car */
export function measureSurroundingLight(
  photo: HTMLCanvasElement,
  crop: { x: number; y: number; width: number; height: number },
): LightCast {
  const scale = Math.min(1, 200 / photo.width);
  const around = createCanvas(photo.width * scale, photo.height * scale);
  around.ctx.drawImage(photo, 0, 0, around.canvas.width, around.canvas.height);
  // The sky is blue at any hour: only look at the ground beside and below the car
  around.ctx.clearRect(0, 0, photo.width, (crop.y + crop.height * 0.55) * scale);
  around.ctx.clearRect(crop.x * scale, crop.y * scale, crop.width * scale, crop.height * scale);
  const { data } = around.ctx.getImageData(0, 0, around.canvas.width, around.canvas.height);
  const cast = measureLightCast(data, (i) => data[i * 4 + 3] === 255);
  releaseCanvas(around.canvas);
  return cast;
}

async function scanPhoto(
  client: VehicleCutoutClient,
  photo: HTMLCanvasElement,
): Promise<ScannedPhoto | null> {
  const found = await cutOutCar(client, photo);
  if (!found) return null;
  const { canvas: car, bounds, crop } = found;

  const pixels = car
    .getContext('2d', { willReadFrequently: true })!
    .getImageData(0, 0, car.width, car.height);
  const partDirt = measurePhotoDirt(pixels, bounds, measureSurroundingLight(photo, crop));
  const preview = shrinkToUrl(
    (ctx, s) => ctx.drawImage(photo, 0, 0, photo.width * s, photo.height * s),
    photo,
    PREVIEW_WIDTH,
    'image/jpeg',
  );
  const mask = shrinkToUrl(
    (ctx, s) => {
      ctx.drawImage(car, crop.x * s, crop.y * s, crop.width * s, crop.height * s);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillRect(0, 0, photo.width, photo.height);
    },
    photo,
    MASK_WIDTH,
    'image/png',
  );
  releaseCanvas(car);
  return { partDirt, preview, mask };
}

function drawPhoto(source: CanvasImageSource, width: number, height: number) {
  const scale = Math.min(1, MAX_PHOTO_WIDTH / Math.max(1, width, height));
  const { canvas, ctx } = createCanvas(width * scale, height * scale);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function readImage(file: Blob): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return drawPhoto(image, image.naturalWidth, image.naturalHeight);
  } catch {
    throw new Error('사진을 열 수 없습니다. JPG나 PNG 사진을 선택해 주세요.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Finds the car in a photo, or in a few moments of a video, and reads its dirt. Nothing is uploaded */
export async function scanCarDirt(
  file: File,
  onProgress?: (done: number, total: number) => void,
): Promise<PhotoDirtScan> {
  const client = createVehicleCutoutClient();
  const scans: ScannedPhoto[] = [];
  const scan = async (photo: HTMLCanvasElement) => {
    const result = await scanPhoto(client, photo);
    releaseCanvas(photo);
    if (result) scans.push(result);
  };
  try {
    if (file.type.startsWith('video/')) {
      const { video, durationSec, close } = await openLocalVideo(file);
      try {
        for (let i = 0; i < VIDEO_PHOTO_COUNT; i += 1) {
          onProgress?.(i, VIDEO_PHOTO_COUNT);
          await seekVideo(video, ((i + 0.5) / VIDEO_PHOTO_COUNT) * durationSec, 6000);
          await scan(drawPhoto(video, video.videoWidth, video.videoHeight));
        }
      } finally {
        close();
      }
    } else {
      await scan(await readImage(file));
    }
  } finally {
    client.close();
  }
  const partDirt = combinePhotoDirt(scans.map((item) => item.partDirt));
  const first = scans[0];
  if (!partDirt || !first) throw new CarNotFoundError();
  return { partDirt, preview: first.preview, mask: first.mask, photoCount: scans.length };
}
