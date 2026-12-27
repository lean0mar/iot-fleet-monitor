import { useSyncExternalStore } from 'react';
import { sharedClock } from '../utils';

export const useNow = (): number => useSyncExternalStore(sharedClock.subscribe, sharedClock.getSnapshot);
