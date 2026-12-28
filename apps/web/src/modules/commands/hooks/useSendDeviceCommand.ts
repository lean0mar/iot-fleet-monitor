import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ICommandResponse } from '@fleet/contracts';
import { $QueryKeys, isSessionRequiredError, NO_SESSION } from '@/modules/core/api';
import type { ISendCommandVariables } from '../interfaces';
import { sendDeviceCommand } from '../services';

export const useSendDeviceCommand = () => {
  const queryClient = useQueryClient();
  const { mutate, isPending, error, reset } = useMutation<ICommandResponse, Error, ISendCommandVariables>({
    mutationFn: ({ deviceId, command }) => sendDeviceCommand(deviceId, command),
    onError: (error) => {
      if (isSessionRequiredError(error)) queryClient.setQueryData($QueryKeys.session, NO_SESSION);
    },
    onSettled: (_command, _error, { deviceId }) =>
      queryClient.invalidateQueries({ queryKey: $QueryKeys.deviceCommands(deviceId) }),
  });

  return {
    sendDeviceCommand: mutate,
    isSendingDeviceCommand: isPending,
    sendDeviceCommandError: error,
    resetSendDeviceCommand: reset,
  };
};
