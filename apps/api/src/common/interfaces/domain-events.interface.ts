import type { ILiveReading } from '@fleet/contracts';

export interface IReadingStoredEvent extends ILiveReading {
  isLatest: boolean;
}
