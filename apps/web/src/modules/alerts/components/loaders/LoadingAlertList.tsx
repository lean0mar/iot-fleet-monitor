import { ALERT_LIST_CLASSES, ALERT_LIST_SKELETON_KEYS } from '../../constants';
import { LoadingAlertItem } from './LoadingAlertItem';

interface ILoadingAlertListProps {
  label: string;
}

export const LoadingAlertList = ({ label }: ILoadingAlertListProps) => (
  <div role="status" aria-busy="true" aria-label={label}>
    <ul aria-hidden className={ALERT_LIST_CLASSES}>
      {ALERT_LIST_SKELETON_KEYS.map((key) => (
        <LoadingAlertItem key={key} />
      ))}
    </ul>
  </div>
);
