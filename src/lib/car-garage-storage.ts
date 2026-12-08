import {
  findFrameIndexForAngle,
  getVehicleTurntableData,
} from '@/data/vehicle-photos';
import { getVehicleColorPresets } from '@/data/vehicle-colors';
import {
  createCleanDirtResult,
  describeDirtStatus,
  getPartDirtLevels,
} from '@/lib/dirt-analyzer';
import {
  CarPartIdSchema,
  DirtAnalysisResultSchema,
  type CarAngleId,
  type CarPartId,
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
  customName?: string;
  viewMode: 'model' | 'photos';
  photos: CarPhotoMap;
  dirt: DirtAnalysisResult;
  lastDirtPhotoPreview?: string;
}

export type MiniWidgetDockPosition = 'top' | 'bottom';

export interface GarageViewState {
  activeAngle: CarAngleId;
  frameIndex: number;
  studioTiltDeg: number;
  autoSpin: boolean;
  dirtSeed: number;
  selectedPart: CarPartId;
  dockPosition: MiniWidgetDockPosition;
}

const STORAGE_PREFIX = 'car_wash_garage_v1:';
const VIEW_STORAGE_PREFIX = 'car_wash_garage_view_v1:';
const DOCK_STORAGE_KEY = 'car_wash_garage_dock_v1';

const SERVER_DEFAULT_SNAPSHOT: VehicleGarageState = Object.freeze({
  colorId: 'atlas-white',
  viewMode: 'model',
  photos: {},
  dirt: createCleanDirtResult('2026-12-01T00:00:00.000Z'),
});

const SERVER_DEFAULT_VIEW_SNAPSHOT: GarageViewState = Object.freeze({
  activeAngle: 'front',
  frameIndex: 0,
  studioTiltDeg: 0,
  autoSpin: false,
  dirtSeed: 42,
  selectedPart: 'hood',
  dockPosition: 'bottom',
});

const snapshotCache = new Map<string, VehicleGarageState>();
const viewSnapshotCache = new Map<string, GarageViewState>();
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

let storageListenerAttached = false;

function handleCrossWindowStorage(event: StorageEvent) {
  if (!event.key) {
    snapshotCache.clear();
    viewSnapshotCache.clear();
    notifyListeners();
    return;
  }
  if (event.key.startsWith(STORAGE_PREFIX)) {
    const vehicleId = event.key.slice(STORAGE_PREFIX.length);
    snapshotCache.delete(vehicleId);
    notifyListeners();
  } else if (event.key.startsWith(VIEW_STORAGE_PREFIX)) {
    const vehicleId = event.key.slice(VIEW_STORAGE_PREFIX.length);
    viewSnapshotCache.delete(vehicleId);
    notifyListeners();
  } else if (event.key === DOCK_STORAGE_KEY) {
    viewSnapshotCache.clear();
    notifyListeners();
  }
}

export function subscribeGarageStore(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== 'undefined' && !storageListenerAttached) {
    window.addEventListener('storage', handleCrossWindowStorage);
    storageListenerAttached = true;
  }
  return () => {
    listeners.delete(listener);
  };
}

export function getServerGarageSnapshot(): VehicleGarageState {
  return SERVER_DEFAULT_SNAPSHOT;
}

export function getServerGarageViewSnapshot(): GarageViewState {
  return SERVER_DEFAULT_VIEW_SNAPSHOT;
}

function normalizeLoadedDirt(dirt: DirtAnalysisResult): DirtAnalysisResult {
  const partDirt = getPartDirtLevels(dirt);
  if (dirt.partDirt && dirt.recommendedCategoryHint) {
    return dirt;
  }
  const info = describeDirtStatus(dirt.overallDirtScore, partDirt);
  return {
    ...dirt,
    partDirt,
    recommendedCategoryHint:
      dirt.recommendedCategoryHint ?? info.recommendedCategoryHint,
  };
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
  const rawNext = updater(current);
  const next: VehicleGarageState = {
    ...rawNext,
    dirt: normalizeLoadedDirt(rawNext.dirt),
  };
  snapshotCache.set(vehicleId, next);
  saveVehicleGarageState(vehicleId, next);
  notifyListeners();
}

function loadGlobalDockPosition(): MiniWidgetDockPosition {
  if (typeof window === 'undefined') {
    return 'bottom';
  }
  try {
    const saved = window.localStorage.getItem(DOCK_STORAGE_KEY);
    return saved === 'top' ? 'top' : 'bottom';
  } catch {
    return 'bottom';
  }
}

