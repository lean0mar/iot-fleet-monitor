import { Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import { LAST_SEEN_THROTTLE_MS, PRESENCE_UPDATE_RETRY } from '../constants/devices.constants.js';
import { DevicesRepository } from '../repository/devices.repository.js';
import { DeviceIdentityService, DevicePresenceService } from '../services/index.js';
import type { PresenceData } from '../types/devices.types.js';

const STATUS_TOPIC = 'v1/demo/devices/freezer-01/status';
const RECEIVED_AT = new Date('2026-12-15T10:00:00.000Z');

describe('DevicePresenceService', () => {
  let setPresence: Mock;
  let touchLastSeen: Mock;
  let isProvisioned: Mock;
  let emit: Mock;
  let service: DevicePresenceService;

  beforeEach(async () => {
    setPresence = vi.fn().mockResolvedValue(true);
    touchLastSeen = vi.fn().mockResolvedValue(undefined);
    isProvisioned = vi.fn().mockResolvedValue(true);
    emit = vi.fn();
    const moduleRef = await Test.createTestingModule({
      providers: [
        DevicePresenceService,
        { provide: DevicesRepository, useValue: { setPresence, touchLastSeen } },
        { provide: DeviceIdentityService, useValue: { isProvisioned } },
        { provide: EventEmitter2, useValue: { emit } },
      ],
    }).compile();
    service = moduleRef.get(DevicePresenceService);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('update', () => {
    it('stores the new presence and publishes the change', async () => {
      await service.update(STATUS_TOPIC, 'offline', RECEIVED_AT);

      expect(setPresence).toHaveBeenCalledWith('freezer-01', { online: false, statusChangedAt: RECEIVED_AT });
      expect(emit).toHaveBeenCalledWith(DOMAIN_EVENTS.PresenceChanged, {
        deviceId: 'freezer-01',
        online: false,
        changedAt: RECEIVED_AT.toISOString(),
      });
    });

    it('does not publish when the row already had that presence', async () => {
      setPresence.mockResolvedValue(false);

      await service.update(STATUS_TOPIC, 'online', RECEIVED_AT);

      expect(emit).not.toHaveBeenCalled();
    });

    it('retries a failed write and publishes once it is stored', async () => {
      vi.useFakeTimers();
      setPresence.mockRejectedValueOnce(new Error('database unavailable')).mockResolvedValueOnce(true);

      const pending = service.update(STATUS_TOPIC, 'offline', RECEIVED_AT);
      await vi.runAllTimersAsync();
      await pending;

      expect(setPresence).toHaveBeenCalledTimes(2);
      expect(emit).toHaveBeenCalledTimes(1);
    });

    it('logs and gives up after the last attempt without publishing', async () => {
      vi.useFakeTimers();
      const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      setPresence.mockRejectedValue(new Error('database unavailable'));

      const pending = service.update(STATUS_TOPIC, 'offline', RECEIVED_AT);
      await vi.runAllTimersAsync();
      await expect(pending).resolves.toBeUndefined();

      expect(setPresence).toHaveBeenCalledTimes(PRESENCE_UPDATE_RETRY.attempts);
      expect(emit).not.toHaveBeenCalled();
      expect(logError).toHaveBeenCalledTimes(1);
    });

    it('stores the statuses of one device in the order they arrived while retrying', async () => {
      vi.useFakeTimers();
      const stored: boolean[] = [];
      setPresence
        .mockRejectedValueOnce(new Error('database unavailable'))
        .mockImplementation(async (_id: string, data: PresenceData) => {
          stored.push(data.online);
          return true;
        });

      const first = service.update(STATUS_TOPIC, 'offline', RECEIVED_AT);
      const second = service.update(STATUS_TOPIC, 'online', new Date(RECEIVED_AT.getTime() + 1_000));
      await vi.runAllTimersAsync();
      await Promise.all([first, second]);

      expect(stored).toEqual([false, true]);
    });

    it.each([
      ['a telemetry topic', 'v1/demo/devices/freezer-01/telemetry/temperature', 'online'],
      ['an invalid status', STATUS_TOPIC, 'rebooting'],
    ])('drops %s', async (_label, topic, payload) => {
      await service.update(topic, payload, RECEIVED_AT);

      expect(setPresence).not.toHaveBeenCalled();
    });

    it('drops the status of a device that was never provisioned', async () => {
      isProvisioned.mockResolvedValue(false);

      await service.update(STATUS_TOPIC, 'online', RECEIVED_AT);

      expect(setPresence).not.toHaveBeenCalled();
    });
  });

  describe('markSeen', () => {
    it('writes lastSeenAt at most once per throttle window', async () => {
      await service.markSeen('freezer-01', RECEIVED_AT);
      await service.markSeen('freezer-01', new Date(RECEIVED_AT.getTime() + 1_000));
      await service.markSeen('freezer-01', new Date(RECEIVED_AT.getTime() + LAST_SEEN_THROTTLE_MS + 1));

      expect(touchLastSeen).toHaveBeenCalledTimes(2);
    });

    it('retries the write on the next reading when touchLastSeen fails', async () => {
      touchLastSeen.mockRejectedValueOnce(new Error('database unavailable'));

      await expect(service.markSeen('freezer-01', RECEIVED_AT)).rejects.toThrow('database unavailable');
      await service.markSeen('freezer-01', new Date(RECEIVED_AT.getTime() + 1_000));

      expect(touchLastSeen).toHaveBeenCalledTimes(2);
      expect(touchLastSeen).toHaveBeenLastCalledWith('freezer-01', new Date(RECEIVED_AT.getTime() + 1_000));
    });
  });
});
