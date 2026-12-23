/** Finds the car in one photo off the main thread, so the page stays responsive */
import * as ort from 'onnxruntime-web/wasm';
import type {
  CutoutOverview,
  CutoutRequest,
  CutoutResponse,
} from '@/lib/vehicle-cutout-client';
import {
  cleanVehicleMask,
  keepWhereOverviewAgrees,
  maskToAlpha,
  refineMaskToPhoto,
  resizeBilinear,
} from '@/lib/video-turntable';

const MODEL_SIZE = 320;
const CHANNEL_MEAN = [0.485, 0.456, 0.406] as const;
const CHANNEL_STD = [0.229, 0.224, 0.225] as const;

// Several threads would need cross-origin isolation headers on the whole site
ort.env.wasm.numThreads = 1;

let sessionPromise: Promise<ort.InferenceSession> | null = null;

function readOverview(overview: CutoutOverview): Float32Array {
  const { alpha, width, height, crop } = overview;
  const out = new Float32Array(MODEL_SIZE * MODEL_SIZE);
  for (let y = 0; y < MODEL_SIZE; y += 1) {
    const sy = Math.min(
      height - 1,
      Math.floor(crop.y + ((y + 0.5) / MODEL_SIZE) * crop.height),
    );
    for (let x = 0; x < MODEL_SIZE; x += 1) {
      const sx = Math.min(
        width - 1,
        Math.floor(crop.x + ((x + 0.5) / MODEL_SIZE) * crop.width),
      );
      out[y * MODEL_SIZE + x] = (alpha[sy * width + sx] ?? 0) / 255;
    }
  }
  return out;
}

async function segment(request: CutoutRequest): Promise<Uint8ClampedArray> {
  sessionPromise ??= ort.InferenceSession.create(request.modelUrl, {
    executionProviders: ['wasm'],
  });
  const session = await sessionPromise;
  const { width, height } = request;
  const rgba = new Uint8ClampedArray(request.pixels);
  const total = width * height;

  const input = new Float32Array(MODEL_SIZE * MODEL_SIZE * 3);
  const luma = new Float32Array(total);
  let brightest = 1;
  for (let i = 0; i < rgba.length; i += 1) {
    if (i % 4 !== 3) brightest = Math.max(brightest, rgba[i] ?? 0);
  }
  for (let channel = 0; channel < 3; channel += 1) {
    const plane = new Float32Array(total);
    const weight = [0.299, 0.587, 0.114][channel] ?? 0;
    for (let i = 0; i < total; i += 1) {
      const value = rgba[i * 4 + channel] ?? 0;
      plane[i] = value / brightest;
      luma[i] = (luma[i] ?? 0) + (value / 255) * weight;
    }
    const small = resizeBilinear(plane, width, height, MODEL_SIZE, MODEL_SIZE);
    const mean = CHANNEL_MEAN[channel] ?? 0;
    const std = CHANNEL_STD[channel] ?? 1;
    for (let i = 0; i < small.length; i += 1) {
      input[channel * small.length + i] = ((small[i] ?? 0) - mean) / std;
    }
  }

  const inputName = session.inputNames[0] ?? '';
  const outputName = session.outputNames[0] ?? '';
  const output = await session.run({
    [inputName]: new ort.Tensor('float32', input, [1, 3, MODEL_SIZE, MODEL_SIZE]),
  });
  const raw = output[outputName]?.data;
  if (!(raw instanceof Float32Array)) {
    throw new Error('Unexpected segmentation output');
  }
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const value of raw) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  const mask = Float32Array.from(raw, (value) =>
    (value - min) / Math.max(1e-6, max - min),
  );
  const checked = request.overview
    ? keepWhereOverviewAgrees(
        mask,
        readOverview(request.overview),
        MODEL_SIZE,
        MODEL_SIZE,
      )
    : mask;
  const cleaned = cleanVehicleMask(checked, MODEL_SIZE, MODEL_SIZE);
  const enlarged = resizeBilinear(cleaned, MODEL_SIZE, MODEL_SIZE, width, height);
  const radius = Math.max(2, Math.round(width / 160));
  return maskToAlpha(refineMaskToPhoto(enlarged, luma, width, height, radius));
}

self.onmessage = (event: MessageEvent<CutoutRequest>) => {
  const { id } = event.data;
  const reply = (response: CutoutResponse, transfer: Transferable[] = []) =>
    self.postMessage(response, { transfer });
  segment(event.data).then(
    (alpha) => reply({ id, alpha }, [alpha.buffer]),
    (error: unknown) => {
      sessionPromise = null;
      reply({ id, error: error instanceof Error ? error.message : String(error) });
    },
  );
};
