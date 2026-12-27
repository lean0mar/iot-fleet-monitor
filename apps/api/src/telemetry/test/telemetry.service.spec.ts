import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import { DEMO_TENANT } from '@fleet/contracts';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import { AppException } from '@api/common/exceptions/app.exception.js';
import { DevicesService } from '@api/devices/devices.service.js';
import { TelemetryRepository } from '../repository/telemetry.repository.js';
import { TelemetryService } from '../telemetry.service.js';
import type { ReadingJob, StoredReadingResult } from '../types/telemetry.types.js';

const TS = Date.parse('2026-12-15T10:00:00.000Z');

const JOB: ReadingJob = {
  tenant: DEMO_TENANT,
  deviceId: 'cold-room-01',
  metric: 'temperature',
  msgId: 'm-1',
  ts: TS,
  value: 4.2,
  unit: '°C',
};

const stored = (overrides: Partial<StoredReadingResult> = {}): StoredReadingResult => ({
  insertedCount: 1,
  latestAffectedRows: 1,
  latestRecordedAt: new Date(TS),
  ...overrides,
});

describe('TelemetryService', () => {
  let repository: Record<'storeReading' | 'findSeries' | 'findFleetSeries' | 'countSince', Mock>;
  let assertExists: Mock;
  let emitAsync: Mock;
  let service: TelemetryService;

  beforeEach(async () => {
    repository = {
      storeReading: vi.fn().mockResolvedValue(stored()),
      findSeries: vi.fn().mockResolvedValue([]),
      findFleetSeries: vi.fn().mockResolvedValue([]),
      countSince: vi.fn().mockResolvedValue(0),
    };
    assertExists = vi.fn().mockResolvedValue(undefined);
    emitAsync = vi.fn().mockResolvedValue([]);
    const moduleRef = await Test.createTestingModule({
      providers: [
        TelemetryService,
        { provide: TelemetryRepository, useValue: repository },
        { provide: DevicesService, useValue: { assertExists } },
        { provide: EventEmitter2, useValue: { emitAsync } },
      ],
    }).compile();
    service = moduleRef.get(TelemetryService);
  });

  describe('store', () => {
    it('stores a new reading and publishes it as the latest value', async () => {
      await expect(service.store(JOB)).resolves.toBe(true);

      expect(repository.storeReading).toHaveBeenCalledWith(
        expect.objectContaining({ deviceId: 'cold-room-01', msgId: 'm-1', recordedAt: new Date(TS) }),
      );
      expect(emitAsync).toHaveBeenCalledWith(DOMAIN_EVENTS.ReadingStored, {
        deviceId: 'cold-room-01',
        metric: 'temperature',
        value: 4.2,
        recordedAt: new Date(TS).toISOString(),
        isLatest: true,
      });
    });

    it('publishes a late reading as not the latest value', async () => {
      repository.storeReading.mockResolvedValue(stored({ latestAffectedRows: 0, latestRecordedAt: new Date(TS + 1) }));

      await expect(service.store(JOB)).resolves.toBe(true);

      expect(emitAsync).toHaveBeenCalledWith(DOMAIN_EVENTS.ReadingStored, expect.objectContaining({ isLatest: false }));
    });

    it('keeps a new reading with the same timestamp as the latest one out of the latest value', async () => {
      repository.storeReading.mockResolvedValue(stored({ latestAffectedRows: 0 }));

      await service.store(JOB);

      expect(emitAsync).toHaveBeenCalledWith(DOMAIN_EVENTS.ReadingStored, expect.objectContaining({ isLatest: false }));
    });

    it('skips a duplicate on the first attempt', async () => {
      repository.storeReading.mockResolvedValue(stored({ insertedCount: 0, latestAffectedRows: 0 }));

      await expect(service.store(JOB)).resolves.toBe(false);

      expect(emitAsync).not.toHaveBeenCalled();
    });

    it('finishes the pipeline on a retry and keeps the reading as latest when it still is', async () => {
      repository.storeReading.mockResolvedValue(stored({ insertedCount: 0, latestAffectedRows: 0 }));

      await expect(service.store(JOB, true)).resolves.toBe(true);

      expect(emitAsync).toHaveBeenCalledWith(DOMAIN_EVENTS.ReadingStored, expect.objectContaining({ isLatest: true }));
    });

    it('publishes a retried reading as not the latest once a newer one replaced it', async () => {
      repository.storeReading.mockResolvedValue(
        stored({ insertedCount: 0, latestAffectedRows: 0, latestRecordedAt: new Date(TS + 1_000) }),
      );

      await service.store(JOB, true);

      expect(emitAsync).toHaveBeenCalledWith(DOMAIN_EVENTS.ReadingStored, expect.objectContaining({ isLatest: false }));
    });
  });

  describe('countLastMinute', () => {
    it('counts the readings of the demo tenant in the last minute, bounded at now', async () => {
      repository.countSince.mockResolvedValue(42);

      await expect(service.countLastMinute(TS)).resolves.toBe(42);

      expect(repository.countSince).toHaveBeenCalledWith(DEMO_TENANT, new Date(TS - 60_000), new Date(TS));
    });
  });

  describe('findSeries', () => {
    it('checks the device and maps the buckets', async () => {
      repository.findSeries.mockResolvedValue([{ t: new Date(TS), avg: 4.5, min: 4.2, max: 4.8, count: 6 }]);

      const series = await service.findSeries('cold-room-01', 'temperature', '15m');

      expect(assertExists).toHaveBeenCalledWith('cold-room-01');
      expect(series).toEqual({
        deviceId: 'cold-room-01',
        metric: 'temperature',
        window: '15m',
        bucketSeconds: 10,
        points: [{ t: new Date(TS).toISOString(), avg: 4.5, min: 4.2, max: 4.8, count: 6 }],
      });
    });

    it('throws when the device does not exist', async () => {
      assertExists.mockRejectedValue(new AppException({ status: 404, code: 'DEVICE_NOT_FOUND', message: 'x' }));

      await expect(service.findSeries('nope', 'temperature', '15m')).rejects.toBeInstanceOf(AppException);
      expect(repository.findSeries).not.toHaveBeenCalled();
    });
  });

  describe('findFleetSeries', () => {
    it('groups the buckets by device and keeps idle devices with an empty series', async () => {
      repository.findFleetSeries.mockResolvedValue([
        { deviceId: 'cold-room-01', t: new Date(TS), avg: 4.5, min: 4.2, max: 4.8, count: 6 },
        { deviceId: 'cold-room-01', t: new Date(TS + 30_000), avg: 4.6, min: 4.6, max: 4.6, count: 1 },
        { deviceId: 'dock-01', t: null, avg: null, min: null, max: null, count: 0 },
      ]);

      const response = await service.findFleetSeries('temperature', '1h');

      expect(repository.findFleetSeries).toHaveBeenCalledWith(DEMO_TENANT, 'temperature', {
        windowSeconds: 3_600,
        bucketSeconds: 30,
      });
      expect(response.bucketSeconds).toBe(30);
      expect(response.series['cold-room-01']).toEqual([
        { t: new Date(TS).toISOString(), avg: 4.5, min: 4.2, max: 4.8, count: 6 },
        { t: new Date(TS + 30_000).toISOString(), avg: 4.6, min: 4.6, max: 4.6, count: 1 },
      ]);
      expect(response.series['dock-01']).toEqual([]);
    });
  });
});
