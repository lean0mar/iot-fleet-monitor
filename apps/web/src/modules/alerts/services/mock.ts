import type { IAlertResponse, IPaginatedResponse } from '@fleet/contracts';
import { getFleetSimulation, withLatency } from '@/modules/core/mocks';
import type { IAlertsQuery } from '../interfaces';

export const mockGetAlerts = ({
  status,
  page,
  limit,
  deviceId,
}: IAlertsQuery): Promise<IPaginatedResponse<IAlertResponse>> =>
  withLatency(() => getFleetSimulation().getAlerts(status, page, limit, deviceId));
