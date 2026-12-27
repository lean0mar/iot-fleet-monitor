import type { AlertStatus } from '@fleet/contracts';
import { InlineState, SectionTitle } from '@/modules/core/components';
import { useSelectedDevice } from '@/modules/core/hooks';
import { ALERT_LIST_CLASSES, ALERT_STATUS_DISPLAY_MAP } from '../constants';
import { useAlerts } from '../hooks';
import type { IAlertListQuery } from '../interfaces';
import { AlertItem } from './AlertItem';
import { LoadingAlertList } from './loaders';

interface IAlertListSectionProps {
  status: AlertStatus;
}

interface IAlertListBodyProps {
  status: AlertStatus;
  alertsQuery: IAlertListQuery;
}

const AlertListBody = ({ status, alertsQuery }: IAlertListBodyProps) => {
  const { alerts, isGettingAlerts, isRetryingAlerts, isAlertsError, refetchAlerts } = alertsQuery;
  const { openDevice } = useSelectedDevice();
  const { title, error, empty, emptyTone } = ALERT_STATUS_DISPLAY_MAP[status];

  if (isGettingAlerts && !isRetryingAlerts) return <LoadingAlertList label={`Loading ${title.toLowerCase()}`} />;
  if (isAlertsError || isRetryingAlerts)
    return (
      <InlineState tone="error" title={error} isRetrying={isRetryingAlerts} onRetry={() => void refetchAlerts()} />
    );
  if (!alerts) return null;
  if (alerts.items.length === 0) return <InlineState tone={emptyTone} title={empty} />;

  return (
    <ul className={ALERT_LIST_CLASSES}>
      {alerts.items.map((alert) => (
        <AlertItem key={alert.id} alert={alert} onOpenDevice={openDevice} />
      ))}
    </ul>
  );
};

export const AlertListSection = ({ status }: IAlertListSectionProps) => {
  const alertsQuery = useAlerts(status);
  const { alerts } = alertsQuery;
  const { title, hasCount } = ALERT_STATUS_DISPLAY_MAP[status];

  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <header className="flex items-center justify-between">
        <SectionTitle>{title}</SectionTitle>
        {hasCount && alerts && <span className="text-xs font-semibold text-ink-100 tabular">{alerts.total}</span>}
      </header>
      <AlertListBody status={status} alertsQuery={alertsQuery} />
    </section>
  );
};
