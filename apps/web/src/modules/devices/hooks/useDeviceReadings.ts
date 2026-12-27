import { useQuery } from '@tanstack/react-query';
import type { IReadingSeriesResponse, Metric, ReadingWindow } from '@fleet/contracts';
import { $QueryKeys } from '@/modules/core/api';
import { READINGS_STALE_MS } from '../constants';
import { getDeviceReadings } from '../services';

export const useDeviceReadings = (deviceId: string, metric: Metric, readingWindow: ReadingWindow) => {
  const { data, isPending, isFetching, isLoadingError, error, errorUpdateCount, refetch } =
    useQuery<IReadingSeriesResponse>({
      queryKey: $QueryKeys.deviceReadings(deviceId, metric, readingWindow),
      queryFn: () => getDeviceReadings(deviceId, metric, readingWindow),
      placeholderData: (previous) => (previous?.metric === metric ? previous : undefined),
      staleTime: READINGS_STALE_MS,
    });

  return {
    isGettingDeviceReadings: isPending,
    isRefetchingDeviceReadings: isFetching && !isPending,
    isRetryingDeviceReadings: isFetching && isPending && errorUpdateCount > 0,
    isDeviceReadingsError: isLoadingError,
    deviceReadingsError: error,
    refetchDeviceReadings: refetch,

    deviceReadings: data,
  };
};
