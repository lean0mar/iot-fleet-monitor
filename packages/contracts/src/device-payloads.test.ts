import { describe, expect, it } from 'vitest';
import {
  COMMAND_MAX_AGE_MS,
  CommandAckSchema,
  isCommandExpired,
  isCommandName,
  DeviceStatusPayloadSchema,
  TelemetryReadingSchema,
} from './device-payloads.js';

describe('TelemetryReadingSchema', () => {
  const valid = { msgId: 'a1', ts: 1_765_800_000_000, value: 4.2, unit: '°C' };

  it('accepts a valid reading and keeps unknown fields from newer firmware', () => {
    const parsed = TelemetryReadingSchema.parse({ ...valid, firmware: '2.1.0' });
    expect(parsed).toMatchObject({ ...valid, firmware: '2.1.0' });
  });

  it.each([
    ['a missing msgId', { ...valid, msgId: undefined }],
    ['a non numeric value', { ...valid, value: '4.2' }],
    ['NaN', { ...valid, value: Number.NaN }],
    ['a fractional timestamp', { ...valid, ts: 1.5 }],
    ['a raw string', 'not json'],
    ['a msgId with a colon', { ...valid, msgId: 'boot:42' }],
    ['a msgId longer than 64 characters', { ...valid, msgId: 'a'.repeat(65) }],
  ])('rejects %s', (_label, payload) => {
    expect(TelemetryReadingSchema.safeParse(payload).success).toBe(false);
  });
});

describe('DeviceStatusPayloadSchema', () => {
  it('only accepts online and offline', () => {
    expect(DeviceStatusPayloadSchema.safeParse('online').success).toBe(true);
    expect(DeviceStatusPayloadSchema.safeParse('offline').success).toBe(true);
    expect(DeviceStatusPayloadSchema.safeParse('rebooting').success).toBe(false);
  });
});

describe('CommandAckSchema', () => {
  it('requires a known status', () => {
    expect(CommandAckSchema.safeParse({ commandId: 'c1', status: 'done', ts: 1 }).success).toBe(true);
    expect(CommandAckSchema.safeParse({ commandId: 'c1', status: 'ok', ts: 1 }).success).toBe(false);
  });
});

describe('isCommandName', () => {
  it('accepts the known commands only', () => {
    expect(isCommandName('reboot')).toBe(true);
    expect(isCommandName('set-interval')).toBe(true);
    expect(isCommandName('self-destruct')).toBe(false);
  });
});

describe('isCommandExpired', () => {
  const ISSUED_AT = 1_765_800_000_000;

  it('keeps a command valid up to its maximum age', () => {
    expect(isCommandExpired(ISSUED_AT, ISSUED_AT + COMMAND_MAX_AGE_MS)).toBe(false);
  });

  it('expires a command older than its maximum age', () => {
    expect(isCommandExpired(ISSUED_AT, ISSUED_AT + COMMAND_MAX_AGE_MS + 1)).toBe(true);
  });
});
