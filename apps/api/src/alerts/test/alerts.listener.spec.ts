import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import type { IReadingStoredEvent } from '@api/common/interfaces/index.js';
import { AlertsService } from '../alerts.service.js';
import { AlertsListener } from '../listeners/alerts.listener.js';

const READING: IReadingStoredEvent = {
  deviceId: 'cold-room-01',
  metric: 'temperature',
  value: 9.4,
  recordedAt: '2026-12-15T10:00:00.000Z',
  isLatest: true,
};

describe('AlertsListener', () => {
  let evaluate: Mock;
  let logError: Mock;
  let listener: AlertsListener;

  beforeEach(async () => {
    evaluate = vi.fn().mockResolvedValue(undefined);
    logError = vi.fn();
    vi.spyOn(Logger.prototype, 'error').mockImplementation(logError);
    const moduleRef = await Test.createTestingModule({
      providers: [AlertsListener, { provide: AlertsService, useValue: { evaluate } }],
    }).compile();
    listener = moduleRef.get(AlertsListener);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('evaluates every stored reading', async () => {
    await listener.onReadingStored(READING);

    expect(evaluate).toHaveBeenCalledWith(READING);
    expect(logError).not.toHaveBeenCalled();
  });

  it('logs a failed evaluation and rethrows it so the telemetry job retries', async () => {
    const failure = new Error('database unavailable');
    evaluate.mockRejectedValue(failure);

    await expect(listener.onReadingStored(READING)).rejects.toBe(failure);

    expect(logError).toHaveBeenCalledWith(expect.stringContaining('cold-room-01 temperature'), failure);
  });
});
