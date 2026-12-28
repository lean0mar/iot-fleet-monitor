import type { ICommandResponse } from '@fleet/contracts';
import { ApiError } from '@/modules/core/api';
import { getFleetSimulation, withLatency } from '@/modules/core/mocks';
import { DEVICE_OFFLINE_ERROR } from '../constants';
import type { CommandRequest } from '../interfaces';

export const mockGetDeviceCommands = (deviceId: string): Promise<ICommandResponse[]> =>
  withLatency(() => getFleetSimulation().getCommands(deviceId));

export const mockSendDeviceCommand = (deviceId: string, command: CommandRequest): Promise<ICommandResponse> =>
  withLatency(() => {
    const sent = getFleetSimulation().sendCommand(
      deviceId,
      command.name,
      'intervalMs' in command ? command.intervalMs : null,
    );
    if (!sent) throw new ApiError(DEVICE_OFFLINE_ERROR.status, DEVICE_OFFLINE_ERROR.code, DEVICE_OFFLINE_ERROR.message);
    return sent;
  });
