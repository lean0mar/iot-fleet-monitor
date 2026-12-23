import type { IDeviceResponse } from '@fleet/contracts';

export type AreaStatusTone = 'normal' | 'alert' | 'offline';

export interface IDeviceArea {
  name: string;
  devices: IDeviceResponse[];
}

export interface IAreaStatus {
  label: string;
  tone: AreaStatusTone;
}
