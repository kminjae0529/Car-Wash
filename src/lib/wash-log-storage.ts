import { z } from 'zod';
import { SurfaceMaterialIdSchema, type SurfaceMaterialId } from '@/types/wash';

export const WashLogTypeSchema = z.enum(['self', 'hand', 'auto']);
export type WashLogType = z.infer<typeof WashLogTypeSchema>;

export const NextWashRuleSchema = z.enum([
  'custom',
  'coating_d14',
  'inherited_previous',
  'default_14d',
]);
export type NextWashRule = z.infer<typeof NextWashRuleSchema>;

export const COATING_REMINDER_LEAD_DAYS = 14;
export const DEFAULT_WASH_INTERVAL_DAYS = 14;

export interface CoatingProductPreset {
  readonly id: string;
  readonly nameKo: string;
  readonly categoryLabel: string;
  readonly durationDays: number;
  readonly matchKeywords: readonly string[];
}

export const COATING_PRODUCT_PRESETS: readonly CoatingProductPreset[] = [
  {
    id: 'bullsone-crystal-coat-plus',
    nameKo: '불스원 크리스탈 코트 플러스',
    categoryLabel: '물왁스 / QD',
    durationDays: 30,
    matchKeywords: ['크리스탈 코트'],
  },
  {
    id: 'gyeon-q2m-bathe-plus',
    nameKo: '기온쿼츠 Q²M 바스 플러스',
    categoryLabel: 'SiO2 발수 샴푸',
    durationDays: 30,
    matchKeywords: ['바스 플러스'],
  },
  {
    id: 'theclass-bullet',
    nameKo: '더클래스 불렛',
    categoryLabel: '고광택 물왁스 / QD',
    durationDays: 45,
    matchKeywords: ['불렛'],
  },
  {
    id: 'gyeon-q2m-cure-matte',
    nameKo: '기온쿼츠 Q²M 큐어 매트',
    categoryLabel: '무광 전용 실런트',
    durationDays: 45,
    matchKeywords: ['큐어 매트'],
  },
  {
    id: 'carnauba-paste-wax',
    nameKo: '고체 카나우바 왁스',
    categoryLabel: '고체 왁스',
    durationDays: 45,
    matchKeywords: ['카나우바', '고체 왁스'],
  },
  {
    id: 'sonax-bsd',
    nameKo: '소낙스 익스트림 BSD',
    categoryLabel: '고발수 폴리머 QD',
    durationDays: 60,
    matchKeywords: ['BSD'],
  },
  {
    id: 'xpel-ceramic-boost',
    nameKo: '엑스펠 세라믹 부스트',
    categoryLabel: 'PPF·도장 실런트',
    durationDays: 60,
    matchKeywords: ['세라믹 부스트'],
  },
  {
    id: 'gyeon-q2m-wetcoat',
    nameKo: '기온쿼츠 Q²M 웻코트',
    categoryLabel: '습식 SiO2 실런트',
    durationDays: 90,
    matchKeywords: ['웻코트'],
  },
  {
    id: 'turtlewax-hybrid-ceramic',
    nameKo: '터틀왁스 하이브리드 세라믹 스프레이 코팅',
    categoryLabel: 'SiO2 스프레이 코팅',
    durationDays: 180,
    matchKeywords: ['터틀왁스', '하이브리드 세라믹'],
  },
  {
    id: 'pro-ceramic-coating',
    nameKo: '전문 유리막 / 세라믹 코팅 (1년)',
    categoryLabel: '전문 코팅',
    durationDays: 365,
    matchKeywords: ['유리막'],
  },
];

export function findCoatingPresetByProductName(
  productNameKo: string,
): CoatingProductPreset | undefined {
  const normalized = productNameKo.trim().toLowerCase();
  if (!normalized) return undefined;
  return COATING_PRODUCT_PRESETS.find(
    (preset) =>
      preset.nameKo.toLowerCase() === normalized ||
      preset.matchKeywords.some((kw) => normalized.includes(kw.toLowerCase())),
  );
}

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
  coatingApplied: z.boolean().optional(),
  coatingProductName: z.string().max(80).optional(),
  coatingDurationDays: z.number().int().min(1).max(730).optional(),
  coatingExpiresAt: z.string().min(1).optional(),
  nextWashRule: NextWashRuleSchema.optional(),
  customNextWashAt: z.string().min(1).optional(),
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
  intervalDays = DEFAULT_WASH_INTERVAL_DAYS,
): string {
  const base = new Date(washedAtIso);
  const validMs = Number.isNaN(base.getTime()) ? Date.now() : base.getTime();
  return new Date(validMs + intervalDays * 86_400_000).toISOString();
}

