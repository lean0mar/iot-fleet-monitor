import { useQuery } from '@tanstack/react-query';
import type { IDeviceResponse } from '@fleet/contracts';
import { $QueryKeys } from '@/modules/core/api';
import { DEVICES_REFETCH_MS } from '../constants';
import { getDevices } from '../services';

export const useDevices = () => {
  const { data, isPending, isFetching, isLoadingError, error, errorUpdateCount, refetch } = useQuery<IDeviceResponse[]>(
    {
      queryKey: $QueryKeys.devices,
      queryFn: getDevices,
      refetchInterval: DEVICES_REFETCH_MS,
    },
  );

  return {
    isGettingDevices: isPending,
    isRefetchingDevices: isFetching && !isPending,
    isRetryingDevices: isFetching && isPending && errorUpdateCount > 0,
    isDevicesError: isLoadingError,
    devicesError: error,
    refetchDevices: refetch,

    devices: data,
  };
};
