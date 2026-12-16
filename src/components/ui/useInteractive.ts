import { useSyncExternalStore } from 'react';

// SSR controls are visible before React can handle the first selection.
// No subscription is needed after the switch to the client snapshot.
const subscribe = () => () => undefined;

export function useInteractive() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
