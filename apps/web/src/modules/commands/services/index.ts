import type { ICommandResponse } from '@fleet/contracts';
import { $Endpoints, httpGet, httpPost, USE_MOCK } from '@/modules/core/api';
import type { CommandRequest } from '../interfaces';

export const getDeviceCommands = async (deviceId: string): Promise<ICommandResponse[]> => {
  if (USE_MOCK) return (await import('./mock')).mockGetDeviceCommands(deviceId);
  return httpGet<ICommandResponse[]>($Endpoints.deviceCommands(deviceId));
};

export const sendDeviceCommand = async (deviceId: string, command: CommandRequest): Promise<ICommandResponse> => {
  if (USE_MOCK) return (await import('./mock')).mockSendDeviceCommand(deviceId, command);
  return httpPost<ICommandResponse>($Endpoints.deviceCommands(deviceId), command);
};
