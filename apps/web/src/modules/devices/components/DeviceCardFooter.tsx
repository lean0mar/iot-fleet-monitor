import type { IDeviceResponse, IThresholdRule } from '@fleet/contracts';
import { ElapsedSince } from '@/modules/core/components';
import { getMetricDisplay } from '@/modules/core/constants';
import { formatElapsed, formatValue } from '@/modules/core/utils';
import { formatSafeRange, secondaryMetrics } from '../utils';

interface IDeviceCardFooterProps {
  device: IDeviceResponse;
  rule: IThresholdRule | undefined;
}

interface ISecondaryReadingProps {
  device: IDeviceResponse;
}

const SecondaryReading = ({ device }: ISecondaryReadingProps) => {
  const [secondary] = secondaryMetrics(device);
  const latest = secondary ? device.latest[secondary] : undefined;
  if (!secondary || !latest) return null;

  return (
    <>
      <span className="text-sm leading-4 font-semibold text-ink-100 tabular">
        {formatValue(secondary, latest.value)}
      </span>{' '}
      {getMetricDisplay(secondary).shortLabel}
    </>
  );
};

export const DeviceCardFooter = ({ device, rule }: IDeviceCardFooterProps) => (
  <span className="flex h-4 items-center justify-between gap-3 text-xs text-ink-500">
    <span className="tabular">{rule ? formatSafeRange(rule) : null}</span>
    <span className="tabular">
      {device.online ? (
        <SecondaryReading device={device} />
      ) : (
        <span className="text-offline">
          Offline <ElapsedSince since={device.statusChangedAt} format={formatElapsed} />
        </span>
      )}
    </span>
  </span>
);