export function parseDateInputToIso(dateInput: string | null | undefined): string | null {
  if (!dateInput) return null;
  const trimmed = dateInput.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = new Date(`${trimmed}T00:00:00.000Z`);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export interface ActiveCoatingState {
  coatingProductName: string;
  coatingDurationDays: number;
  coatingAppliedAt: string;
  coatingExpiresAt: string;
}

export function getActiveCoatingState(
  vehicleLogs: readonly WashLogEntry[],
): ActiveCoatingState | null {
  const latestCoating = vehicleLogs.find(
    (entry) => entry.coatingApplied === true && Boolean(entry.coatingExpiresAt),
  );
  if (!latestCoating || !latestCoating.coatingExpiresAt) {
    return null;
  }
  return {
    coatingProductName: latestCoating.coatingProductName ?? '코팅제',
    coatingDurationDays: latestCoating.coatingDurationDays ?? 30,
    coatingAppliedAt: latestCoating.washedAt,
    coatingExpiresAt: latestCoating.coatingExpiresAt,
  };
}

export interface WashScheduleInput {
  washedAtIso: string;
  coatingApplied: boolean;
  coatingProductName?: string;
  coatingDurationDays?: number;
  customNextWashDate?: string | null;
  previousVehicleLogs: readonly WashLogEntry[];
  fallbackIntervalDays?: number;
}

export interface WashScheduleResult {
  coatingApplied: boolean;
  coatingProductName?: string;
  coatingDurationDays?: number;
  coatingExpiresAt?: string;
  nextRecommendedAt: string;
  nextWashRule: NextWashRule;
  customNextWashAt?: string;
}

export function computeWashSchedule(input: WashScheduleInput): WashScheduleResult {
  const customIso = parseDateInputToIso(input.customNextWashDate);

  if (input.coatingApplied) {
    const durationDays = Math.max(
      1,
      Math.min(730, Math.round(input.coatingDurationDays ?? 30)),
    );
    const coatingProductName =
      input.coatingProductName?.trim().slice(0, 80) || '코팅제';
    const coatingExpiresAt = computeNextWashDateIso(
      input.washedAtIso,
      durationDays,
    );
    const leadDays =
      durationDays > COATING_REMINDER_LEAD_DAYS ? COATING_REMINDER_LEAD_DAYS : 0;
    const autoNextAt = computeNextWashDateIso(
      input.washedAtIso,
      durationDays - leadDays,
    );

    if (customIso) {
      return {
        coatingApplied: true,
        coatingProductName,
        coatingDurationDays: durationDays,
        coatingExpiresAt,
        nextRecommendedAt: customIso,
        nextWashRule: 'custom',
        customNextWashAt: customIso,
      };
    }

    return {
      coatingApplied: true,
      coatingProductName,
      coatingDurationDays: durationDays,
      coatingExpiresAt,
      nextRecommendedAt: autoNextAt,
      nextWashRule: 'coating_d14',
    };
  }

  // Coating was NOT applied in this wash.
  if (customIso) {
    return {
      coatingApplied: false,
      nextRecommendedAt: customIso,
      nextWashRule: 'custom',
      customNextWashAt: customIso,
    };
  }

  // Keep counting from the previous coating (or previous wash) date instead of extending.
  const prevCoating = getActiveCoatingState(input.previousVehicleLogs);
  if (prevCoating) {
    const leadDays =
      prevCoating.coatingDurationDays > COATING_REMINDER_LEAD_DAYS
        ? COATING_REMINDER_LEAD_DAYS
        : 0;
    const prevNextAt = computeNextWashDateIso(
      prevCoating.coatingExpiresAt,
      -leadDays,
    );
    return {
      coatingApplied: false,
      nextRecommendedAt: prevNextAt,
      nextWashRule: 'inherited_previous',
    };
  }

  const prevLatest = input.previousVehicleLogs[0];
  if (prevLatest) {
    return {
      coatingApplied: false,
      nextRecommendedAt: prevLatest.nextRecommendedAt,
      nextWashRule: 'inherited_previous',
    };
  }

  return {
    coatingApplied: false,
    nextRecommendedAt: computeNextWashDateIso(
      input.washedAtIso,
      input.fallbackIntervalDays ?? DEFAULT_WASH_INTERVAL_DAYS,
    ),
    nextWashRule: 'default_14d',
  };
}

export function addWashLogEntry(input: {
  vehicleId: string;
  vehicleLabel: string;
  washType?: WashLogType;
  preWashDirtScore: number;
  productsUsed?: string[];
  note?: string;
  intervalDays?: number;
  washedAt?: string;
  coatingApplied?: boolean;
  coatingProductName?: string;
  coatingDurationDays?: number;
  customNextWashDate?: string | null;
}): WashLogEntry {
  const washedAtIso = parseDateInputToIso(input.washedAt) ?? new Date().toISOString();
  const current = getClientWashLogsSnapshot();
  const previousVehicleLogs = current.filter(
    (item) => item.vehicleId === input.vehicleId,
  );

  const schedule = computeWashSchedule({
    washedAtIso,
    coatingApplied: Boolean(input.coatingApplied),
    coatingProductName: input.coatingProductName,
    coatingDurationDays: input.coatingDurationDays,
    customNextWashDate: input.customNextWashDate,
    previousVehicleLogs,
    fallbackIntervalDays: input.intervalDays,
  });

  const entry: WashLogEntry = {
    id: `wlog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    vehicleId: input.vehicleId,
    vehicleLabel: input.vehicleLabel,
    washedAt: washedAtIso,
    washType: input.washType ?? 'self',
    preWashDirtScore: Math.max(0, Math.min(100, Math.round(input.preWashDirtScore))),
    productsUsed: (input.productsUsed ?? []).slice(0, 10),
    note: (input.note ?? '').trim().slice(0, 240),
    nextRecommendedAt: schedule.nextRecommendedAt,
    coatingApplied: schedule.coatingApplied,
    coatingProductName: schedule.coatingProductName,
    coatingDurationDays: schedule.coatingDurationDays,
    coatingExpiresAt: schedule.coatingExpiresAt,
    nextWashRule: schedule.nextWashRule,
    customNextWashAt: schedule.customNextWashAt,
  };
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

/** YYYY-MM-DD on the calendar of this device */
export function toLocalDate(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function getDaysRemaining(targetIso: string): number {
  const target = new Date(targetIso).getTime();
  if (Number.isNaN(target)) return 0;
  return Math.ceil((target - Date.now()) / 86_400_000);
}
