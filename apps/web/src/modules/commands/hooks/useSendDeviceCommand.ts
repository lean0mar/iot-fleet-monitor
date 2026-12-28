import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ICommandResponse } from '@fleet/contracts';
import { $QueryKeys } from '@/modules/core/api';
import type { ISendCommandVariables } from '../interfaces';
import { sendDeviceCommand } from '../services';

export const useSendDeviceCommand = () => {
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useMutation<ICommandResponse, Error, ISendCommandVariables>({
    mutationFn: ({ deviceId, command }) => sendDeviceCommand(deviceId, command),
    onSettled: (_command, _error, { deviceId }) =>
      queryClient.invalidateQueries({ queryKey: $QueryKeys.deviceCommands(deviceId) }),
  });

  return {
    sendDeviceCommand: mutate,
    isSendingDeviceCommand: isPending,
    sendDeviceCommandError: error,
  };
};
