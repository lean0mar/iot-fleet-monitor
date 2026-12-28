import { HttpStatus } from '@nestjs/common';
import type { IRetryPolicy } from '@api/common/interfaces/index.js';

export const COMMAND_PUBLISH_TIMEOUT_MS = 5_000;

export const COMMAND_EXPIRY_CHECK_INTERVAL_MS = 2_000;

export const RECENT_COMMANDS_LIMIT = 10;

export const COMMAND_ACK_RETRY: IRetryPolicy = { attempts: 5, baseDelayMs: 200 };

export const COMMAND_FAILURE_REASONS = {
  NotSent: 'broker unreachable',
  NoAnswer: 'no answer from the device',
} as const;

export const COMMANDS_MESSAGES = {
  SENT: (name: string, deviceId: string, id: string): string => `Command ${name} ${id} sent to ${deviceId}`,
  UNCONFIRMED: (name: string, deviceId: string, id: string): string =>
    `The broker did not confirm command ${name} ${id} to ${deviceId} in time`,
  NOT_SENT: (name: string, deviceId: string, id: string): string =>
    `Command ${name} ${id} could not be sent to ${deviceId}`,
  INVALID_ACK: (topic: string): string => `Dropped invalid command ack on ${topic}`,
  ACK_IGNORED: (id: string): string => `Ignored an ack for command ${id}, which is not pending`,
  ACK_FAILED: (id: string, attempts: number): string =>
    `Gave up storing the ack of command ${id} after ${attempts} attempts`,
  RESOLVED: (name: string, deviceId: string, status: string): string => `Command ${name} on ${deviceId}: ${status}`,
  EXPIRY_FAILED: 'Could not expire the commands without an answer',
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
