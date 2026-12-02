import { createCleanDirtResult } from '@/lib/dirt-analyzer';
import {
  DirtAnalysisResultSchema,
  type CarAngleId,
  type DirtAnalysisResult,
} from '@/types/wash';

export interface CarColorPreset {
  id: string;
  nameKo: string;
  hex: string;
  accentHex: string;
  isMatteDefault?: boolean;
}

export const CAR_COLOR_PRESETS: readonly CarColorPreset[] = [
  { id: 'atlas-white', nameKo: '아틀라스 화이트 (순정)', hex: '#f1f5f9', accentHex: '#cbd5e1' },
  { id: 'abyss-black', nameKo: '어비스 블랙 펄', hex: '#1e242c', accentHex: '#0f1318' },
  {
    id: 'gravity-gold-matte',
    nameKo: '그래비티 골드 매트',
    hex: '#a89b86',
    accentHex: '#7d715f',
    isMatteDefault: true,
  },
  { id: 'ceramic-silver', nameKo: '사이버 그레이', hex: '#9aa3ae', accentHex: '#6c7580' },
  { id: 'metallic-grey', nameKo: '녹턴 그레이 메탈릭', hex: '#4b525c', accentHex: '#2f353d' },
  { id: 'deep-blue', nameKo: '미드나잇 블루 펄', hex: '#233d63', accentHex: '#152742' },
  { id: 'soul-red', nameKo: '버건디 크림슨 펄', hex: '#75252d', accentHex: '#4a151b' },
  { id: 'sage-green', nameKo: '포레스트 세이지 그린', hex: '#355248', accentHex: '#20362e' },
] as const;

export type CarPhotoMap = Partial<Record<CarAngleId, string>>;

export interface VehicleGarageState {
  colorId: string;
  viewMode: 'model' | 'photos';
  photos: CarPhotoMap;
  dirt: DirtAnalysisResult;
  lastDirtPhotoPreview?: string;
}

const STORAGE_PREFIX = 'car_wash_garage_v1:';
const SERVER_DEFAULT_SNAPSHOT: VehicleGarageState = Object.freeze({
  colorId: 'atlas-white',
  viewMode: 'model',
  photos: {},
  dirt: createCleanDirtResult('2026-12-01T00:00:00.000Z'),
});

const snapshotCache = new Map<string, VehicleGarageState>();
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeGarageStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getServerGarageSnapshot(): VehicleGarageState {
  return SERVER_DEFAULT_SNAPSHOT;
}

export function getClientGarageSnapshot(vehicleId: string): VehicleGarageState {
  const cached = snapshotCache.get(vehicleId);
  if (cached) {
    return cached;
  }
  const loaded = loadVehicleGarageState(vehicleId);
  snapshotCache.set(vehicleId, loaded);
  return loaded;
}

export function updateClientGarageState(
  vehicleId: string,
  updater: (prev: VehicleGarageState) => VehicleGarageState,
): void {
  const current = getClientGarageSnapshot(vehicleId);
  const next = updater(current);
  snapshotCache.set(vehicleId, next);
  saveVehicleGarageState(vehicleId, next);
  notifyListeners();
}

export function createDefaultGarageState(): VehicleGarageState {
  return {
    colorId: 'atlas-white',
    viewMode: 'model',
    photos: {},
    dirt: createCleanDirtResult(),
  };
}

export function loadVehicleGarageState(vehicleId: string): VehicleGarageState {
  if (typeof window === 'undefined') {
    return createDefaultGarageState();
  }
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${vehicleId}`);
    if (!raw) {
      return createDefaultGarageState();
    }
    const parsed = JSON.parse(raw) as Partial<VehicleGarageState>;
    const validColor = CAR_COLOR_PRESETS.some((c) => c.id === parsed.colorId)
      ? (parsed.colorId as string)
      : 'atlas-white';
    const viewMode = parsed.viewMode === 'photos' ? 'photos' : 'model';
    const parsedDirt = DirtAnalysisResultSchema.safeParse(parsed.dirt);
    const photos: CarPhotoMap = {};
    if (parsed.photos && typeof parsed.photos === 'object') {
      for (const angle of ['front', 'right', 'rear', 'left'] as const) {
        const val = parsed.photos[angle];
        if (typeof val === 'string' && val.startsWith('data:image/')) {
          photos[angle] = val;
        }
      }
    }
    const lastDirtPhotoPreview =
      typeof parsed.lastDirtPhotoPreview === 'string' &&
      parsed.lastDirtPhotoPreview.startsWith('data:image/')
        ? parsed.lastDirtPhotoPreview
        : undefined;

    return {
      colorId: validColor,
      viewMode,
      photos,
      dirt: parsedDirt.success ? parsedDirt.data : createCleanDirtResult(),
      lastDirtPhotoPreview,
    };
  } catch {
    return createDefaultGarageState();
  }
}

export function saveVehicleGarageState(
  vehicleId: string,
  state: VehicleGarageState,
): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    window.localStorage.setItem(
      `${STORAGE_PREFIX}${vehicleId}`,
      JSON.stringify(state),
    );
    return true;
  } catch {
    // QuotaExceededError fallback: strip lastDirtPhotoPreview and retry
    try {
      const compact: VehicleGarageState = {
        ...state,
        lastDirtPhotoPreview: undefined,
      };
      window.localStorage.setItem(
        `${STORAGE_PREFIX}${vehicleId}`,
        JSON.stringify(compact),
      );
      return true;
    } catch {
      return false;
    }
  }
}
