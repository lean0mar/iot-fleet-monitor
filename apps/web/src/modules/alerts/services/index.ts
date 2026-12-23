import type { IAlertResponse, IPaginatedResponse } from '@fleet/contracts';
import { $Endpoints, httpGet, USE_MOCK } from '@/modules/core/api';
import type { IAlertsQuery } from '../interfaces';

export const getAlerts = async (query: IAlertsQuery): Promise<IPaginatedResponse<IAlertResponse>> => {
  if (USE_MOCK) return (await import('./mock')).mockGetAlerts(query);
  const { status, page, limit, deviceId } = query;
  return httpGet<IPaginatedResponse<IAlertResponse>>($Endpoints.alerts, {
    status,
    page,
    limit,
    ...(deviceId ? { deviceId } : {}),
  });
};
