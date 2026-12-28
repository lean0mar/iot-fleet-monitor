import { Skeleton } from '@/modules/core/components';
import { COMMAND_LIST_CLASSES, COMMAND_ROW_CLASSES, COMMAND_SKELETON_KEYS } from '../../constants';

export const LoadingCommandHistory = () => (
  <div role="status" aria-busy="true" aria-label="Loading commands">
    <ul aria-hidden className={COMMAND_LIST_CLASSES}>
      {COMMAND_SKELETON_KEYS.map((key) => (
        <li key={key} className={COMMAND_ROW_CLASSES}>
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3 w-24" />
        </li>
      ))}
    </ul>
  </div>
);
