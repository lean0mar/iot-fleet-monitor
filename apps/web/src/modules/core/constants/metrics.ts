import { METRICS, type Metric } from '@fleet/contracts';
import type { IMetricDisplay } from '../interfaces';
import { isKeyOf } from '../utils/isKeyOf';

export const METRIC_DISPLAY_MAP: Readonly<Record<Metric, IMetricDisplay>> = {
  [METRICS.Temperature]: { label: 'Temperature', shortLabel: 'Temp', unit: '°C', decimals: 1 },
  [METRICS.Humidity]: { label: 'Humidity', shortLabel: 'RH', unit: '%', decimals: 0 },
};

const UNKNOWN_METRIC_DECIMALS = 1;

export const getMetricDisplay = (value: string): IMetricDisplay =>
  isKeyOf(METRIC_DISPLAY_MAP, value)
    ? METRIC_DISPLAY_MAP[value]
    : {
        label: value,
        shortLabel: value,
        unit: '',
        decimals: UNKNOWN_METRIC_DECIMALS,
      };
