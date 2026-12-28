import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  ALERT_KINDS,
  ALERT_STATUS,
  COMMAND_NAMES,
  COMMAND_STATUS,
  type IAlertResponse,
  type ICommandResponse,
  LIVE_EVENTS,
} from '@fleet/contracts';
import { vi, type Mock } from 'vitest';
import { LiveListener } from '../listeners/live.listener.js';
import { LiveBusService } from '../services/live-bus.service.js';

const RECORDED_AT = '2026-12-15T10:00:00.000Z';

const ALERT: IAlertResponse = {
  id: 'alert-1',
  deviceId: 'cold-room-01',
  deviceName: 'Cold room 1',
  metric: 'temperature',
  kind: ALERT_KINDS.High,
  status: ALERT_STATUS.Open,
  threshold: 8,
  peakValue: 9.4,
  lastValue: 9.4,
  openedAt: RECORDED_AT,
  closedAt: null,
};

const COMMAND: ICommandResponse = {
  id: 'command-1',
  deviceId: 'cold-room-01',
  name: COMMAND_NAMES.Reboot,
  intervalMs: null,
  status: COMMAND_STATUS.Pending,
  reason: null,
  sentBy: 'demo',
  issuedAt: RECORDED_AT,
  resolvedAt: null,
};

const flush = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

describe('LiveListener', () => {
  let publish: Mock;
  let listener: LiveListener;

  beforeEach(async () => {
    publish = vi.fn().mockResolvedValue(undefined);
    const moduleRef = await Test.createTestingModule({
      providers: [LiveListener, { provide: LiveBusService, useValue: { publish } }],
    }).compile();
    listener = moduleRef.get(LiveListener);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('publishes the latest reading without the isLatest flag', () => {
    listener.onReading({
      deviceId: 'cold-room-01',
      metric: 'temperature',
      value: 4.2,
      recordedAt: RECORDED_AT,
      isLatest: true,
    });

    expect(publish).toHaveBeenCalledWith({
      type: LIVE_EVENTS.Reading,
      data: { deviceId: 'cold-room-01', metric: 'temperature', value: 4.2, recordedAt: RECORDED_AT },
    });
  });

  it('skips a late reading that is not the latest value', () => {
    listener.onReading({
      deviceId: 'cold-room-01',
      metric: 'temperature',
      value: 4.2,
      recordedAt: RECORDED_AT,
      isLatest: false,
    });

    expect(publish).not.toHaveBeenCalled();
  });

  it('publishes presence, alert and command changes with their live event type', () => {
    const presence = { deviceId: 'freezer-01', online: true, changedAt: RECORDED_AT };

    listener.onPresence(presence);
    listener.onAlertOpened(ALERT);
    listener.onAlertClosed({ ...ALERT, status: ALERT_STATUS.Closed, closedAt: RECORDED_AT });
    listener.onCommandChanged(COMMAND);

    expect(publish.mock.calls.map(([event]) => event.type)).toEqual([
      LIVE_EVENTS.Presence,
      LIVE_EVENTS.AlertOpened,
      LIVE_EVENTS.AlertClosed,
      LIVE_EVENTS.CommandChanged,
    ]);
  });

  it('returns before Redis answers and logs a failed publish instead of throwing', async () => {
    publish.mockRejectedValue(new Error('connection lost'));
    const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    expect(listener.onPresence({ deviceId: 'freezer-01', online: false, changedAt: RECORDED_AT })).toBeUndefined();
    await flush();

    expect(logError).toHaveBeenCalledWith(expect.stringContaining(LIVE_EVENTS.Presence), expect.any(Error));
  });
});
