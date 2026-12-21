import { COMMAND_ACK_STATUS, COMMAND_MAX_AGE_MS, COMMAND_NAMES, DEVICE_TOPICS } from '@fleet/contracts';
import { describe, expect, it, vi } from 'vitest';
import { CommandHandler } from './command-handler.js';
import { COMMAND_FAILURE_REASONS } from './constants/device.constants.js';
import type { ICommandTarget } from './interfaces/index.js';

const DEVICE_ID = 'cold-room-01';
const NOW = 1_765_800_000_000;

const setup = () => {
  const target: ICommandTarget = { id: DEVICE_ID, changeInterval: vi.fn(), reboot: vi.fn() };
  const logger = { warn: vi.fn() };
  return { target, logger, handler: new CommandHandler(target, logger) };
};

const command = (name: string, params: Record<string, unknown> = {}, issuedAt = NOW): [string, Buffer] => [
  DEVICE_TOPICS.command('demo', DEVICE_ID, name),
  Buffer.from(JSON.stringify({ commandId: 'c-1', issuedAt, params })),
];

describe('CommandHandler', () => {
  it('changes the interval and acks done', () => {
    const { target, handler } = setup();

    const ack = handler.handle(...command(COMMAND_NAMES.SetInterval, { intervalMs: 5_000 }), NOW);

    expect(target.changeInterval).toHaveBeenCalledWith(5_000);
    expect(ack).toEqual({
      name: COMMAND_NAMES.SetInterval,
      payload: { commandId: 'c-1', ts: NOW, status: COMMAND_ACK_STATUS.Done },
    });
  });

  it('fails an interval out of range without touching the device', () => {
    const { target, handler } = setup();

    const ack = handler.handle(...command(COMMAND_NAMES.SetInterval, { intervalMs: 10 }), NOW);

    expect(target.changeInterval).not.toHaveBeenCalled();
    expect(ack?.payload).toMatchObject({
      status: COMMAND_ACK_STATUS.Failed,
      reason: COMMAND_FAILURE_REASONS.IntervalOutOfRange,
    });
  });

  it('reboots the device and acks done', () => {
    const { target, handler } = setup();

    const ack = handler.handle(...command(COMMAND_NAMES.Reboot), NOW);

    expect(target.reboot).toHaveBeenCalled();
    expect(ack?.payload.status).toBe(COMMAND_ACK_STATUS.Done);
  });

  it('fails an unknown command', () => {
    const { handler } = setup();

    const ack = handler.handle(...command('self-destruct'), NOW);

    expect(ack).toMatchObject({
      name: 'self-destruct',
      payload: { status: COMMAND_ACK_STATUS.Failed, reason: COMMAND_FAILURE_REASONS.UnknownCommand },
    });
  });

  it('fails an expired command without executing it', () => {
    const { target, logger, handler } = setup();
    const issuedAt = NOW - COMMAND_MAX_AGE_MS - 1;

    const ack = handler.handle(...command(COMMAND_NAMES.Reboot, {}, issuedAt), NOW);

    expect(target.reboot).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(ack).toEqual({
      name: COMMAND_NAMES.Reboot,
      payload: {
        commandId: 'c-1',
        ts: NOW,
        status: COMMAND_ACK_STATUS.Failed,
        reason: COMMAND_FAILURE_REASONS.Expired,
      },
    });
  });

  it('still executes a command right at its maximum age', () => {
    const { target, handler } = setup();

    const ack = handler.handle(...command(COMMAND_NAMES.Reboot, {}, NOW - COMMAND_MAX_AGE_MS), NOW);

    expect(target.reboot).toHaveBeenCalled();
    expect(ack?.payload.status).toBe(COMMAND_ACK_STATUS.Done);
  });

  it('ignores an ack topic and drops a payload that breaks the contract', () => {
    const { handler } = setup();

    expect(handler.handle(DEVICE_TOPICS.commandAck('demo', DEVICE_ID, 'reboot'), Buffer.from('{}'), NOW)).toBeNull();
    expect(handler.handle(DEVICE_TOPICS.command('demo', DEVICE_ID, 'reboot'), Buffer.from('nope'), NOW)).toBeNull();
  });
});
