import type { IFleetSummaryResponse } from '@fleet/contracts';
import { $Endpoints, httpGet, USE_MOCK } from '@/modules/core/api';

export const getFleetSummary = async (): Promise<IFleetSummaryResponse> => {
  if (USE_MOCK) return (await import('./mock')).mockGetFleetSummary();
  return httpGet<IFleetSummaryResponse>($Endpoints.fleetSummary);
};
