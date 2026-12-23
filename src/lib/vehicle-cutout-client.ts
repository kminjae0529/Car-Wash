/** Result for the whole photo, used to double-check a close-up of one area of it */
export interface CutoutOverview {
  alpha: Uint8ClampedArray;
  width: number;
  height: number;
  /** Area of the close-up, in overview pixels */
  crop: { x: number; y: number; width: number; height: number };
}

export interface CutoutRequest {
  id: number;
  modelUrl: string;
  width: number;
  height: number;
  pixels: ArrayBufferLike;
  overview?: CutoutOverview;
}

export type CutoutResponse =
  | { id: number; alpha: Uint8ClampedArray; error?: undefined }
  | { id: number; error: string };

const MODEL_PATH = '/models/u2netp/u2netp.onnx';

export interface VehicleCutoutClient {
  /** Opacity (0..255) of the car for every pixel of the photo */
  segment: (
    photo: ImageData,
    overview?: CutoutOverview,
  ) => Promise<Uint8ClampedArray>;
  close: () => void;
}

export function createVehicleCutoutClient(): VehicleCutoutClient {
  const worker = new Worker(
    new URL('./vehicle-cutout.worker.ts', import.meta.url),
    { type: 'module' },
  );
  const pending = new Map<
    number,
    { resolve: (alpha: Uint8ClampedArray) => void; reject: (e: Error) => void }
  >();
  let nextId = 1;
  const failAll = (message: string) => {
    for (const { reject } of pending.values()) reject(new Error(message));
    pending.clear();
  };
  const LOAD_ERROR =
    '배경을 지우는 모델을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.';
  worker.onmessage = (event: MessageEvent<CutoutResponse>) => {
    const response = event.data;
    const waiting = pending.get(response.id);
    pending.delete(response.id);
    if (response.error === undefined) waiting?.resolve(response.alpha);
    else waiting?.reject(new Error(LOAD_ERROR, { cause: response.error }));
  };
  worker.onerror = () => failAll(LOAD_ERROR);

  return {
    segment: (photo, overview) =>
      new Promise((resolve, reject) => {
        const id = nextId;
        nextId += 1;
        pending.set(id, { resolve, reject });
        const request: CutoutRequest = {
          id,
          modelUrl: new URL(MODEL_PATH, window.location.origin).href,
          width: photo.width,
          height: photo.height,
          pixels: photo.data.buffer,
          overview,
        };
        worker.postMessage(request, [photo.data.buffer]);
      }),
    close: () => {
      worker.terminate();
      failAll('변환을 취소했습니다.');
    },
  };
}
