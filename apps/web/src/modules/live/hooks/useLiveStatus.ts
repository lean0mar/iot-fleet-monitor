import type { LiveStatus } from '../interfaces';
import { useLiveStore } from '../store/live.store';

export const useLiveStatus = (): LiveStatus => useLiveStore((state) => state.status);
