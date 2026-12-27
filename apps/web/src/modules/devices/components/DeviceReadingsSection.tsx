import clsx from 'clsx';
import { lazy, Suspense, useState } from 'react';
import { type IThresholdRule, type Metric, type ReadingWindow, READING_WINDOWS } from '@fleet/contracts';
import { InlineState } from '@/modules/core/components';
import { getMetricDisplay } from '@/modules/core/constants';
import { READING_WINDOW_OPTIONS } from '../constants';
import { useDeviceReadings } from '../hooks';
import type { ISegmentedOption } from '../interfaces';
import { LoadingReadingsChart } from './loaders';
import { SegmentedControl } from './SegmentedControl';

const ReadingsChart = lazy(() => import('./ReadingsChart').then((module) => ({ default: module.ReadingsChart })));

interface IDeviceReadingsSectionProps {
  deviceId: string;
  metric: Metric;
  metricOptions: readonly ISegmentedOption<Metric>[];
  rule: IThresholdRule | undefined;
  onMetricChange: (metric: Metric) => void;
}

interface IReadingsBodyProps {
  deviceId: string;
  metric: Metric;
  readingWindow: ReadingWindow;
  rule: IThresholdRule | undefined;
}

const ReadingsBody = ({ deviceId, metric, readingWindow, rule }: IReadingsBodyProps) => {
  const {
    deviceReadings,
    isGettingDeviceReadings,
    isRefetchingDeviceReadings,
    isRetryingDeviceReadings,
    isDeviceReadingsError,
    refetchDeviceReadings,
  } = useDeviceReadings(deviceId, metric, readingWindow);

  if (isGettingDeviceReadings && !isRetryingDeviceReadings) return <LoadingReadingsChart />;
  if (isDeviceReadingsError || isRetryingDeviceReadings)
    return (
      <InlineState
        tone="error"
        title="Readings could not be loaded"
        isRetrying={isRetryingDeviceReadings}
        onRetry={() => void refetchDeviceReadings()}
      />
    );
  if (!deviceReadings) return null;
  if (deviceReadings.points.length === 0)
    return <InlineState title="No readings in this window" description="The device has not reported yet." />;

  return (
    <figure
      aria-label={`${getMetricDisplay(deviceReadings.metric).label} readings`}
      aria-busy={isRefetchingDeviceReadings}
      className={clsx('transition-opacity', isRefetchingDeviceReadings && 'opacity-60')}
    >
      <Suspense fallback={<LoadingReadingsChart />}>
        <ReadingsChart metric={deviceReadings.metric} points={deviceReadings.points} rule={rule} />
      </Suspense>
    </figure>
  );
};

export const DeviceReadingsSection = ({
  deviceId,
  metric,
  metricOptions,
  rule,
  onMetricChange,
}: IDeviceReadingsSectionProps) => {
  const [readingWindow, setReadingWindow] = useState<ReadingWindow>(READING_WINDOWS.FifteenMinutes);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl label="Metric" value={metric} options={metricOptions} onChange={onMetricChange} />
        <SegmentedControl
          label="Time window"
          value={readingWindow}
          options={READING_WINDOW_OPTIONS}
          onChange={setReadingWindow}
        />
      </div>
      <ReadingsBody deviceId={deviceId} metric={metric} readingWindow={readingWindow} rule={rule} />
    </div>
  );
};
