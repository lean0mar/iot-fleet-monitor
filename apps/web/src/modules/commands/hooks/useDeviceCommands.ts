import { useQuery } from '@tanstack/react-query';
import type { ICommandResponse } from '@fleet/contracts';
import { $QueryKeys } from '@/modules/core/api';
import { getDeviceCommands } from '../services';

export const useDeviceCommands = (deviceId: string) => {
  const { data, isPending, isFetching, isLoadingError, error, errorUpdateCount, refetch } = useQuery<
    ICommandResponse[]
  >({
    queryKey: $QueryKeys.deviceCommands(deviceId),
    queryFn: () => getDeviceCommands(deviceId),
  });

  return {
    isGettingDeviceCommands: isPending,
    isRefetchingDeviceCommands: isFetching && !isPending,
    isRetryingDeviceCommands: isFetching && isPending && errorUpdateCount > 0,
    isDeviceCommandsError: isLoadingError,
    deviceCommandsError: error,
    refetchDeviceCommands: refetch,

    deviceCommands: data,
  };
};
