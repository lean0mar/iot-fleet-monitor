import { $Endpoints, API_BASE_URL, USE_MOCK } from '@/modules/core/api';
import type { ILiveSource } from '../interfaces';

export const openLiveSource = async (): Promise<ILiveSource> => {
  if (USE_MOCK) return new (await import('./mock')).MockLiveSource();
  return new EventSource(`${API_BASE_URL}${$Endpoints.live}`);
};
