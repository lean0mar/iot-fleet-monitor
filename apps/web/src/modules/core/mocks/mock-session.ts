import type { ISessionResponse } from '@fleet/contracts';
import { NO_SESSION } from '../api';
import { MS_PER_HOUR } from '../constants';

const STORAGE_KEY = 'fleet-mock-session';
const SESSION_TTL_MS = 8 * MS_PER_HOUR;

const read = (): ISessionResponse => {
  const stored = sessionStorage.getItem(STORAGE_KEY);
  return stored ? (JSON.parse(stored) as ISessionResponse) : NO_SESSION;
};

export const mockSession = {
  current: (): ISessionResponse => {
    const session = read();
    return session.expiresAt !== null && Date.parse(session.expiresAt) > Date.now() ? session : NO_SESSION;
  },
  open: (username: string): ISessionResponse => {
    const session: ISessionResponse = {
      username,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    return session;
  },
  close: (): void => sessionStorage.removeItem(STORAGE_KEY),
};
