import type { ISessionResponse } from '@fleet/contracts';
import { ApiError } from './http-client';

export const NO_SESSION: ISessionResponse = { username: null, expiresAt: null };

export const SESSION_REQUIRED_ERROR = {
  status: 401,
  code: 'SESSION_REQUIRED',
  message: 'Sign in to send commands',
} as const;

export const isSessionRequiredError = (error: Error): boolean =>
  error instanceof ApiError && error.code === SESSION_REQUIRED_ERROR.code;
