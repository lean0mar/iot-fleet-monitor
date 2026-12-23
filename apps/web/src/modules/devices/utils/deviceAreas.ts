import type { IDeviceResponse } from '@fleet/contracts';
import { groupBy } from '@/modules/core/utils';
import { DEVICE_GRID_XL_COLUMNS } from '../constants';
import type { DeviceState, IAreaStatus, IDeviceArea } from '../interfaces';
import { getDeviceState } from './deviceState';

export const groupByArea = (devices: IDeviceResponse[]): IDeviceArea[] =>
  Array.from(
    groupBy(devices, (device) => device.location),
    ([name, members]) => ({ name, devices: members }),
  );

const countInState = (devices: IDeviceResponse[], state: DeviceState): number =>
  devices.filter((device) => getDeviceState(device) === state).length;

export const describeArea = (devices: IDeviceResponse[]): IAreaStatus[] => {
  const alerts = countInState(devices, 'alert');
  const offline = countInState(devices, 'offline');
  const status: IAreaStatus[] = [];
  if (alerts > 0) status.push({ label: `${alerts} in alert`, tone: 'alert' });
  if (offline > 0) status.push({ label: `${offline} offline`, tone: 'offline' });
  return status.length > 0 ? status : [{ label: 'All normal', tone: 'normal' }];
};

export const areaColumnSpan = (deviceCount: number): string => `span ${Math.min(deviceCount, DEVICE_GRID_XL_COLUMNS)}`;
