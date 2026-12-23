import { create } from 'zustand';
import type { ILiveReading } from '@fleet/contracts';
import { $LiveStatus, LIVE_FEED_SIZE } from '../constants';
import type { LiveStatus } from '../interfaces';

interface ILiveState {
  status: LiveStatus;
  feed: ILiveReading[];
  setStatus: (status: LiveStatus) => void;
  pushReadings: (readings: readonly ILiveReading[]) => void;
  reset: () => void;
}

export const useLiveStore = create<ILiveState>((set) => ({
  status: $LiveStatus.Connecting,
  feed: [],
  setStatus: (status) => set({ status }),
  pushReadings: (readings) => set((state) => ({ feed: [...readings, ...state.feed].slice(0, LIVE_FEED_SIZE) })),
  reset: () => set({ status: $LiveStatus.Connecting, feed: [] }),
}));
