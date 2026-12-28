import type { ISessionResponse } from '@fleet/contracts';
import { ApiError, MOCK_CREDENTIALS } from '@/modules/core/api';
import { mockSession, withLatency } from '@/modules/core/mocks';
import { INVALID_CREDENTIALS_ERROR } from '../constants';
import type { ICredentials } from '../interfaces';

export const mockGetSession = (): Promise<ISessionResponse> => withLatency(() => mockSession.current());

export const mockOpenSession = ({ username, password }: ICredentials): Promise<ISessionResponse> =>
  withLatency(() => {
    if (username !== MOCK_CREDENTIALS.username || password !== MOCK_CREDENTIALS.password) {
      const { status, code, message } = INVALID_CREDENTIALS_ERROR;
      throw new ApiError(status, code, message);
    }
    return mockSession.open(username);
  });

export const mockCloseSession = (): Promise<void> => withLatency(() => mockSession.close());
