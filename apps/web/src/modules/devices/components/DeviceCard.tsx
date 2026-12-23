import clsx from 'clsx';
import { memo, useId } from 'react';
import type { IDeviceResponse } from '@fleet/contracts';
import { METRIC_DISPLAY_MAP, STRETCHED_BUTTON_CLASSES, STRETCHED_CONTAINER_CLASSES } from '@/modules/core/constants';
import { formatNumber, formatValue } from '@/modules/core/utils';
import { DEVICE_STATE_DISPLAY_MAP, NO_POINTS, NO_READING, PRIMARY_METRIC, READING_TONE_CLASS_MAP } from '../constants';
import { useDeviceSparkline } from '../hooks';
import type { ReadingTone } from '../interfaces';
import { findRule, getDeviceState, getReadingTone, isOutOfRange } from '../utils';
import { DeviceCardFooter } from './DeviceCardFooter';
import { Sparkline } from './Sparkline';
import { StatusPill } from './StatusPill';

interface IDeviceCardProps {
  device: IDeviceResponse;
  onOpen: (deviceId: string) => void;
}

interface IOnlineReadingProps {
  value: number | undefined;
  tone: ReadingTone;
}

interface IOfflineReadingProps {
  value: number | undefined;
}

const describeReading = (device: IDeviceResponse, value: number | undefined): string => {
  if (value === undefined) return 'No reading yet';
  const reading = formatValue(PRIMARY_METRIC, value);
  return device.online ? `${METRIC_DISPLAY_MAP[PRIMARY_METRIC].label} ${reading}` : `Last reading ${reading}`;
};

const OnlineReading = ({ value, tone }: IOnlineReadingProps) => (
  <span
    className={clsx('block text-4xl font-semibold leading-none tracking-tight tabular', READING_TONE_CLASS_MAP[tone])}
  >
    {value === undefined ? NO_READING : formatNumber(PRIMARY_METRIC, value)}
    <span className="ml-1 text-base font-medium text-ink-500">{METRIC_DISPLAY_MAP[PRIMARY_METRIC].unit}</span>
  </span>
);

const OfflineReading = ({ value }: IOfflineReadingProps) => (
  <span className="flex h-9 items-end gap-2 leading-none">
    <span className="text-2xl font-semibold text-ink-500 tabular">
      {value === undefined ? NO_READING : formatValue(PRIMARY_METRIC, value)}
    </span>
    <span className="pb-0.5 text-xs text-ink-500">last reading</span>
  </span>
);

const DeviceCardComponent = ({ device, onOpen }: IDeviceCardProps) => {
  const state = getDeviceState(device);
  const { label, cardClass } = DEVICE_STATE_DISPLAY_MAP[state];
  const { deviceSparkline } = useDeviceSparkline(device.id);
  const primaryValue = device.latest[PRIMARY_METRIC]?.value;
  const rule = findRule(device, PRIMARY_METRIC);
  const reading = describeReading(device, primaryValue);
  const nameId = useId();
  const descriptionId = useId();

  return (
    <article
      aria-labelledby={nameId}
      className={clsx(
        'flex flex-col gap-3 rounded-xl border p-4 text-left transition-colors',
        STRETCHED_CONTAINER_CLASSES,
        cardClass,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="min-w-0">
          <button
            id={nameId}
            type="button"
            onClick={() => onOpen(device.id)}
            aria-describedby={descriptionId}
            className={clsx(
              'block max-w-full truncate text-left text-sm font-medium text-ink-100',
              STRETCHED_BUTTON_CLASSES,
            )}
          >
            {device.name}
          </button>
        </h3>
        <StatusPill state={state} />
      </div>
      <span id={descriptionId} hidden>
        {`${label}. ${reading}. Open details.`}
      </span>

      {device.online ? (
        <OnlineReading value={primaryValue} tone={getReadingTone(isOutOfRange(rule, primaryValue), device.online)} />
      ) : (
        <OfflineReading value={primaryValue} />
      )}

      <Sparkline points={deviceSparkline ?? NO_POINTS} min={rule?.min ?? null} max={rule?.max ?? null} state={state} />

      <DeviceCardFooter device={device} rule={rule} />
    </article>
  );
};

export const DeviceCard = memo(DeviceCardComponent);
