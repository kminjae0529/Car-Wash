import { DEFAULT_TUNED_CAR } from '@/data/tuning-options';
import { TunedCarStateSchema, type TunedCarState } from '@/types/wash';

const STORAGE_KEY = 'car_wash_tuned_car_v1';

const DEFAULT_STATE: TunedCarState = Object.freeze({
  car: DEFAULT_TUNED_CAR,
  widgetSubject: 'vehicle',
  snapshot: null,
  updatedAt: 0,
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
  // A new picture of the same car does not make it a newer car
  const isNewCar = Boolean(patch.car ?? patch.widgetSubject);
  const parsed = TunedCarStateSchema.safeParse({
    ...current,
    ...(isNewCar ? { updatedAt: Date.now() } : {}),
    ...patch,
  });
  return parsed.success ? save(parsed.data) : current;
}

/** Takes over a car saved elsewhere (JSON) if it was changed later than the one here */
export function applyNewerTunedCar(raw: string): boolean {
  try {
    const parsed = TunedCarStateSchema.safeParse(JSON.parse(raw));
    if (!parsed.success || parsed.data.updatedAt <= getClientTunedCarState().updatedAt) {
      return false;
    }
    save(parsed.data);
    return true;
  } catch {
    return false;
  }
}

function save(state: TunedCarState): TunedCarState {
  cached = state;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cached));
  } catch {
    // Private mode or full storage: the car still works until the window closes
  }
  notify();
  return state;
}
