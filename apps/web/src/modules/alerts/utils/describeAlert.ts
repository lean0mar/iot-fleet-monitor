import type { IAlertResponse } from '@fleet/contracts';
import { formatDuration, formatValue } from '@/modules/core/utils';
import { getAlertKindDisplay } from '../constants';
import type { IAlertDescription } from '../interfaces';

const alertDurationMs = (openedAt: string, closedAt: string): number =>
  new Date(closedAt).getTime() - new Date(openedAt).getTime();

export const describeAlert = (alert: IAlertResponse): IAlertDescription => ({
  ...getAlertKindDisplay(alert.kind),
  threshold: formatValue(alert.metric, alert.threshold),
  peak: formatValue(alert.metric, alert.peakValue),
  duration: alert.closedAt ? formatDuration(alertDurationMs(alert.openedAt, alert.closedAt)) : null,
});