function saveGlobalDockPosition(pos: MiniWidgetDockPosition): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(DOCK_STORAGE_KEY, pos);
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

function loadVehicleGarageViewState(vehicleId: string): GarageViewState {
  const turntable = getVehicleTurntableData(vehicleId);
  const defaultFrame =
    turntable.frames[turntable.defaultFrameIndex] ?? turntable.frames[0];
  const baseState: GarageViewState = {
    activeAngle: defaultFrame?.angleGroup ?? 'front',
    frameIndex: turntable.defaultFrameIndex,
    studioTiltDeg: 0,
    autoSpin: false,
    dirtSeed: 42,
    selectedPart: 'hood',
    dockPosition: loadGlobalDockPosition(),
  };

  if (typeof window === 'undefined') {
    return baseState;
  }

  try {
    const raw = window.localStorage.getItem(`${VIEW_STORAGE_PREFIX}${vehicleId}`);
    if (!raw) {
      return baseState;
    }
    const parsed = JSON.parse(raw) as Partial<GarageViewState>;
    const validPart = CarPartIdSchema.safeParse(parsed.selectedPart);
    const validSeed =
      typeof parsed.dirtSeed === 'number' && Number.isFinite(parsed.dirtSeed)
        ? Math.max(1, Math.round(parsed.dirtSeed))
        : baseState.dirtSeed;

    return {
      ...baseState,
      dirtSeed: validSeed,
      selectedPart: validPart.success ? validPart.data : baseState.selectedPart,
      dockPosition: loadGlobalDockPosition(),
    };
  } catch {
    return baseState;
  }
}

function saveVehicleGarageViewState(
  vehicleId: string,
  state: GarageViewState,
): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(
      `${VIEW_STORAGE_PREFIX}${vehicleId}`,
      JSON.stringify({
        dirtSeed: state.dirtSeed,
        selectedPart: state.selectedPart,
      }),
    );
  } catch {
    // Ignore quota errors for lightweight view prefs
  }
}

export function getClientGarageViewSnapshot(vehicleId: string): GarageViewState {
  const cached = viewSnapshotCache.get(vehicleId);
  if (cached) {
    return cached;
  }
  const loaded = loadVehicleGarageViewState(vehicleId);
  viewSnapshotCache.set(vehicleId, loaded);
  return loaded;
}

export function updateClientGarageViewState(
  vehicleId: string,
  updater: (prev: GarageViewState) => GarageViewState,
): void {
  const current = getClientGarageViewSnapshot(vehicleId);
  const next = updater(current);
  viewSnapshotCache.set(vehicleId, next);
  saveVehicleGarageViewState(vehicleId, next);

  if (next.dockPosition !== current.dockPosition) {
    saveGlobalDockPosition(next.dockPosition);
    for (const [id, entry] of viewSnapshotCache.entries()) {
      if (id !== vehicleId && entry.dockPosition !== next.dockPosition) {
        viewSnapshotCache.set(id, {
          ...entry,
          dockPosition: next.dockPosition,
        });
      }
    }
  }

  notifyListeners();
}

const STUDIO_TILT_BY_ANGLE: Record<CarAngleId, number> = {
  front: 0,
  right: 12,
  rear: -14,
  left: -10,
};

export function setGarageViewAngle(
  vehicleId: string,
  angle: CarAngleId,
): void {
  const turntable = getVehicleTurntableData(vehicleId);
  const isVr360 = turntable.mode === 'vr360' && turntable.frames.length > 1;
  const nextFrameIndex = isVr360
    ? findFrameIndexForAngle(turntable.frames, angle)
    : turntable.defaultFrameIndex;
  const nextTilt = isVr360 ? 0 : STUDIO_TILT_BY_ANGLE[angle];

  updateClientGarageViewState(vehicleId, (prev) => ({
    ...prev,
    activeAngle: angle,
    frameIndex: nextFrameIndex,
    studioTiltDeg: nextTilt,
  }));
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
    const vehicleColors = getVehicleColorPresets(vehicleId);
    const defaultColorId = vehicleColors[0]?.id ?? 'atlas-white';
    const validColor = vehicleColors.some((c) => c.id === parsed.colorId)
      ? (parsed.colorId as string)
      : defaultColorId;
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

    const customName =
      typeof parsed.customName === 'string' && parsed.customName.trim().length > 0
        ? parsed.customName.trim().slice(0, 24)
        : undefined;

    return {
      colorId: validColor,
      customName,
      viewMode,
      photos,
      dirt: parsedDirt.success
        ? normalizeLoadedDirt(parsedDirt.data)
        : createCleanDirtResult(),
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
