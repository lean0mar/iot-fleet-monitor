import type { ILiveReading } from '@fleet/contracts';
import { useLiveStore } from '../store/live.store';

export const useLiveFeed = (): ILiveReading[] => useLiveStore((state) => state.feed);
