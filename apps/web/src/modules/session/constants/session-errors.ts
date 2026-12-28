import { ApiError } from '@/modules/core/api';
import { isKeyOf } from '@/modules/core/utils';

export const INVALID_CREDENTIALS_ERROR = {
  status: 401,
  code: 'INVALID_CREDENTIALS',
  message: 'The user or the password is not right',
} as const;

const SIGN_IN_ERROR_MESSAGE_MAP = {
  [INVALID_CREDENTIALS_ERROR.code]: 'The user or the password is not right.',
  TOO_MANY_ATTEMPTS: 'Too many attempts. Wait a minute and try again.',
} as const;

const SIGN_IN_ERROR_FALLBACK = 'You could not be signed in. Try again in a moment.';

export const MISSING_CREDENTIALS_ERROR = 'Enter the user and the password.';

export const getSignInErrorMessage = (error: Error): string =>
  error instanceof ApiError && isKeyOf(SIGN_IN_ERROR_MESSAGE_MAP, error.code)
    ? SIGN_IN_ERROR_MESSAGE_MAP[error.code]
    : SIGN_IN_ERROR_FALLBACK;
