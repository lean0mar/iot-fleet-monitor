import type { ISessionResponse } from '@fleet/contracts';
import { $Endpoints, httpDelete, httpGet, httpPost, USE_MOCK } from '@/modules/core/api';
import type { ICredentials } from '../interfaces';

export const getSession = async (): Promise<ISessionResponse> => {
  if (USE_MOCK) return (await import('./mock')).mockGetSession();
  return httpGet<ISessionResponse>($Endpoints.session);
};

export const openSession = async (credentials: ICredentials): Promise<ISessionResponse> => {
  if (USE_MOCK) return (await import('./mock')).mockOpenSession(credentials);
  return httpPost<ISessionResponse>($Endpoints.session, credentials);
};

export const closeSession = async (): Promise<void> => {
  if (USE_MOCK) return (await import('./mock')).mockCloseSession();
  await httpDelete($Endpoints.session);
};
