import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import type { IReadingStoredEvent } from '@api/common/interfaces/index.js';
import { DevicesListener } from '../listeners/devices.listener.js';
import { DevicePresenceService } from '../services/index.js';

const SEEN_AT = new Date('2026-12-15T10:00:00.000Z');

const READING: IReadingStoredEvent = {
  deviceId: 'cold-room-01',
  metric: 'temperature',
  value: 4.2,
  recordedAt: SEEN_AT.toISOString(),
  isLatest: false,
};

describe('DevicesListener', () => {
  let markSeen: Mock;
  let listener: DevicesListener;

  beforeEach(async () => {
    markSeen = vi.fn().mockResolvedValue(undefined);
    const moduleRef = await Test.createTestingModule({
      providers: [DevicesListener, { provide: DevicePresenceService, useValue: { markSeen } }],
    }).compile();
    listener = moduleRef.get(DevicesListener);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('marks the device as seen at the time the reading was taken, latest or not', async () => {
    await listener.onReadingStored(READING);

    expect(markSeen).toHaveBeenCalledWith('cold-room-01', SEEN_AT);
  });

  it('logs a failed update instead of failing the telemetry job', async () => {
    markSeen.mockRejectedValue(new Error('connection lost'));
    const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    await expect(listener.onReadingStored(READING)).resolves.toBeUndefined();

    expect(logError).toHaveBeenCalledWith(expect.stringContaining('cold-room-01'), expect.any(Error));
  });
});
