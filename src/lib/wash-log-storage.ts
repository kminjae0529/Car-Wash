import { z } from 'zod';
import { SurfaceMaterialIdSchema, type SurfaceMaterialId } from '@/types/wash';

export const WashLogTypeSchema = z.enum(['self', 'hand', 'auto']);
export type WashLogType = z.infer<typeof WashLogTypeSchema>;

export const WashLogEntrySchema = z.object({
  id: z.string().min(1),
  vehicleId: z.string().min(1),
  vehicleLabel: z.string().min(1),
  washedAt: z.string().min(1),
  washType: WashLogTypeSchema,
  preWashDirtScore: z.number().int().min(0).max(100),
  productsUsed: z.array(z.string()).max(10),
  note: z.string().max(240),
  nextRecommendedAt: z.string().min(1),
});
export type WashLogEntry = z.infer<typeof WashLogEntrySchema>;

export const MyGarageProfileSchema = z.object({
  vehicleId: z.string().min(1),
  materialId: SurfaceMaterialIdSchema,
  washIntervalDays: z.number().int().min(3).max(60).default(14),
  updatedAt: z.string().min(1),
});
export type MyGarageProfile = z.infer<typeof MyGarageProfileSchema>;

const LOGS_STORAGE_KEY = 'car_wash_logs_v1';
const PROFILE_STORAGE_KEY = 'car_wash_garage_profile_v1';

const SERVER_EMPTY_LOGS: readonly WashLogEntry[] = Object.freeze([]);
const SERVER_NULL_PROFILE: MyGarageProfile | null = null;

let cachedLogs: readonly WashLogEntry[] | null = null;
let cachedProfile: MyGarageProfile | null | undefined = undefined;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeWashLogStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getServerWashLogsSnapshot(): readonly WashLogEntry[] {
  return SERVER_EMPTY_LOGS;
}

export function getClientWashLogsSnapshot(): readonly WashLogEntry[] {
  if (typeof window === 'undefined') {
    return SERVER_EMPTY_LOGS;
  }
  if (cachedLogs !== null) {
    return cachedLogs;
  }
  try {
    const raw = window.localStorage.getItem(LOGS_STORAGE_KEY);
    if (!raw) {
      cachedLogs = SERVER_EMPTY_LOGS;
      return cachedLogs;
    }
    const parsed = z.array(WashLogEntrySchema).safeParse(JSON.parse(raw));
    cachedLogs = parsed.success ? parsed.data : SERVER_EMPTY_LOGS;
    return cachedLogs;
  } catch {
    cachedLogs = SERVER_EMPTY_LOGS;
    return cachedLogs;
  }
}

function persistLogs(next: readonly WashLogEntry[]) {
  cachedLogs = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  }
  notify();
}

export function computeNextWashDateIso(
  washedAtIso: string,
  intervalDays = 14,
): string {
  const base = new Date(washedAtIso);
  const validMs = Number.isNaN(base.getTime()) ? Date.now() : base.getTime();
  return new Date(validMs + intervalDays * 86_400_000).toISOString();
}

export function addWashLogEntry(input: {
  vehicleId: string;
  vehicleLabel: string;
  washType?: WashLogType;
  preWashDirtScore: number;
  productsUsed?: string[];
  note?: string;
  intervalDays?: number;
}): WashLogEntry {
  const nowIso = new Date().toISOString();
  const entry: WashLogEntry = {
    id: `wlog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    vehicleId: input.vehicleId,
    vehicleLabel: input.vehicleLabel,
    washedAt: nowIso,
    washType: input.washType ?? 'self',
    preWashDirtScore: Math.max(0, Math.min(100, Math.round(input.preWashDirtScore))),
    productsUsed: (input.productsUsed ?? []).slice(0, 10),
    note: (input.note ?? '').trim().slice(0, 240),
    nextRecommendedAt: computeNextWashDateIso(nowIso, input.intervalDays ?? 14),
  };
  const current = getClientWashLogsSnapshot();
  persistLogs([entry, ...current].slice(0, 100));
  return entry;
}

export function deleteWashLogEntry(id: string): void {
  const current = getClientWashLogsSnapshot();
  persistLogs(current.filter((item) => item.id !== id));
}

export function getServerGarageProfileSnapshot(): MyGarageProfile | null {
  return SERVER_NULL_PROFILE;
}

export function getClientGarageProfileSnapshot(): MyGarageProfile | null {
  if (typeof window === 'undefined') {
    return SERVER_NULL_PROFILE;
  }
  if (cachedProfile !== undefined) {
    return cachedProfile;
  }
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) {
      cachedProfile = null;
      return null;
    }
    const parsed = MyGarageProfileSchema.safeParse(JSON.parse(raw));
    cachedProfile = parsed.success ? parsed.data : null;
    return cachedProfile;
  } catch {
    cachedProfile = null;
    return null;
  }
}

export function saveMyGarageProfile(input: {
  vehicleId: string;
  materialId: SurfaceMaterialId;
  washIntervalDays?: number;
}): MyGarageProfile {
  const prev = getClientGarageProfileSnapshot();
  const next: MyGarageProfile = {
    vehicleId: input.vehicleId,
    materialId: input.materialId,
    washIntervalDays: input.washIntervalDays ?? prev?.washIntervalDays ?? 14,
    updatedAt: new Date().toISOString(),
  };
  cachedProfile = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  }
  notify();
  return next;
}

export function exportMyGarageBackupJson(): string {
  const profile = getClientGarageProfileSnapshot();
  const logs = getClientWashLogsSnapshot();
  const garageStates: Record<string, unknown> = {};
  if (typeof window !== 'undefined') {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('car_wash_garage_v1:')) {
        try {
          garageStates[k] = JSON.parse(window.localStorage.getItem(k) ?? 'null');
        } catch {
          // Ignore malformed entry
        }
      }
    }
  }
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      profile,
      logs,
      garageStates,
    },
    null,
    2,
  );
}

const BackupFileSchema = z.object({
  version: z.literal(1),
  profile: MyGarageProfileSchema.nullable().optional(),
  logs: z.array(WashLogEntrySchema).optional(),
  garageStates: z.record(z.string(), z.unknown()).optional(),
});

export function importMyGarageBackupJson(rawText: string): {
  ok: boolean;
  restoredLogs: number;
} {
  try {
    const parsed = BackupFileSchema.safeParse(JSON.parse(rawText));
    if (!parsed.success) {
      return { ok: false, restoredLogs: 0 };
    }
    if (parsed.data.profile) {
      saveMyGarageProfile(parsed.data.profile);
    }
    if (parsed.data.logs) {
      persistLogs(parsed.data.logs);
    }
    if (typeof window !== 'undefined' && parsed.data.garageStates) {
      for (const [k, v] of Object.entries(parsed.data.garageStates)) {
        if (k.startsWith('car_wash_garage_v1:')) {
          window.localStorage.setItem(k, JSON.stringify(v));
        }
      }
    }
    return { ok: true, restoredLogs: parsed.data.logs?.length ?? 0 };
  } catch {
    return { ok: false, restoredLogs: 0 };
  }
}

export function formatKoreanShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}.${m}.${day}`;
}

export function getDaysRemaining(targetIso: string): number {
  const target = new Date(targetIso).getTime();
  if (Number.isNaN(target)) return 0;
  return Math.ceil((target - Date.now()) / 86_400_000);
}
