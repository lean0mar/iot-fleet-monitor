import { Skeleton } from '@/modules/core/components';
import { ALERT_HISTORY_LIST_CLASSES, ALERT_HISTORY_ROW_CLASSES, ALERT_HISTORY_SKELETON_KEYS } from '../../constants';

export const LoadingAlertHistory = () => (
  <div role="status" aria-busy="true" aria-label="Loading alert history">
    <ul aria-hidden className={ALERT_HISTORY_LIST_CLASSES}>
      {ALERT_HISTORY_SKELETON_KEYS.map((key) => (
        <li key={key} className={ALERT_HISTORY_ROW_CLASSES}>
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-3 w-24" />
        </li>
      ))}
    </ul>
  </div>
);
