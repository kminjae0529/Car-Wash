import { z } from 'zod';
import { applyNewerTunedCar } from '@/lib/tuned-car-storage';
import { CarBarUpdateSchema, type CarBarUpdate, type TunedCarState } from '@/types/wash';

/** Talks to the menu bar app in `macos/`, which listens on this Mac only */
const APP_URL = 'http://127.0.0.1:17321';
const LINK_KEY = 'car_wash_car_bar_v1';
const listeners = new Set<() => void>();

interface CarBarHandler {
  postMessage: (message: string) => void;
}

const getHandler = () =>
  (window as Window & { webkit?: { messageHandlers?: { carBar?: CarBarHandler } } }).webkit
    ?.messageHandlers?.carBar;

export const isInsideCarBar = (): boolean => Boolean(getHandler());

/** True once the app has answered on this browser. Until then nothing is sent in the background */
export function isCarBarLinked(): boolean {
  try {
    return window.localStorage.getItem(LINK_KEY) === '1';
  } catch {
    return false;
  }
}

export function subscribeCarBarLink(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function rememberLink(): void {
  if (isCarBarLinked()) return;
  try {
    window.localStorage.setItem(LINK_KEY, '1');
  } catch {
    return;
  }
  listeners.forEach((listener) => listener());
}

export function describeTunedCar(state: TunedCarState): CarBarUpdate {
  return {
    modelNameKo: state.car.name,
    statusText: '튜닝 완료',
    snapshotDataUrl: state.snapshot ?? undefined,
    tunedCarState: JSON.stringify(state),
  };
}

/** Inside the app's own window: hands every change to the menu bar */
export function updateOwnCarBar(state: TunedCarState): void {
  getHandler()?.postMessage(JSON.stringify(describeTunedCar(state)));
}

/** Inside the app: switches between the menu bar popover and a window that stays on top */
export function toggleFloatingCarBar(): void {
  getHandler()?.postMessage('toggle-floating');
}

/** The app reports which of the two it is showing */
export function subscribeFloatingCarBar(listener: (isFloating: boolean) => void): () => void {
  const handle = (event: Event) => {
    if (event instanceof CustomEvent) listener(event.detail === true);
  };
  window.addEventListener('car-bar-floating', handle);
  return () => window.removeEventListener('car-bar-floating', handle);
}

export type CarBarResult = 'sent' | 'stale' | 'offline';

/** From the browser. "stale": the car in the menu bar was changed later than this one */
export async function sendToCarBar(update: CarBarUpdate): Promise<CarBarResult> {
  const parsed = CarBarUpdateSchema.safeParse(update);
  if (!parsed.success) return 'offline';
  try {
    const response = await fetch(`${APP_URL}/sync`, {
      method: 'POST',
      mode: 'cors',
      // A simple request, so that no preflight is needed
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(parsed.data),
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok && response.status !== 409) return 'offline';
    rememberLink();
    return response.ok ? 'sent' : 'stale';
  } catch {
    return 'offline';
  }
}

const TunedCarAnswerSchema = z.object({ tunedCarState: z.string().nullable() });

/** Takes over the car tuned inside the menu bar when it is the newer one. False when the app is off */
export async function pullFromCarBar(): Promise<boolean> {
  try {
    const response = await fetch(`${APP_URL}/car`, {
      mode: 'cors',
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return false;
    const answer = TunedCarAnswerSchema.safeParse(await response.json());
    if (!answer.success) return false;
    if (answer.data.tunedCarState) applyNewerTunedCar(answer.data.tunedCarState);
    rememberLink();
    return true;
  } catch {
    return false;
  }
}
