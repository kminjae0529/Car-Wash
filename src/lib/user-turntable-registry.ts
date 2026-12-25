/**
 * In-memory list of the cars made from the user's own videos. It has no storage access,
 * so every module that needs "which photos does this vehicle use now" can read it.
 */
import { useSyncExternalStore } from 'react';
import {
  getVehicleTurntableData,
  type VehicleTurntableData,
} from '@/data/vehicle-photos';
import { resolveVehicleColorPreset } from '@/data/vehicle-colors';
import type { CarColorPreset } from '@/lib/car-garage-storage';
import type { CustomVehicle, PartDirtLevels, VehicleModel } from '@/types/wash';

export const USER_VIDEO_COLOR_ID = 'user-video';

export interface UserTurntable {
  vehicleId: string;
  /** Replaces the vehicle id while drawing, so no manufacturer mesh or paint profile is reused */
  renderId: string;
  turntable: VehicleTurntableData;
  color: CarColorPreset;
  /** Dirt that the video itself shows */
  partDirt?: PartDirtLevels;
  customVehicle?: CustomVehicle;
}

const NO_CUSTOM_VEHICLES: readonly VehicleModel[] = [];

const entries = new Map<string, UserTurntable>();
const listeners = new Set<() => void>();
let customVehicles: readonly VehicleModel[] = NO_CUSTOM_VEHICLES;
let startLoading: (() => void) | null = null;

/** Registers the storage reader that runs once, when the first component subscribes */
export function setUserTurntableLoader(loader: () => void): void {
  startLoading = loader;
}

export function toCustomVehicleModel(custom: CustomVehicle): VehicleModel {
  return {
    id: custom.id,
    brand: custom.brand,
    modelNameKo: custom.modelNameKo,
    modelNameEn: custom.modelNameKo,
    generationOrCode: '직접 등록',
    segment: custom.segment,
    availableMaterials: [
      'gloss-paint',
      'matte-paint',
      'ppf',
      'leather',
      'trim-plastic',
      'wheels-tires',
      'glass',
    ],
    recommendedDefaultMaterial: 'gloss-paint',
    surfaceProfile: {
      paintSummary: '직접 등록한 차량입니다. 도장이 유광인지 무광인지 확인한 뒤 재질을 선택해 주세요.',
      trimSummary: '직접 등록한 차량이라 외장 트림 정보가 없습니다.',
      interiorSummary: '직접 등록한 차량이라 내장재 정보가 없습니다.',
      wheelSummary: '직접 등록한 차량이라 휠 정보가 없습니다.',
    },
    vehicleCareNotes: [
      '세차용품 추천과 인기 순위는 같은 차급의 등록 차종을 기준으로 보여 드립니다.',
    ],
    sources: [],
  };
}

export function commitUserTurntables(
  change: (current: Map<string, UserTurntable>) => void,
): void {
  change(entries);
  const customs = [...entries.values()].flatMap((entry) =>
    entry.customVehicle ? [toCustomVehicleModel(entry.customVehicle)] : [],
  );
  customVehicles = customs.length > 0 ? customs : NO_CUSTOM_VEHICLES;
  for (const listener of [...listeners]) listener();
}

export function subscribeUserTurntables(listener: () => void): () => void {
  listeners.add(listener);
  const load = startLoading;
  startLoading = null;
  load?.();
  return () => {
    listeners.delete(listener);
  };
}

export function getUserTurntable(vehicleId: string): UserTurntable | null {
  return entries.get(vehicleId) ?? null;
}

export function getCustomVehicles(): readonly VehicleModel[] {
  return customVehicles;
}

/** The user's own 360 car when there is one, otherwise the manufacturer photos */
export function getActiveTurntable(vehicleId: string): VehicleTurntableData {
  return (
    entries.get(vehicleId)?.turntable ?? getVehicleTurntableData(vehicleId)
  );
}

/** Vehicle id the server knows, for recommendations and rankings */
export function toCatalogVehicleId(vehicleId: string): string {
  return entries.get(vehicleId)?.customVehicle?.referenceVehicleId ?? vehicleId;
}

export function resolveActiveColor(
  userTurntable: UserTurntable | null,
  vehicleId: string,
  colorId: string,
): CarColorPreset {
  return userTurntable?.color ?? resolveVehicleColorPreset(vehicleId, colorId);
}

export function useUserTurntable(vehicleId: string): UserTurntable | null {
  return useSyncExternalStore(
    subscribeUserTurntables,
    () => getUserTurntable(vehicleId),
    () => null,
  );
}

export function useCustomVehicles(): readonly VehicleModel[] {
  return useSyncExternalStore(
    subscribeUserTurntables,
    getCustomVehicles,
    () => NO_CUSTOM_VEHICLES,
  );
}
