import type { TunedCarState } from '@/types/wash';

/** Talks to the menu bar app in `macos/`, which listens on this Mac only */
const SYNC_URL = 'http://127.0.0.1:17321/sync';

interface CarBarHandler {
  postMessage: (message: string) => void;
}

const describe = ({ car, snapshot }: TunedCarState) => ({
  modelNameKo: car.name,
  statusText: '튜닝 완료',
  snapshotDataUrl: snapshot ?? undefined,
});

/** Inside the app's own window: keeps the picture in the menu bar up to date */
export function updateOwnCarBar(state: TunedCarState): void {
  const handler = (
    window as Window & { webkit?: { messageHandlers?: { carBar?: CarBarHandler } } }
  ).webkit?.messageHandlers?.carBar;
  handler?.postMessage(JSON.stringify(describe(state)));
}

/** From the browser: hands the whole car over. False when the app is not running */
export async function sendToCarBar(state: TunedCarState): Promise<boolean> {
  try {
    const response = await fetch(SYNC_URL, {
      method: 'POST',
      mode: 'cors',
      // A simple request, so that no preflight is needed
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ ...describe(state), tunedCarState: JSON.stringify(state) }),
      signal: AbortSignal.timeout(4000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
