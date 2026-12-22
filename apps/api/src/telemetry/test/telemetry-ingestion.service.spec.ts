import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import { DeviceIdentityService } from '@api/devices/services/index.js';
import {
  MAX_FUTURE_SKEW_MS,
  MAX_READING_AGE_MS,
  STORE_READING_JOB,
  TELEMETRY_MESSAGES,
  TELEMETRY_PRODUCER_QUEUE,
} from '../constants/telemetry.constants.js';
import { TelemetryIngestionService } from '../services/telemetry-ingestion.service.js';

const NOW = 1_765_800_000_000;
const TOPIC = 'v1/demo/devices/cold-room-01/telemetry/temperature';
const valid = { msgId: 'm-1', ts: NOW - 1_000, value: 4.2, unit: '°C' };

const buildService = async (add: Mock, isProvisioned: Mock): Promise<TelemetryIngestionService> => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      TelemetryIngestionService,
      { provide: TELEMETRY_PRODUCER_QUEUE, useValue: { add } },
      { provide: DeviceIdentityService, useValue: { isProvisioned } },
    ],
  }).compile();
  return moduleRef.get(TelemetryIngestionService);
};

describe('TelemetryIngestionService', () => {
  let add: Mock;
  let isProvisioned: Mock;
  let service: TelemetryIngestionService;

  beforeEach(async () => {
    add = vi.fn().mockResolvedValue(undefined);
    isProvisioned = vi.fn().mockResolvedValue(true);
    service = await buildService(add, isProvisioned);
  });

  it('enqueues a valid reading with the device and msgId as job id', async () => {
    await expect(service.ingest(TOPIC, valid, NOW)).resolves.toBe(true);
    expect(add).toHaveBeenCalledWith(
      STORE_READING_JOB,
      {
        tenant: 'demo',
        deviceId: 'cold-room-01',
        metric: 'temperature',
        msgId: 'm-1',
        ts: valid.ts,
        value: 4.2,
        unit: '°C',
      },
      expect.objectContaining({ jobId: 'cold-room-01.m-1', attempts: 5 }),
    );
  });

  it.each([
    ['a payload without msgId', TOPIC, { ts: valid.ts, value: 4.2 }],
    ['a raw string payload', TOPIC, 'online'],
  ])('drops %s without throwing', async (_label, topic, payload) => {
    await expect(service.ingest(topic, payload, NOW)).resolves.toBe(false);
    expect(add).not.toHaveBeenCalled();
  });

  it('drops a message on a topic that is not telemetry with a warning', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const topic = 'v1/demo/devices/cold-room-01/status';

    await expect(service.ingest(topic, valid, NOW)).resolves.toBe(false);

    expect(warn).toHaveBeenCalledWith(TELEMETRY_MESSAGES.UNKNOWN_TOPIC(topic));
    expect(add).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('drops a reading for an unknown metric with a warning', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const topic = 'v1/demo/devices/cold-room-01/telemetry/pressure';

    await expect(service.ingest(topic, valid, NOW)).resolves.toBe(false);

    expect(warn).toHaveBeenCalledWith(TELEMETRY_MESSAGES.UNKNOWN_METRIC(topic));
    expect(add).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it.each([
    ['too far in the future', NOW + MAX_FUTURE_SKEW_MS + 1],
    ['older than the accepted age', NOW - MAX_READING_AGE_MS - 1],
  ])('drops a reading stamped %s with a warning', async (_label, ts) => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

    await expect(service.ingest(TOPIC, { ...valid, ts }, NOW)).resolves.toBe(false);

    expect(warn).toHaveBeenCalledWith(TELEMETRY_MESSAGES.OUT_OF_WINDOW(TOPIC, ts));
    expect(add).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('drops a reading whose msgId breaks the contract with a warning', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

    await expect(service.ingest(TOPIC, { ...valid, msgId: 'm:1' }, NOW)).resolves.toBe(false);

    expect(warn).toHaveBeenCalledWith(TELEMETRY_MESSAGES.INVALID_PAYLOAD(TOPIC, 'msgId'));
    expect(add).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('drops the reading with a warning when the queue rejects because Redis is down', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const cause = new Error('Redis is unreachable');
    add.mockRejectedValue(cause);

    await expect(service.ingest(TOPIC, valid, NOW)).resolves.toBe(false);

    expect(add).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(TELEMETRY_MESSAGES.QUEUE_UNAVAILABLE, cause);
    warn.mockRestore();
  });

  it('drops readings from devices that were never provisioned', async () => {
    isProvisioned.mockResolvedValue(false);
    await expect(service.ingest(TOPIC, valid, NOW)).resolves.toBe(false);
    expect(add).not.toHaveBeenCalled();
  });
});

describe('TelemetryIngestionService ordering', () => {
  it('enqueues the readings of one device in the order they arrived, even when a lookup is slow', async () => {
    const added: number[] = [];
    const add = vi.fn(async (_name: string, job: { value: number }) => {
      added.push(job.value);
    });
    let firstLookup = true;
    const isProvisioned = vi.fn(async () => {
      if (firstLookup) {
        firstLookup = false;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      return true;
    });
    const service = await buildService(add, isProvisioned);

    await Promise.all(
      [5, 9.4, 7.8].map((value, index) =>
        service.ingest(TOPIC, { msgId: `m-${index}`, ts: NOW - 1_000 + index, value }, NOW),
      ),
    );
    expect(added).toEqual([5, 9.4, 7.8]);
  });
});
