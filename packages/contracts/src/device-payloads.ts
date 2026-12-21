import { z } from 'zod';

export const MESSAGE_ID_REGEX = /^[A-Za-z0-9_-]{1,64}$/;

const PAYLOAD_LIMITS = { unitMaxLength: 16, commandIdMaxLength: 64, reasonMaxLength: 200 } as const;

export const DEVICE_STATUS = { Online: 'online', Offline: 'offline' } as const;
export type DeviceStatus = (typeof DEVICE_STATUS)[keyof typeof DEVICE_STATUS];

export const DeviceStatusPayloadSchema = z.enum([DEVICE_STATUS.Online, DEVICE_STATUS.Offline]);

export const TelemetryReadingSchema = z.looseObject({
  msgId: z.string().regex(MESSAGE_ID_REGEX),
  ts: z.number().int().positive(),
  value: z.number().finite(),
  unit: z.string().max(PAYLOAD_LIMITS.unitMaxLength).optional(),
});
export type TelemetryReadingPayload = z.infer<typeof TelemetryReadingSchema>;

export const COMMAND_NAMES = { SetInterval: 'set-interval', Reboot: 'reboot' } as const;
export type CommandName = (typeof COMMAND_NAMES)[keyof typeof COMMAND_NAMES];

const KNOWN_COMMANDS: ReadonlySet<string> = new Set(Object.values(COMMAND_NAMES));

export const isCommandName = (value: string): value is CommandName => KNOWN_COMMANDS.has(value);

export const COMMAND_INTERVAL_LIMITS_MS = { min: 1_000, max: 60_000 } as const;

export const COMMAND_MAX_AGE_MS = 30_000;

export const isCommandExpired = (issuedAt: number, now: number): boolean => now - issuedAt > COMMAND_MAX_AGE_MS;

export const SetIntervalParamsSchema = z.object({
  intervalMs: z.number().int().min(COMMAND_INTERVAL_LIMITS_MS.min).max(COMMAND_INTERVAL_LIMITS_MS.max),
});
export const DeviceCommandPayloadSchema = z.object({
  commandId: z.string().min(1).max(PAYLOAD_LIMITS.commandIdMaxLength),
  issuedAt: z.number().int().positive(),
  params: z.record(z.string(), z.unknown()),
});
export type DeviceCommandPayload = z.infer<typeof DeviceCommandPayloadSchema>;

export const COMMAND_ACK_STATUS = { Done: 'done', Failed: 'failed' } as const;
export type CommandAckStatus = (typeof COMMAND_ACK_STATUS)[keyof typeof COMMAND_ACK_STATUS];

export const CommandAckSchema = z.looseObject({
  commandId: z.string().min(1).max(PAYLOAD_LIMITS.commandIdMaxLength),
  status: z.enum([COMMAND_ACK_STATUS.Done, COMMAND_ACK_STATUS.Failed]),
  ts: z.number().int().positive(),
  reason: z.string().max(PAYLOAD_LIMITS.reasonMaxLength).optional(),
});
export type CommandAckPayload = z.infer<typeof CommandAckSchema>;
