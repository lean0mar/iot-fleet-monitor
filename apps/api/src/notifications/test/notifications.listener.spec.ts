import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import { NotificationsListener } from '../listeners/notifications.listener.js';
import { NotificationsService } from '../notifications.service.js';
import { CLOSED_ALERT, OPEN_ALERT } from './alert.fixture.js';

describe('NotificationsListener', () => {
  let enqueue: Mock;
  let listener: NotificationsListener;

  beforeEach(async () => {
    enqueue = vi.fn().mockResolvedValue(undefined);
    const moduleRef = await Test.createTestingModule({
      providers: [NotificationsListener, { provide: NotificationsService, useValue: { enqueue } }],
    }).compile();
    listener = moduleRef.get(NotificationsListener);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('queues one notification when an alert opens and another when it closes', () => {
    listener.onAlertOpened(OPEN_ALERT);
    listener.onAlertClosed(CLOSED_ALERT);

    expect(enqueue.mock.calls).toEqual([
      [{ event: 'alert-opened', alert: OPEN_ALERT }],
      [{ event: 'alert-closed', alert: CLOSED_ALERT }],
    ]);
  });

  it('does not wait for the queue, and logs it when it fails', async () => {
    const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    enqueue.mockRejectedValue(new Error('queue unavailable'));

    expect(listener.onAlertOpened(OPEN_ALERT)).toBeUndefined();
    await vi.waitFor(() => expect(logError).toHaveBeenCalledTimes(1));
  });
});
