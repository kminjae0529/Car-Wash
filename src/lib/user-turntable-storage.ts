/** Keeps the cars made from the user's videos in this browser (IndexedDB) only */
import { createPartDirtResult } from '@/lib/dirt-analyzer';
import {
  resetGarageViewFrame,
  updateClientGarageState,
} from '@/lib/car-garage-storage';
import {
  USER_VIDEO_COLOR_ID,
  commitUserTurntables,
  getUserTurntable,
  setUserTurntableLoader,
  type UserTurntable,
} from '@/lib/user-turntable-registry';
import { buildVideoTurntable } from '@/lib/video-turntable';
import {
  UserTurntableRecordSchema,
  type UserTurntableRecord,
} from '@/types/wash';

const DB_NAME = 'car_wash_user_turntables';
const STORE_NAME = 'turntables';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME, { keyPath: 'vehicleId' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function runTransaction<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, mode);
      const request = run(transaction.objectStore(STORE_NAME));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

function toUserTurntable(record: UserTurntableRecord): UserTurntable {
  return {
    vehicleId: record.vehicleId,
    renderId: `${record.vehicleId}:video:${record.createdAt}`,
    turntable: buildVideoTurntable(
      record.frames.map((frame) => ({
        position: frame.position,
        src: URL.createObjectURL(frame.image),
      })),
      record.frontPosition,
      record.spinDirection,
    ),
    color: {
      id: USER_VIDEO_COLOR_ID,
      nameKo: '내 차 실제 색상',
      hex: record.paintHex,
      accentHex: record.paintHex,
      isPhotoNative: true,
    },
    partDirt: record.partDirt,
    customVehicle: record.customVehicle,
  };
}

function releaseImages(entry: UserTurntable | null): void {
  for (const frame of entry?.turntable.frames ?? []) {
    URL.revokeObjectURL(frame.src);
  }
}

async function loadUserTurntables(): Promise<void> {
  const stored = await runTransaction<unknown[]>('readonly', (store) =>
    store.getAll(),
  );
  const loaded = stored.flatMap((item) => {
    const parsed = UserTurntableRecordSchema.safeParse(item);
    // A car saved while the list was still loading is newer than the stored one
    return parsed.success && !getUserTurntable(parsed.data.vehicleId)
      ? [toUserTurntable(parsed.data)]
      : [];
  });
  if (loaded.length === 0) return;
  commitUserTurntables((current) => {
    for (const entry of loaded) current.set(entry.vehicleId, entry);
  });
  for (const entry of loaded) resetGarageViewFrame(entry.vehicleId);
}

setUserTurntableLoader(() => {
  // Private windows may block IndexedDB: the manufacturer photos are shown then
  void loadUserTurntables().catch(() => {});
});

export async function saveUserTurntable(
  input: UserTurntableRecord,
): Promise<void> {
  const record = UserTurntableRecordSchema.parse(input);
  try {
    await runTransaction('readwrite', (store) => store.put(record));
  } catch {
    throw new Error(
      '브라우저 저장 공간에 저장하지 못했습니다. 저장 공간을 비우거나 시크릿 모드를 끄고 다시 시도해 주세요.',
    );
  }
  const previous = getUserTurntable(record.vehicleId);
  commitUserTurntables((current) => {
    current.set(record.vehicleId, toUserTurntable(record));
  });
  updateClientGarageState(record.vehicleId, (prev) => ({
    ...prev,
    viewMode: 'model',
    ...(record.partDirt ? { dirt: createPartDirtResult(record.partDirt) } : {}),
  }));
  resetGarageViewFrame(record.vehicleId);
  releaseImages(previous);
}

export async function removeUserTurntable(vehicleId: string): Promise<void> {
  await runTransaction('readwrite', (store) => store.delete(vehicleId));
  const previous = getUserTurntable(vehicleId);
  commitUserTurntables((current) => {
    current.delete(vehicleId);
  });
  resetGarageViewFrame(vehicleId);
  releaseImages(previous);
}
