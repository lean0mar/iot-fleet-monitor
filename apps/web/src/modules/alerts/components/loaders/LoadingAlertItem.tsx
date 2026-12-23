import clsx from 'clsx';
import { Skeleton } from '@/modules/core/components';
import { ALERT_ITEM_BOX_CLASSES } from '../../constants';

export const LoadingAlertItem = () => (
  <li className={clsx(ALERT_ITEM_BOX_CLASSES, 'border-ink-700')}>
    <span className="flex items-center justify-between gap-2">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-3 w-12" />
    </span>
    <Skeleton className="h-5 w-48" />
  </li>
);
