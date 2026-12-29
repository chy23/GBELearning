import { useSyncExternalStore } from 'react';
import { appStore } from './index';
import type { SessionState } from './index';

export function useAppStore(): SessionState {
  return useSyncExternalStore(
    (listener) => appStore.subscribe(listener),
    () => appStore.getState(),
  );
}
