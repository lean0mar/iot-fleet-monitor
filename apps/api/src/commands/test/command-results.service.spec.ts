import { Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import { COMMAND_MAX_AGE_MS, COMMAND_NAMES, COMMAND_STATUS } from '@fleet/contracts';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import { DevicesService } from '@api/devices/devices.service.js';
import { COMMAND_ACK_RETRY, COMMAND_FAILURE_REASONS } from '../constants/commands.constants.js';
import { CommandsRepository } from '../repository/commands.repository.js';
import { CommandResultsService } from '../services/index.js';
import type { CommandAddress, CommandRecord, CommandResolution } from '../types/commands.types.js';

const DEVICE_ID = 'cold-room-03';
const COMMAND_ID = '0193c000-0000-7000-8000-000000000001';
const RECEIVED_AT = new Date('2026-12-28T10:00:01.000Z');
const TOPIC = 'v1/demo/devices/cold-room-03/commands/set-interval/ack';
const DONE = { commandId: COMMAND_ID, status: 'done', ts: RECEIVED_AT.getTime() };

const PENDING: CommandRecord = {
  id: COMMAND_ID,
  deviceId: DEVICE_ID,
  name: COMMAND_NAMES.SetInterval,
  intervalMs: 5_000,
  status: COMMAND_STATUS.Pending,
  reason: null,
  sentBy: 'demo',
  issuedAt: new Date('2026-12-28T10:00:00.000Z'),
  resolvedAt: null,
};

describe('CommandResultsService', () => {
  let resolvePending: Mock;
  let resolveOverdue: Mock;
  let setTelemetryInterval: Mock;
  let emit: Mock;
  let service: CommandResultsService;

  beforeEach(async () => {
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    resolvePending = vi.fn(async (_command: CommandAddress, resolution: CommandResolution) => ({
      ...PENDING,
      ...resolution,
    }));
    resolveOverdue = vi.fn().mockResolvedValue([]);
    setTelemetryInterval = vi.fn().mockResolvedValue(undefined);
    emit = vi.fn();
    const moduleRef = await Test.createTestingModule({
      providers: [
        CommandResultsService,
        { provide: CommandsRepository, useValue: { resolvePending, resolveOverdue } },
        { provide: DevicesService, useValue: { setTelemetryInterval } },
        { provide: EventEmitter2, useValue: { emit } },
      ],
    }).compile();
    service = moduleRef.get(CommandResultsService);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('acknowledge', () => {
    it('marks the command as done, stores the new interval and then announces it', async () => {
      await service.acknowledge(TOPIC, DONE, RECEIVED_AT);

      expect(resolvePending).toHaveBeenCalledWith(
        { id: COMMAND_ID, tenant: 'demo', deviceId: DEVICE_ID, name: COMMAND_NAMES.SetInterval },
        { status: COMMAND_STATUS.Done, reason: null, resolvedAt: RECEIVED_AT },
      );
      expect(setTelemetryInterval).toHaveBeenCalledWith(DEVICE_ID, 5_000);
      expect(emit).toHaveBeenCalledWith(
        DOMAIN_EVENTS.CommandChanged,
        expect.objectContaining({ id: COMMAND_ID, status: COMMAND_STATUS.Done, resolvedAt: RECEIVED_AT.toISOString() }),
      );
      expect(setTelemetryInterval.mock.invocationCallOrder[0]).toBeLessThan(emit.mock.invocationCallOrder[0] ?? 0);
    });

    it('marks the command as failed with the reason of the device and keeps the interval', async () => {
      await service.acknowledge(TOPIC, { ...DONE, status: 'failed', reason: 'intervalMs out of range' }, RECEIVED_AT);

      expect(resolvePending).toHaveBeenCalledWith(expect.anything(), {
        status: COMMAND_STATUS.Failed,
        reason: 'intervalMs out of range',
        resolvedAt: RECEIVED_AT,
      });
      expect(setTelemetryInterval).not.toHaveBeenCalled();
    });

    it('ignores a repeated or late answer', async () => {
      resolvePending.mockResolvedValue(null);

      await service.acknowledge(TOPIC, DONE, RECEIVED_AT);

      expect(setTelemetryInterval).not.toHaveBeenCalled();
      expect(emit).not.toHaveBeenCalled();
    });

    it.each([
      ['a payload that breaks the contract', TOPIC, { commandId: COMMAND_ID }],
      ['a command id that is not a uuid', TOPIC, { ...DONE, commandId: 'c-1' }],
      ['an unknown command', 'v1/demo/devices/cold-room-03/commands/self-destruct/ack', DONE],
      ['a topic that is not an ack', 'v1/demo/devices/cold-room-03/commands/set-interval', DONE],
    ])('drops %s', async (_label, topic, payload) => {
      await service.acknowledge(topic, payload, RECEIVED_AT);

      expect(resolvePending).not.toHaveBeenCalled();
      expect(emit).not.toHaveBeenCalled();
    });

    it('retries when the database is unavailable', async () => {
      vi.useFakeTimers();
      resolvePending.mockRejectedValueOnce(new Error('database unavailable'));

      const pending = service.acknowledge(TOPIC, DONE, RECEIVED_AT);
      await vi.runAllTimersAsync();
      await pending;

      expect(emit).toHaveBeenCalledTimes(1);
    });

    it('gives up after the last attempt without breaking the consumer', async () => {
      vi.useFakeTimers();
      resolvePending.mockRejectedValue(new Error('database unavailable'));

      const pending = service.acknowledge(TOPIC, DONE, RECEIVED_AT);
      await vi.runAllTimersAsync();
      await expect(pending).resolves.toBeUndefined();

      expect(resolvePending).toHaveBeenCalledTimes(COMMAND_ACK_RETRY.attempts);
      expect(emit).not.toHaveBeenCalled();
    });
  });

  describe('expireOverdue', () => {
    it('expires the commands older than the maximum age and announces each one', async () => {
      resolveOverdue.mockResolvedValue([
        { ...PENDING, status: COMMAND_STATUS.Expired, reason: COMMAND_FAILURE_REASONS.NoAnswer },
      ]);

      await service.expireOverdue(RECEIVED_AT);

      expect(resolveOverdue).toHaveBeenCalledWith(new Date(RECEIVED_AT.getTime() - COMMAND_MAX_AGE_MS), {
        status: COMMAND_STATUS.Expired,
        reason: COMMAND_FAILURE_REASONS.NoAnswer,
        resolvedAt: RECEIVED_AT,
      });
      expect(emit).toHaveBeenCalledWith(
        DOMAIN_EVENTS.CommandChanged,
        expect.objectContaining({ id: COMMAND_ID, status: COMMAND_STATUS.Expired }),
      );
    });
  });
});
