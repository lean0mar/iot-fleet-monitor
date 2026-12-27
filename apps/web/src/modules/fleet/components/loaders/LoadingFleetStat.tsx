import { Skeleton } from '@/modules/core/components';
import { FLEET_SUMMARY_STAT_CLASSES } from '../../constants/fleet-summary';

export const LoadingFleetStat = () => (
  <div className={FLEET_SUMMARY_STAT_CLASSES}>
    <Skeleton className="h-3 w-24" />
    <Skeleton className="h-10 w-20" />
    <Skeleton className="h-3 w-28" />
  </div>
);
