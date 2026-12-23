import type { IFleetSummaryResponse } from '@fleet/contracts';
import { getFleetSimulation, withLatency } from '@/modules/core/mocks';

export const mockGetFleetSummary = (): Promise<IFleetSummaryResponse> =>
  withLatency(() => getFleetSimulation().getSummary());
