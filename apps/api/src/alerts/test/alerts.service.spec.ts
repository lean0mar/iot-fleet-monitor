import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import { ALERT_KINDS, ALERT_STATUS, DEMO_TENANT } from '@fleet/contracts';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import type { IReadingStoredEvent } from '@api/common/interfaces/index.js';
import { AlertsService } from '../alerts.service.js';
import { AlertsRepository } from '../repository/alerts.repository.js';
import type { AlertRecord } from '../types/alerts.types.js';

const RULE = { min: 2, max: 8, hysteresis: 0.5 };
const RECORDED_AT = '2026-12-15T10:00:00.000Z';

const reading = (value: number, isLatest = true): IReadingStoredEvent => ({
  deviceId: 'cold-room-01',
  metric: 'temperature',
  value,
  recordedAt: RECORDED_AT,
  isLatest,
});

const record = (overrides: Partial<AlertRecord> = {}): AlertRecord => ({
  id: 'alert-1',
  deviceId: 'cold-room-01',
  deviceName: 'Cold room 1',
  metric: 'temperature',
  kind: ALERT_KINDS.High,
  threshold: 8,
  peakValue: 9.4,
  lastValue: 9.4,
  openedAt: new Date(RECORDED_AT),
  closedAt: null,
  ...overrides,
});

const openState = { id: 'alert-1', kind: ALERT_KINDS.High, threshold: 8, peakValue: 9.4 };

describe('AlertsService', () => {
  let repository: Record<keyof AlertsRepository, Mock>;
  let emit: Mock;
  let service: AlertsService;

  beforeEach(async () => {
    repository = {
      findRule: vi.fn().mockResolvedValue(RULE),
      findOpen: vi.fn().mockResolvedValue(null),
      createOpen: vi.fn().mockResolvedValue(record()),
      updateValues: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(record({ closedAt: new Date(RECORDED_AT), lastValue: 7.4 })),
      findMany: vi.fn(),
      countOpen: vi.fn().mockResolvedValue(1),
      countResolved: vi.fn().mockResolvedValue(4),
    };
    emit = vi.fn();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AlertsService,
        { provide: AlertsRepository, useValue: repository },
        { provide: EventEmitter2, useValue: { emit } },
      ],
    }).compile();
    service = moduleRef.get(AlertsService);
  });

  describe('evaluate', () => {
    it('opens an alert above the max and publishes it', async () => {
      await service.evaluate(reading(9.4));

      expect(repository.createOpen).toHaveBeenCalledWith({
        deviceId: 'cold-room-01',
        metric: 'temperature',
        kind: ALERT_KINDS.High,
        threshold: 8,
        value: 9.4,
        openedAt: new Date(RECORDED_AT),
      });
      expect(emit).toHaveBeenCalledWith(
        DOMAIN_EVENTS.AlertOpened,
        expect.objectContaining({ id: 'alert-1', status: ALERT_STATUS.Open }),
      );
    });

    it('updates the peak while the value stays outside the band', async () => {
      repository.findOpen.mockResolvedValue(openState);

      await service.evaluate(reading(10.1));

      expect(repository.updateValues).toHaveBeenCalledWith('alert-1', 10.1, 10.1);
      expect(repository.createOpen).not.toHaveBeenCalled();
      expect(emit).not.toHaveBeenCalled();
    });

    it('closes the alert once the value is back past the hysteresis', async () => {
      repository.findOpen.mockResolvedValue(openState);

      await service.evaluate(reading(7.4));

      expect(repository.close).toHaveBeenCalledWith('alert-1', 7.4, new Date(RECORDED_AT));
      expect(emit).toHaveBeenCalledWith(
        DOMAIN_EVENTS.AlertClosed,
        expect.objectContaining({ id: 'alert-1', status: ALERT_STATUS.Closed }),
      );
    });

    it('skips a late reading that is not the latest value', async () => {
      await service.evaluate(reading(20, false));

      expect(repository.findRule).not.toHaveBeenCalled();
      expect(repository.createOpen).not.toHaveBeenCalled();
    });

    it('updates the alert another worker opened when the insert hits the unique index', async () => {
      repository.createOpen.mockResolvedValue(null);
      repository.findOpen.mockResolvedValueOnce(null).mockResolvedValueOnce({ ...openState, peakValue: 9 });

      await service.evaluate(reading(9.4));

      expect(repository.updateValues).toHaveBeenCalledWith('alert-1', 9.4, 9.4);
      expect(emit).not.toHaveBeenCalled();
    });

    it('does nothing for a metric without a rule', async () => {
      repository.findRule.mockResolvedValue(null);

      await service.evaluate(reading(50));

      expect(repository.findOpen).not.toHaveBeenCalled();
    });

    it('caches the rule of a device and metric between readings', async () => {
      const now = Date.now();
      await service.evaluate(reading(5), now);
      await service.evaluate(reading(5), now + 1_000);

      expect(repository.findRule).toHaveBeenCalledTimes(1);
    });
  });

  describe('findMany', () => {
    it('returns the paginated shape with the total pages', async () => {
      repository.findMany.mockResolvedValue({ items: [record()], total: 41 });

      const page = await service.findMany({ status: ALERT_STATUS.Open }, { page: 2, limit: 20 });

      expect(repository.findMany).toHaveBeenCalledWith(
        DEMO_TENANT,
        { status: ALERT_STATUS.Open },
        { page: 2, limit: 20 },
      );
      expect(page).toMatchObject({ total: 41, page: 2, limit: 20, totalPages: 3 });
      expect(page.items[0]).toMatchObject({ id: 'alert-1', deviceName: 'Cold room 1', closedAt: null });
    });
  });

  describe('counters', () => {
    it('counts open and resolved alerts of the demo tenant only', async () => {
      await expect(service.countOpen()).resolves.toBe(1);
      await expect(service.countResolved()).resolves.toBe(4);

      expect(repository.countOpen).toHaveBeenCalledWith(DEMO_TENANT);
      expect(repository.countResolved).toHaveBeenCalledWith(DEMO_TENANT);
    });
  });
});
