import clsx from 'clsx';
import { useId } from 'react';
import { ALERT_STATUS, type IAlertResponse } from '@fleet/contracts';
import { ElapsedSince } from '@/modules/core/components';
import { getMetricDisplay, STRETCHED_BUTTON_CLASSES, STRETCHED_CONTAINER_CLASSES } from '@/modules/core/constants';
import { formatClock, formatSince } from '@/modules/core/utils';
import { ALERT_ITEM_BOX_CLASSES, getAlertStatusDisplay } from '../constants';
import { describeAlert } from '../utils/describeAlert';

interface IAlertItemProps {
  alert: IAlertResponse;
  onOpenDevice: (deviceId: string) => void;
}

export const AlertItem = ({ alert, onOpenDevice }: IAlertItemProps) => {
  const isOpen = alert.status === ALERT_STATUS.Open;
  const { itemClass, timeClass } = getAlertStatusDisplay(alert.status);
  const { direction, threshold, peak, duration } = describeAlert(alert);
  const summaryId = useId();
  const timeId = useId();

  return (
    <li
      className={clsx(
        ALERT_ITEM_BOX_CLASSES,
        STRETCHED_CONTAINER_CLASSES,
        'text-left transition-colors hover:bg-ink-750',
        itemClass,
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpenDevice(alert.deviceId)}
          aria-describedby={`${summaryId} ${timeId}`}
          className={clsx('text-left text-sm font-medium text-ink-100', STRETCHED_BUTTON_CLASSES)}
        >
          {alert.deviceName}
        </button>
        <span id={timeId} className={clsx('text-xs font-medium tabular', timeClass)}>
          {isOpen ? (
            <ElapsedSince since={alert.openedAt} format={formatSince} />
          ) : (
            formatClock(alert.closedAt ?? alert.openedAt)
          )}
        </span>
      </span>
      <span id={summaryId} className="text-sm text-ink-300">
        {getMetricDisplay(alert.metric).label} {direction} {threshold}, peak{' '}
        <span className="font-semibold text-ink-100 tabular">{peak}</span>
        {duration && <span className="text-ink-500"> for {duration}</span>}
      </span>
    </li>
  );
};
