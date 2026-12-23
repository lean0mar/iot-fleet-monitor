import { useQuery } from '@tanstack/react-query';
import type { IFleetReadingsResponse, Metric, ReadingWindow } from '@fleet/contracts';
import { $QueryKeys } from '@/modules/core/api';
import { READINGS_STALE_MS } from '../constants';
import { getFleetReadings } from '../services';

export const useFleetReadings = <TData = IFleetReadingsResponse>(
  metric: Metric,
  readingWindow: ReadingWindow,
  select?: (data: IFleetReadingsResponse) => TData,
) => {
  const { data, isPending, isFetching, isLoadingError, error, errorUpdateCount, refetch } = useQuery<
    IFleetReadingsResponse,
    Error,
    TData
  >({
    queryKey: $QueryKeys.fleetReadings(metric, readingWindow),
    queryFn: () => getFleetReadings(metric, readingWindow),
    staleTime: READINGS_STALE_MS,
    select,
  });

  return {
    isGettingFleetReadings: isPending,
    isRefetchingFleetReadings: isFetching && !isPending,
    isRetryingFleetReadings: isFetching && isPending && errorUpdateCount > 0,
    isFleetReadingsError: isLoadingError,
    fleetReadingsError: error,
    refetchFleetReadings: refetch,

    fleetReadings: data,
  };
};
