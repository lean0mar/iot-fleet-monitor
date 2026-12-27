import type { IFleetDevice } from '@fleet/contracts';
import type { DeviceLogger } from '../types/device.types.js';

export interface IVirtualDeviceOptions {
  device: IFleetDevice;
  seed: number;
  tenant: string;
  mqttUrl: string;
  password: string;
  intervalMs: number;
  cycleSeconds: number;
  duplicateEvery: number;
  invalidEvery: number;
  startedAt: number;
  logger: DeviceLogger;
}
