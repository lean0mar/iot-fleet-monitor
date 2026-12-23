import { Skeleton } from '@/modules/core/components';
import { READINGS_CHART_HEIGHT_PX } from '../../constants';

export const LoadingReadingsChart = () => (
  <div role="status" aria-busy="true" aria-label="Loading readings" style={{ height: READINGS_CHART_HEIGHT_PX }}>
    <Skeleton className="size-full" />
  </div>
);
