import { useId } from 'react';
import { DEVICE_CHANNEL_PATHS, type ILiveReading } from '@fleet/contracts';
import { InlineState, SectionTitle } from '@/modules/core/components';
import { formatClock, formatValue } from '@/modules/core/utils';
import { useLiveFeed } from '../hooks';

interface ILiveFeedItemProps {
  reading: ILiveReading;
}

const LiveFeedItem = ({ reading }: ILiveFeedItemProps) => (
  <li className="grid grid-cols-[auto_1fr_auto] items-baseline gap-x-3 text-xs">
    <span className="text-ink-500 tabular">{formatClock(reading.recordedAt)}</span>
    <span className="truncate font-mono text-ink-300">
      {DEVICE_CHANNEL_PATHS.telemetry(reading.deviceId, reading.metric)}
    </span>
    <span className="text-sm font-semibold text-ink-100 tabular">{formatValue(reading.metric, reading.value)}</span>
  </li>
);

const LiveFeedList = () => {
  const feed = useLiveFeed();

  if (feed.length === 0) return <InlineState title="Waiting for the first reading." />;

  return (
    <ol className="flex flex-col gap-2">
      {feed.map((reading) => (
        <LiveFeedItem key={`${reading.deviceId}-${reading.metric}-${reading.recordedAt}`} reading={reading} />
      ))}
    </ol>
  );
};

export const LiveFeed = () => {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <SectionTitle id={titleId}>Live MQTT messages</SectionTitle>
      <LiveFeedList />
    </section>
  );
};
