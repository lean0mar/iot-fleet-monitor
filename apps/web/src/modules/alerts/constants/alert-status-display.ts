import { ALERT_STATUS, type AlertStatus } from '@fleet/contracts';
import { isKeyOf } from '@/modules/core/utils';
import type { IAlertStatusDisplay } from '../interfaces';

export const ALERT_STATUS_DISPLAY_MAP: Readonly<Record<AlertStatus, IAlertStatusDisplay>> = {
  [ALERT_STATUS.Open]: {
    title: 'Active alerts',
    error: 'Alerts could not be loaded',
    empty: 'All readings are inside their safe range.',
    emptyTone: 'ok',
    hasCount: true,
    itemClass: 'border-alert/50 bg-alert/8',
    timeClass: 'text-alert',
  },
  [ALERT_STATUS.Closed]: {
    title: 'Recently resolved',
    error: 'History could not be loaded',
    empty: 'Nothing resolved yet.',
    emptyTone: 'neutral',
    hasCount: false,
    itemClass: 'border-ink-700',
    timeClass: 'text-ink-500',
  },
};

export const getAlertStatusDisplay = (value: string): IAlertStatusDisplay =>
  isKeyOf(ALERT_STATUS_DISPLAY_MAP, value)
    ? ALERT_STATUS_DISPLAY_MAP[value]
    : { ...ALERT_STATUS_DISPLAY_MAP[ALERT_STATUS.Closed], title: value };
