import type { IDeviceResponse, IFleetDevice, LiveEvent } from '@fleet/contracts';

export interface IRawReading {
  t: number;
  value: number;
}

export interface ISimulatedDevice {
  device: IFleetDevice;
  seed: number;
  isOnline: boolean;
  statusChangedAt: string;
  lastSeenAt: string | null;
  latest: IDeviceResponse['latest'];
  intervalMs: number;
  nextReportAt: number;
  rebootingUntil: number;
}

export type SimulationListener = (event: LiveEvent) => void;
