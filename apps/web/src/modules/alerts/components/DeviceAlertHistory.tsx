import type { IAlertResponse } from '@fleet/contracts';
import { InlineState, SectionTitle } from '@/modules/core/components';
import { formatClock } from '@/modules/core/utils';
import { ALERT_HISTORY_LIST_CLASSES, ALERT_HISTORY_ROW_CLASSES } from '../constants';
import { useDeviceAlerts } from '../hooks';
import { describeAlert } from '../utils/describeAlert';
import { LoadingAlertHistory } from './loaders';

interface IDeviceAlertHistoryProps {
  deviceId: string;
}

interface IHistoryBodyProps {
  deviceId: string;
}

interface IHistoryEntryProps {
  alert: IAlertResponse;
}

const HistoryEntry = ({ alert }: IHistoryEntryProps) => {
  const { kind, threshold, peak, duration } = describeAlert(alert);

  return (
    <li className={ALERT_HISTORY_ROW_CLASSES}>
      <span className="text-ink-300">
        {kind} {threshold}, peak <span className="font-semibold text-ink-100 tabular">{peak}</span>
      </span>
      <span className="shrink-0 text-xs text-ink-500 tabular">
        {formatClock(alert.openedAt)} · {duration}
      </span>
    </li>
  );
};

const HistoryBody = ({ deviceId }: IHistoryBodyProps) => {
  const { deviceAlerts, isGettingDeviceAlerts, isRetryingDeviceAlerts, isDeviceAlertsError, refetchDeviceAlerts } =
    useDeviceAlerts(deviceId);

  if (isGettingDeviceAlerts && !isRetryingDeviceAlerts) return <LoadingAlertHistory />;
  if (isDeviceAlertsError || isRetryingDeviceAlerts)
    return (
      <InlineState
        tone="error"
        title="History could not be loaded"
        isRetrying={isRetryingDeviceAlerts}
        onRetry={() => void refetchDeviceAlerts()}
      />
    );
  if (!deviceAlerts) return null;
  if (deviceAlerts.items.length === 0) return <InlineState title="No resolved alerts on this device yet." />;

  return (
    <ul className={ALERT_HISTORY_LIST_CLASSES}>
      {deviceAlerts.items.map((alert) => (
        <HistoryEntry key={alert.id} alert={alert} />
      ))}
    </ul>
  );
};

export const DeviceAlertHistory = ({ deviceId }: IDeviceAlertHistoryProps) => (
  <section aria-label="Alert history" className="flex flex-col gap-3">
    <SectionTitle as="h3">Alert history</SectionTitle>
    <HistoryBody deviceId={deviceId} />
  </section>
);
