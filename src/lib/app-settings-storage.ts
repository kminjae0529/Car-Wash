import { z } from 'zod';

export const AppSettingsSchema = z.object({
  nearbyRadiusMinutes: z.union([z.literal(10), z.literal(15), z.literal(20)]),
  washCycleDays: z.union([
    z.literal(7),
    z.literal(14),
    z.literal(21),
    z.literal(30),
  ]),
  weatherAlertEnabled: z.boolean(),
  showDirtMarkersByDefault: z.boolean(),
});

export type AppSettings = z.infer<typeof AppSettingsSchema>;

const SETTINGS_STORAGE_KEY = 'car_wash_app_settings_v1';

export const DEFAULT_APP_SETTINGS: AppSettings = Object.freeze({
  nearbyRadiusMinutes: 10,
  washCycleDays: 14,
  weatherAlertEnabled: true,
  showDirtMarkersByDefault: true,
});

let cachedSettings: AppSettings | null = null;
const listeners = new Set<() => void>();
let storageListenerBound = false;

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function loadSettingsFromStorage(): AppSettings {
  if (typeof window === 'undefined') {
    return DEFAULT_APP_SETTINGS;
  }
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_APP_SETTINGS;
    }
    const parsed = AppSettingsSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return DEFAULT_APP_SETTINGS;
    }
    return parsed.data;
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export function getServerAppSettingsSnapshot(): AppSettings {
  return DEFAULT_APP_SETTINGS;
}

export function getClientAppSettingsSnapshot(): AppSettings {
  if (cachedSettings) {
    return cachedSettings;
  }
  cachedSettings = loadSettingsFromStorage();
  return cachedSettings;
}

export function subscribeAppSettings(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== 'undefined' && !storageListenerBound) {
    window.addEventListener('storage', (event) => {
      if (!event.key || event.key === SETTINGS_STORAGE_KEY) {
        cachedSettings = null;
        notify();
      }
    });
    storageListenerBound = true;
  }
  return () => {
    listeners.delete(listener);
  };
}

export function updateAppSettings(
  updater: (prev: AppSettings) => AppSettings,
): AppSettings {
  const current = getClientAppSettingsSnapshot();
  const nextRaw = updater(current);
  const parsed = AppSettingsSchema.safeParse(nextRaw);
  const next = parsed.success ? parsed.data : DEFAULT_APP_SETTINGS;
  cachedSettings = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota / privacy mode storage errors
    }
  }
  notify();
  return next;
}

export function resetAppSettings(): AppSettings {
  cachedSettings = DEFAULT_APP_SETTINGS;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  notify();
  return DEFAULT_APP_SETTINGS;
}
