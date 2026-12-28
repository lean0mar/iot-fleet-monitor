import { HttpStatus } from '@nestjs/common';

export const COMMAND_PUBLISH_TIMEOUT_MS = 5_000;

export const COMMAND_FAILURE_REASONS = { NotSent: 'broker unreachable' } as const;

export const COMMANDS_MESSAGES = {
  SENT: (name: string, deviceId: string, id: string): string => `Command ${name} ${id} sent to ${deviceId}`,
  UNCONFIRMED: (name: string, deviceId: string, id: string): string =>
    `The broker did not confirm command ${name} ${id} to ${deviceId} in time`,
  NOT_SENT: (name: string, deviceId: string, id: string): string =>
    `Command ${name} ${id} could not be sent to ${deviceId}`,
} as const;

export const COMMANDS_ERRORS = {
  DEVICE_OFFLINE: {
    status: HttpStatus.CONFLICT,
    code: 'DEVICE_OFFLINE',
    message: 'The device is offline and cannot receive commands',
  },
  NOT_SENT: {
    status: HttpStatus.SERVICE_UNAVAILABLE,
    code: 'COMMAND_NOT_SENT',
    message: 'The command could not be sent, try again in a moment',
  },
} as const;
