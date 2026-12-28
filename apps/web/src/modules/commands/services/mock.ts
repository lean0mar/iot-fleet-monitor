import type { ICommandResponse } from '@fleet/contracts';
import { ApiError, SESSION_REQUIRED_ERROR } from '@/modules/core/api';
import { getFleetSimulation, mockSession, withLatency } from '@/modules/core/mocks';
import { DEVICE_OFFLINE_ERROR } from '../constants';
import type { CommandRequest } from '../interfaces';

export const mockGetDeviceCommands = (deviceId: string): Promise<ICommandResponse[]> =>
  withLatency(() => getFleetSimulation().getCommands(deviceId));

export const mockSendDeviceCommand = (deviceId: string, command: CommandRequest): Promise<ICommandResponse> =>
  withLatency(() => {
    const { username } = mockSession.current();
    if (username === null) {
      const { status, code, message } = SESSION_REQUIRED_ERROR;
      throw new ApiError(status, code, message);
    }
    const sent = getFleetSimulation().sendCommand(
      deviceId,
      command.name,
      'intervalMs' in command ? command.intervalMs : null,
      username,
    );
    if (!sent) throw new ApiError(DEVICE_OFFLINE_ERROR.status, DEVICE_OFFLINE_ERROR.code, DEVICE_OFFLINE_ERROR.message);
    return sent;
  });
