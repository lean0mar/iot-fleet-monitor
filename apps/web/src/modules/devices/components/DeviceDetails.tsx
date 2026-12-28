import clsx from 'clsx';
import { type ReactNode, useState } from 'react';
import type { IDeviceResponse, Metric } from '@fleet/contracts';
import { getMetricDisplay } from '@/modules/core/constants';
import { formatNumber } from '@/modules/core/utils';
import {
  getDeviceKindDisplay,
  NO_LIMITS_LABEL,
  NO_READING,
  PRIMARY_METRIC,
  READING_TONE_CLASS_MAP,
} from '../constants';
import type { ISegmentedOption } from '../interfaces';
import { findRule, formatSafeRange, getDeviceState, getReadingTone, isOutOfRange } from '../utils';
import { DeviceReadingsSection } from './DeviceReadingsSection';
import { DeviceStats } from './DeviceStats';
import { StatusPill } from './StatusPill';

interface IDeviceDetailsProps {
  device: IDeviceResponse;
  controls?: ReactNode;
  history?: ReactNode;
}

export const DeviceDetails = ({ device, controls, history }: IDeviceDetailsProps) => {
  const [metric, setMetric] = useState<Metric>(PRIMARY_METRIC);
  const state = getDeviceState(device);
  const rule = findRule(device, metric);
  const latest = device.latest[metric];
  const isLatestOutOfRange = isOutOfRange(rule, latest?.value);
  const metricOptions: ISegmentedOption<Metric>[] = device.rules.map((candidate) => ({
    value: candidate.metric,
    label: getMetricDisplay(candidate.metric).label,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <p
            className={clsx(
              'text-5xl font-semibold leading-none tracking-tight tabular',
              READING_TONE_CLASS_MAP[getReadingTone(isLatestOutOfRange, device.online)],
            )}
          >
            {latest ? formatNumber(metric, latest.value) : NO_READING}
            <span className="ml-1.5 text-xl font-medium text-ink-500">{getMetricDisplay(metric).unit}</span>
          </p>
          <p className="text-sm text-ink-300">{rule ? formatSafeRange(rule) : NO_LIMITS_LABEL}</p>
        </div>
        <div className="flex flex-col items-end gap-2 text-right">
          <StatusPill state={state} />
          <p className="text-xs text-ink-500">
            {getDeviceKindDisplay(device.kind).kind} · {device.location}
          </p>
        </div>
      </div>

      <DeviceReadingsSection
        deviceId={device.id}
        metric={metric}
        metricOptions={metricOptions}
        rule={rule}
        onMetricChange={setMetric}
      />

      <DeviceStats device={device} excludedMetric={metric} />

      {controls}

      {history}
    </div>
  );
};
