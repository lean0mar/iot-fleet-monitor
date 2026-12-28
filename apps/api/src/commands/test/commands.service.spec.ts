import { Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import { COMMAND_NAMES, COMMAND_STATUS } from '@fleet/contracts';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import { AppException } from '@api/common/exceptions/app.exception.js';
import { DEVICES_ERRORS } from '@api/devices/constants/devices.constants.js';
import { DevicesService } from '@api/devices/devices.service.js';
import { MqttPublisherService } from '@api/mqtt/services/mqtt-publisher.service.js';
import { CommandsService } from '../commands.service.js';
import {
  COMMAND_FAILURE_REASONS,
  COMMAND_PUBLISH_TIMEOUT_MS,
  COMMANDS_ERRORS,
  RECENT_COMMANDS_LIMIT,
} from '../constants/commands.constants.js';
import { CommandsRepository } from '../repository/commands.repository.js';
import type { CommandAddress, CommandCreateData, CommandResolution } from '../types/commands.types.js';

const DEVICE_ID = 'cold-room-03';
const COMMAND_ID = '0193c000-0000-7000-8000-000000000001';
const ISSUED_AT = new Date('2026-12-28T10:00:00.000Z');

describe('CommandsService', () => {
  let findOne: Mock;
  let create: Mock;
  let resolvePending: Mock;
  let publish: Mock;
  let assertExists: Mock;
  let findRecent: Mock;
  let emit: Mock;
  let service: CommandsService;

  beforeEach(async () => {
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    findOne = vi.fn().mockResolvedValue({ id: DEVICE_ID, tenant: 'demo', online: true });
    create = vi.fn(async (data: CommandCreateData) => ({
      ...data,
      id: COMMAND_ID,
      status: COMMAND_STATUS.Pending,
      reason: null,
      resolvedAt: null,
    }));
    resolvePending = vi.fn(async (command: CommandAddress, resolution: CommandResolution) => ({
      ...command,
      ...resolution,
      intervalMs: null,
      sentBy: 'demo',
      issuedAt: ISSUED_AT,
    }));
    publish = vi.fn().mockResolvedValue(undefined);
    assertExists = vi.fn().mockResolvedValue(undefined);
    findRecent = vi.fn().mockResolvedValue([]);
    emit = vi.fn();
    const moduleRef = await Test.createTestingModule({
      providers: [
        CommandsService,
        { provide: CommandsRepository, useValue: { create, resolvePending, findRecent } },
        { provide: DevicesService, useValue: { findOne, assertExists } },
        { provide: MqttPublisherService, useValue: { publish } },
        { provide: EventEmitter2, useValue: { emit } },
      ],
    }).compile();
    service = moduleRef.get(CommandsService);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('stores the command and sends it to the device, pending until it answers', async () => {
    const response = await service.send(
      DEVICE_ID,
      { name: COMMAND_NAMES.SetInterval, intervalMs: 5_000 },
      'demo',
      ISSUED_AT,
    );

    expect(publish).toHaveBeenCalledWith(
      'v1/demo/devices/cold-room-03/commands/set-interval',
      { commandId: COMMAND_ID, issuedAt: ISSUED_AT.getTime(), params: { intervalMs: 5_000 } },
      30,
    );
    expect(response).toEqual({
      id: COMMAND_ID,
      deviceId: DEVICE_ID,
      name: COMMAND_NAMES.SetInterval,
      intervalMs: 5_000,
      status: COMMAND_STATUS.Pending,
      reason: null,
      sentBy: 'demo',
      issuedAt: ISSUED_AT.toISOString(),
      resolvedAt: null,
    });
    expect(emit).toHaveBeenCalledWith(DOMAIN_EVENTS.CommandChanged, response);
  });

  it('stores the command before sending it, so an answer always finds it', async () => {
    await service.send(DEVICE_ID, { name: COMMAND_NAMES.Reboot }, 'demo', ISSUED_AT);

    expect(create.mock.invocationCallOrder[0]).toBeLessThan(publish.mock.invocationCallOrder[0] ?? 0);
  });

  it('ignores an interval that does not belong to the command', async () => {
    await service.send(DEVICE_ID, { name: COMMAND_NAMES.Reboot, intervalMs: 5_000 }, 'demo', ISSUED_AT);

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ intervalMs: null }));
    expect(publish).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ params: {} }), 30);
  });

  it('rejects a command to an offline device without storing or sending it', async () => {
    findOne.mockResolvedValue({ id: DEVICE_ID, tenant: 'demo', online: false });

    await expect(service.send(DEVICE_ID, { name: COMMAND_NAMES.Reboot }, 'demo')).rejects.toMatchObject({
      code: COMMANDS_ERRORS.DEVICE_OFFLINE.code,
    });
    expect(create).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });

  it('rejects a command to a device that does not exist', async () => {
    findOne.mockRejectedValue(new AppException(DEVICES_ERRORS.NOT_FOUND));

    await expect(service.send('nope', { name: COMMAND_NAMES.Reboot }, 'demo')).rejects.toMatchObject({
      code: DEVICES_ERRORS.NOT_FOUND.code,
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('marks the command as failed when the broker is unreachable', async () => {
    publish.mockRejectedValue(new Error('connection lost'));

    await expect(service.send(DEVICE_ID, { name: COMMAND_NAMES.Reboot }, 'demo')).rejects.toMatchObject({
      code: COMMANDS_ERRORS.NOT_SENT.code,
    });
    expect(resolvePending).toHaveBeenCalledWith(
      { id: COMMAND_ID, tenant: 'demo', deviceId: DEVICE_ID, name: COMMAND_NAMES.Reboot },
      { status: COMMAND_STATUS.Failed, reason: COMMAND_FAILURE_REASONS.NotSent, resolvedAt: expect.any(Date) },
    );
    expect(emit).toHaveBeenLastCalledWith(
      DOMAIN_EVENTS.CommandChanged,
      expect.objectContaining({ id: COMMAND_ID, status: COMMAND_STATUS.Failed }),
    );
  });

  it('leaves the command pending when the broker takes too long, because it may still arrive', async () => {
    vi.useFakeTimers();
    publish.mockReturnValue(new Promise(() => undefined));

    const pending = service.send(DEVICE_ID, { name: COMMAND_NAMES.Reboot }, 'demo');
    await vi.advanceTimersByTimeAsync(COMMAND_PUBLISH_TIMEOUT_MS);

    await expect(pending).resolves.toMatchObject({ status: COMMAND_STATUS.Pending });
    expect(resolvePending).not.toHaveBeenCalled();
  });

  it('lists the last commands of a device', async () => {
    findRecent.mockResolvedValue([
      {
        id: COMMAND_ID,
        deviceId: DEVICE_ID,
        name: COMMAND_NAMES.Reboot,
        intervalMs: null,
        status: COMMAND_STATUS.Done,
        reason: null,
        issuedAt: ISSUED_AT,
        resolvedAt: ISSUED_AT,
      },
    ]);

    await expect(service.findRecent(DEVICE_ID)).resolves.toMatchObject([
      { id: COMMAND_ID, status: COMMAND_STATUS.Done, resolvedAt: ISSUED_AT.toISOString() },
    ]);
    expect(findRecent).toHaveBeenCalledWith(DEVICE_ID, RECENT_COMMANDS_LIMIT);
  });

  it('does not list the commands of a device that does not exist', async () => {
    assertExists.mockRejectedValue(new AppException(DEVICES_ERRORS.NOT_FOUND));

    await expect(service.findRecent('nope')).rejects.toMatchObject({ code: DEVICES_ERRORS.NOT_FOUND.code });
    expect(findRecent).not.toHaveBeenCalled();
  });
});
