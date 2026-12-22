import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { DEMO_TENANT } from '@fleet/contracts';
import { vi, type Mock } from 'vitest';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import { DevicesService } from '@api/devices/devices.service.js';
import { TelemetryProcessor } from '../processors/telemetry.processor.js';
import { TelemetryRepository } from '../repository/telemetry.repository.js';
import { TelemetryService } from '../telemetry.service.js';
import type { ReadingJob } from '../types/telemetry.types.js';

const TS = Date.parse('2026-12-15T10:00:00.000Z');

const READING: ReadingJob = {
  tenant: DEMO_TENANT,
  deviceId: 'cold-room-01',
  metric: 'temperature',
  msgId: 'm-1',
  ts: TS,
  value: 4.2,
  unit: '°C',
};

describe('TelemetryProcessor', () => {
  let storeReading: Mock;
  let emitAsync: Mock;
  let processor: TelemetryProcessor;

  beforeEach(async () => {
    storeReading = vi
      .fn()
      .mockResolvedValue({ insertedCount: 0, latestAffectedRows: 0, latestRecordedAt: new Date(TS) });
    emitAsync = vi.fn().mockResolvedValue([]);
    const moduleRef = await Test.createTestingModule({
      providers: [
        TelemetryProcessor,
        TelemetryService,
        { provide: TelemetryRepository, useValue: { storeReading } },
        { provide: DevicesService, useValue: {} },
        { provide: EventEmitter2, useValue: { emitAsync } },
      ],
    }).compile();
    processor = moduleRef.get(TelemetryProcessor);
  });

  it('skips a reading already stored on the first attempt', async () => {
    const job = { data: READING, attemptsStarted: 1, attemptsMade: 0 };

    await expect(processor.process(job)).resolves.toBe(false);

    expect(emitAsync).not.toHaveBeenCalled();
  });

  it('runs the side effects of a stalled job whose reading was already stored', async () => {
    const job = { data: READING, attemptsStarted: 2, attemptsMade: 0 };

    await expect(processor.process(job)).resolves.toBe(true);

    expect(storeReading).toHaveBeenCalledWith(expect.objectContaining({ deviceId: 'cold-room-01', msgId: 'm-1' }));
    expect(emitAsync).toHaveBeenCalledWith(
      DOMAIN_EVENTS.ReadingStored,
      expect.objectContaining({ deviceId: 'cold-room-01', isLatest: true }),
    );
  });

  it('runs the side effects of a job retried after a failure', async () => {
    const job = { data: READING, attemptsStarted: 2, attemptsMade: 1 };

    await expect(processor.process(job)).resolves.toBe(true);

    expect(emitAsync).toHaveBeenCalledWith(DOMAIN_EVENTS.ReadingStored, expect.any(Object));
  });
});
