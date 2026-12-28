import { ApiError, SESSION_REQUIRED_ERROR } from '@/modules/core/api';
import { isKeyOf } from '@/modules/core/utils';

export const DEVICE_OFFLINE_ERROR = {
  status: 409,
  code: 'DEVICE_OFFLINE',
  message: 'The device is offline and cannot receive commands',
} as const;

const COMMAND_ERROR_MESSAGE_MAP = {
  [DEVICE_OFFLINE_ERROR.code]: 'The device went offline, so the command was not sent.',
  [SESSION_REQUIRED_ERROR.code]: 'Your session has expired, so the command was not sent. Sign in again.',
  COMMAND_NOT_SENT: 'The command could not reach the device. Try again in a moment.',
} as const;

const COMMAND_ERROR_FALLBACK = 'The command could not be sent. Try again in a moment.';

export const getCommandErrorMessage = (error: Error): string =>
  error instanceof ApiError && isKeyOf(COMMAND_ERROR_MESSAGE_MAP, error.code)
    ? COMMAND_ERROR_MESSAGE_MAP[error.code]
    : COMMAND_ERROR_FALLBACK;
