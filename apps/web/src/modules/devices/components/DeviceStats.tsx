import type { ReactNode } from 'react';
import type { IDeviceResponse, Metric } from '@fleet/contracts';
import { ElapsedSince } from '@/modules/core/components';
import { getMetricDisplay, MS_PER_SECOND } from '@/modules/core/constants';
import { formatValue } from '@/modules/core/utils';
import { INTERVAL_UNIT_LABEL, NO_READING } from '../constants';

interface IDeviceStatsProps {
  device: IDeviceResponse;
  excludedMetric: Metric;
}

interface IDeviceStatProps {
  label: string;
  children: ReactNode;
}

const DeviceStat = ({ label, children }: IDeviceStatProps) => (
  <div className="flex flex-col gap-1">
    <dt className="text-sm font-medium text-ink-300">{label}</dt>
    <dd className="text-sm font-semibold text-ink-100 tabular">{children}</dd>
  </div>
);

export const DeviceStats = ({ device, excludedMetric }: IDeviceStatsProps) => (
  <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 border-y border-ink-700 py-4">
    {device.rules
      .filter((candidate) => candidate.metric !== excludedMetric)
      .map(({ metric }) => {
        const latest = device.latest[metric];
        return (
          <DeviceStat key={metric} label={getMetricDisplay(metric).label}>
            {latest ? formatValue(metric, latest.value) : NO_READING}
          </DeviceStat>
        );
      })}
    <DeviceStat label="Last seen">
      <ElapsedSince since={device.lastSeenAt} />
    </DeviceStat>
    <DeviceStat label="Reports every">
      {device.telemetryIntervalMs / MS_PER_SECOND} {INTERVAL_UNIT_LABEL}
    </DeviceStat>
  </dl>
);
