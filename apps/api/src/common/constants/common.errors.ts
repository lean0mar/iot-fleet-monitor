import { HttpStatus } from '@nestjs/common';

export const COMMON_ERRORS = {
  INVALID_DEVICE_ID: {
    status: HttpStatus.BAD_REQUEST,
    code: 'INVALID_DEVICE_ID',
    message: 'Device id must be lowercase letters and digits separated by single hyphens',
  },
  VALIDATION: {
    status: HttpStatus.BAD_REQUEST,
    code: 'BAD_REQUEST',
    message: 'The query parameters failed validation',
  },
  UNKNOWN_HTTP_STATUS: {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    code: 'HTTP_ERROR',
    message: 'The request failed with an unrecognized status',
  },
  INTERNAL: { status: HttpStatus.INTERNAL_SERVER_ERROR, code: 'INTERNAL_ERROR', message: 'Unexpected error' },
} as const;
