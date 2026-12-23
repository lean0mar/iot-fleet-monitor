import { useQuery } from '@tanstack/react-query';
import { ALERT_STATUS, type IAlertResponse, type IPaginatedResponse } from '@fleet/contracts';
import { $QueryKeys } from '@/modules/core/api';
import { ALERTS_DEVICE_HISTORY_LIMIT, ALERTS_FIRST_PAGE } from '../constants';
import { getAlerts } from '../services';

export const useDeviceAlerts = (
  deviceId: string,
  page: number = ALERTS_FIRST_PAGE,
  limit: number = ALERTS_DEVICE_HISTORY_LIMIT,
) => {
  const { data, isPending, isFetching, isLoadingError, error, errorUpdateCount, refetch } = useQuery<
    IPaginatedResponse<IAlertResponse>
  >({
    queryKey: $QueryKeys.alerts(ALERT_STATUS.Closed, page, limit, deviceId),
    queryFn: () => getAlerts({ status: ALERT_STATUS.Closed, page, limit, deviceId }),
  });

  return {
    isGettingDeviceAlerts: isPending,
    isRefetchingDeviceAlerts: isFetching && !isPending,
    isRetryingDeviceAlerts: isFetching && isPending && errorUpdateCount > 0,
    isDeviceAlertsError: isLoadingError,
    deviceAlertsError: error,
    refetchDeviceAlerts: refetch,

    deviceAlerts: data,
  };
};
