import { useQuery } from '@tanstack/react-query';
import type { IFleetSummaryResponse } from '@fleet/contracts';
import { $QueryKeys } from '@/modules/core/api';
import { SUMMARY_REFETCH_MS } from '../constants/fleet-summary';
import { getFleetSummary } from '../services';

export const useFleetSummary = () => {
  const { data, isPending, isFetching, isLoadingError, error, errorUpdateCount, refetch } =
    useQuery<IFleetSummaryResponse>({
      queryKey: $QueryKeys.fleetSummary,
      queryFn: getFleetSummary,
      refetchInterval: SUMMARY_REFETCH_MS,
    });

  return {
    isGettingFleetSummary: isPending,
    isRefetchingFleetSummary: isFetching && !isPending,
    isRetryingFleetSummary: isFetching && isPending && errorUpdateCount > 0,
    isFleetSummaryError: isLoadingError,
    fleetSummaryError: error,
    refetchFleetSummary: refetch,

    fleetSummary: data,
  };
};
