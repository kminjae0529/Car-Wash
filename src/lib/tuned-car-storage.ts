import { DEFAULT_TUNED_CAR } from '@/data/tuning-options';
import { TunedCarStateSchema, type TunedCarState } from '@/types/wash';

const STORAGE_KEY = 'car_wash_tuned_car_v1';

const DEFAULT_STATE: TunedCarState = Object.freeze({
  car: DEFAULT_TUNED_CAR,
  widgetSubject: 'vehicle',
  snapshot: null,
});

let cached: TunedCarState | null = null;
const listeners = new Set<() => void>();
let isStorageBound = false;

function notify() {
  listeners.forEach((listener) => listener());
}

function load(): TunedCarState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? TunedCarStateSchema.safeParse(JSON.parse(raw)) : null;
    return parsed?.success ? parsed.data : DEFAULT_STATE;
  } catch {
    return DEFAULT_STATE;
  }
}

export function getServerTunedCarState(): TunedCarState {
  return DEFAULT_STATE;
}

export function getClientTunedCarState(): TunedCarState {
  cached ??= load();
  return cached;
}

/** The widget window and the app window follow each other through the storage event */
export function subscribeTunedCar(listener: () => void): () => void {
  listeners.add(listener);
  if (!isStorageBound && typeof window !== 'undefined') {
    isStorageBound = true;
    window.addEventListener('storage', (event) => {
      if (event.key && event.key !== STORAGE_KEY) return;
      cached = null;
      notify();
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

export function updateTunedCar(patch: Partial<TunedCarState>): TunedCarState {
  const current = getClientTunedCarState();
  const parsed = TunedCarStateSchema.safeParse({ ...current, ...patch });
  if (!parsed.success) return current;
  cached = parsed.data;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cached));
  } catch {
    // Private mode or full storage: the car still works until the window closes
  }
  notify();
  return cached;
}
