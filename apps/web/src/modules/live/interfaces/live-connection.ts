import type { LiveEvent } from '@fleet/contracts';
import type { ILiveSource } from './live-source';
import type { LiveStatus } from './live-status';

export interface ILiveConnectionTiming {
  reconnectInitialMs: number;
  reconnectMaxMs: number;
  flushFallbackMs: number;
}

export interface ILiveConnectionOptions {
  open: () => Promise<ILiveSource>;
  onStatus: (status: LiveStatus) => void;
  onEvents: (events: LiveEvent[]) => void;
  onReconnected: () => void;
  timing: ILiveConnectionTiming;
}

export interface ILiveConnection {
  close: () => void;
}
