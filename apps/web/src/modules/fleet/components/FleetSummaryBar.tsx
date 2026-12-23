import clsx from 'clsx';
import type { ReactNode } from 'react';
import { InlineState } from '@/modules/core/components';
import { FLEET_SUMMARY_GRID_CLASSES, FLEET_SUMMARY_STAT_CLASSES, STAT_TONE_MAP } from '../constants/fleet-summary';
import { useFleetSummary } from '../hooks/useFleetSummary';
import type { StatTone } from '../interfaces/stat-tone';
import { formatCount } from '../utils/formatCount';
import { LoadingFleetSummary } from './loaders/LoadingFleetSummary';

interface IStatProps {
  label: string;
  value: string;
  detail: ReactNode;
  tone?: StatTone;
}

const Stat = ({ label, value, detail, tone = 'default' }: IStatProps) => (
  <div className={FLEET_SUMMARY_STAT_CLASSES}>
    <dt className="text-xs font-medium uppercase tracking-wide text-ink-300">{label}</dt>
    <dd className={clsx('text-3xl font-semibold tracking-tight tabular', STAT_TONE_MAP[tone])}>{value}</dd>
    <dd className="text-xs text-ink-500">{detail}</dd>
  </div>
);

export const FleetSummaryBar = () => {
  const { fleetSummary, isGettingFleetSummary, isRetryingFleetSummary, isFleetSummaryError, refetchFleetSummary } =
    useFleetSummary();

  if (isGettingFleetSummary && !isRetryingFleetSummary) return <LoadingFleetSummary />;
  if (isFleetSummaryError || isRetryingFleetSummary)
    return (
      <div className="border-y border-ink-700">
        <InlineState
          tone="error"
          title="Fleet summary could not be loaded"
          isRetrying={isRetryingFleetSummary}
          onRetry={() => void refetchFleetSummary()}
        />
      </div>
    );

  if (!fleetSummary) return null;

  const { devices, online, openAlerts, resolvedAlerts, readingsLastMinute } = fleetSummary;
  const offline = devices - online;
  return (
    <dl className={FLEET_SUMMARY_GRID_CLASSES}>
      <Stat
        label="Active alerts"
        value={formatCount(openAlerts)}
        detail={openAlerts > 0 ? 'Needs attention' : 'All in range'}
        tone={openAlerts > 0 ? 'alert' : 'ok'}
      />
      <Stat
        label="Online"
        value={`${formatCount(online)} / ${formatCount(devices)}`}
        detail={
          offline > 0 ? <span className="text-offline">{formatCount(offline)} offline</span> : 'Every device reporting'
        }
      />
      <Stat label="Readings per minute" value={formatCount(readingsLastMinute)} detail="Stored in TimescaleDB" />
      <Stat label="Resolved alerts" value={formatCount(resolvedAlerts)} detail="Since the stack started" />
    </dl>
  );
};
