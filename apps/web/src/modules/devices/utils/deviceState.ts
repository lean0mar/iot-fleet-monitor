import type { IDeviceResponse, IThresholdRule, Metric } from '@fleet/contracts';
import { PRIMARY_METRIC } from '../constants';
import type { DeviceState, ReadingTone } from '../interfaces';

export const getDeviceState = (device: IDeviceResponse): DeviceState => {
  if (!device.online) return 'offline';
  if (device.openAlerts > 0) return 'alert';
  return 'ok';
};

export const secondaryMetrics = (device: IDeviceResponse): Metric[] =>
  device.rules.map((rule) => rule.metric).filter((metric) => metric !== PRIMARY_METRIC);

export const findRule = (device: IDeviceResponse, metric: Metric): IThresholdRule | undefined =>
  device.rules.find((candidate) => candidate.metric === metric);

export const isOutOfRange = (rule: IThresholdRule | undefined, value: number | undefined): boolean => {
  if (!rule || value === undefined) return false;
  return (rule.max !== null && value > rule.max) || (rule.min !== null && value < rule.min);
};

export const getReadingTone = (isReadingOutOfRange: boolean, isOnline: boolean): ReadingTone => {
  if (!isOnline) return 'stale';
  return isReadingOutOfRange ? 'alert' : 'current';
};
