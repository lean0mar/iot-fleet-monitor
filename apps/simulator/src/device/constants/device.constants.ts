import { COMMAND_ACK_STATUS } from '@fleet/contracts';
import type { ICommandOutcome } from '../interfaces/index.js';

export const MQTT_PROTOCOL_VERSION = 5;
export const RECONNECT_PERIOD_MS = 2_000;
export const RECONNECT_DISABLED = 0;
export const CLIENT_ID_PREFIX = 'device-';
export const COMMAND_WILDCARD = '+';
export const PAYLOAD_ENCODING = 'utf8';

export const QOS = { Telemetry: 0, Status: 1, Command: 1, Ack: 1 } as const;

export const REBOOT_DOWNTIME_MS = 5_000;
export const REBOOT_ACK_GRACE_MS = 500;
export const SHUTDOWN_PUBLISH_TIMEOUT_MS = 1_000;

export const INVALID_READING_VALUE = 'NaN';

export const COMMAND_FAILURE_REASONS = {
  UnknownCommand: 'unknown command',
  IntervalOutOfRange: 'intervalMs out of range',
  Expired: 'command expired',
} as const;

export const COMMAND_OUTCOMES = {
  Done: { status: COMMAND_ACK_STATUS.Done },
  UnknownCommand: { status: COMMAND_ACK_STATUS.Failed, reason: COMMAND_FAILURE_REASONS.UnknownCommand },
  IntervalOutOfRange: { status: COMMAND_ACK_STATUS.Failed, reason: COMMAND_FAILURE_REASONS.IntervalOutOfRange },
  Expired: { status: COMMAND_ACK_STATUS.Failed, reason: COMMAND_FAILURE_REASONS.Expired },
} as const satisfies Record<string, ICommandOutcome>;

export const DEVICE_LOG_MESSAGES = {
  Connected: 'device connected',
  MqttError: 'mqtt error',
  PowerLost: 'power lost',
  InvalidCommand: 'invalid command dropped',
  ExpiredCommand: 'expired command rejected',
  IntervalChanged: 'interval changed',
  Rebooting: 'rebooting',
} as const;
