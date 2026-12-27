import { useQuery } from '@tanstack/react-query';
import type { AlertStatus, IAlertResponse, IPaginatedResponse } from '@fleet/contracts';
import { $QueryKeys } from '@/modules/core/api';
import { ALERTS_FIRST_PAGE, ALERTS_PANEL_LIMIT } from '../constants';
import { getAlerts } from '../services';

export const useAlerts = (
  status: AlertStatus,
  page: number = ALERTS_FIRST_PAGE,
  limit: number = ALERTS_PANEL_LIMIT,
) => {
  const { data, isPending, isFetching, isLoadingError, error, errorUpdateCount, refetch } = useQuery<
    IPaginatedResponse<IAlertResponse>
  >({
    queryKey: $QueryKeys.alerts(status, page, limit),
    queryFn: () => getAlerts({ status, page, limit }),
  });

  return {
    isGettingAlerts: isPending,
    isRefetchingAlerts: isFetching && !isPending,
    isRetryingAlerts: isFetching && isPending && errorUpdateCount > 0,
    isAlertsError: isLoadingError,
    alertsError: error,
    refetchAlerts: refetch,

    alerts: data,
  };
};
