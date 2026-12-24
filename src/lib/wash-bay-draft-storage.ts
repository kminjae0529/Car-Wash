import { z } from 'zod';
import {
  CarPartIdSchema,
  DirtAnalysisResultSchema,
  type CarPartId,
  type DirtAnalysisResult,
} from '@/types/wash';

export const WashBayEditDraftSchema = z.object({
  vehicleId: z.string().min(1),
  savedAt: z.string(),
  colorId: z.string().min(1),
  customName: z.string().optional(),
  dirt: DirtAnalysisResultSchema,
  lastDirtPhotoPreview: z.string().optional(),
  dirtInputMode: z.enum(['photo', 'manual']),
  selectedPart: CarPartIdSchema,
});

export type WashBayEditDraft = z.infer<typeof WashBayEditDraftSchema>;

const DRAFT_STORAGE_PREFIX = 'car_wash_bay_draft_v1:';
const memoryDraftStore = new Map<string, WashBayEditDraft>();

export function saveWashBayEditDraft(draft: {
  vehicleId: string;
  colorId: string;
  customName?: string;
  dirt: DirtAnalysisResult;
  lastDirtPhotoPreview?: string;
  dirtInputMode: 'photo' | 'manual';
  selectedPart: CarPartId;
  savedAt?: string;
}): WashBayEditDraft {
  const payload: WashBayEditDraft = {
    vehicleId: draft.vehicleId,
    savedAt: draft.savedAt ?? new Date().toISOString(),
    colorId: draft.colorId,
    customName: draft.customName,
    dirt: draft.dirt,
    lastDirtPhotoPreview: draft.lastDirtPhotoPreview,
    dirtInputMode: draft.dirtInputMode,
    selectedPart: draft.selectedPart,
  };

  memoryDraftStore.set(draft.vehicleId, payload);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        `${DRAFT_STORAGE_PREFIX}${draft.vehicleId}`,
        JSON.stringify(payload),
      );
    } catch {
      // Ignore quota / privacy mode storage errors; memoryDraftStore still holds draft
    }
  }
  return payload;
}

export function loadWashBayEditDraft(
  vehicleId: string,
): WashBayEditDraft | null {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(
        `${DRAFT_STORAGE_PREFIX}${vehicleId}`,
      );
      if (raw) {
        const parsed = WashBayEditDraftSchema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          memoryDraftStore.set(vehicleId, parsed.data);
          return parsed.data;
        }
      }
    } catch {
      // Fall through to memoryDraftStore
    }
  }
  return memoryDraftStore.get(vehicleId) ?? null;
}

export function clearWashBayEditDraft(vehicleId: string): void {
  memoryDraftStore.delete(vehicleId);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(`${DRAFT_STORAGE_PREFIX}${vehicleId}`);
    } catch {
      // Ignore storage errors
    }
  }
}
