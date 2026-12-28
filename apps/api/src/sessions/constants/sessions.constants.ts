import { HttpStatus } from '@nestjs/common';

export const SESSION_REDIS = Symbol('SESSION_REDIS');

export const SESSION_COOKIE = 'fleet_session';
export const SESSION_TTL_SECONDS = 8 * 60 * 60;
export const SESSION_TOKEN_BYTES = 32;

export const LOGIN_ATTEMPTS_LIMIT = 5;
export const LOGIN_ATTEMPTS_WINDOW_SECONDS = 60;

export const CREDENTIAL_MAX_LENGTH = 128;

export const SESSION_KEYS = {
  session: (tokenHash: string): string => `session:${tokenHash}`,
  attempts: (client: string): string => `session-attempts:${client}`,
} as const;

export const SESSIONS_MESSAGES = {
  OPENED: (username: string): string => `Session opened by ${username}`,
  REJECTED: (client: string): string => `Rejected sign in from ${client}`,
  BLOCKED: (client: string): string => `Too many sign in attempts from ${client}`,
} as const;

export const SESSIONS_ERRORS = {
  INVALID_CREDENTIALS: {
    status: HttpStatus.UNAUTHORIZED,
    code: 'INVALID_CREDENTIALS',
    message: 'The user or the password is not right',
  },
  REQUIRED: {
    status: HttpStatus.UNAUTHORIZED,
    code: 'SESSION_REQUIRED',
    message: 'Sign in to send commands',
  },
  TOO_MANY_ATTEMPTS: {
    status: HttpStatus.TOO_MANY_REQUESTS,
    code: 'TOO_MANY_ATTEMPTS',
    message: 'Too many attempts, wait a minute and try again',
  },
} as const;
