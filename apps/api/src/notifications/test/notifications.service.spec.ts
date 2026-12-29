import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import {
  NOTIFICATION_JOB_OPTIONS,
  NOTIFICATIONS_QUEUE,
  SEND_NOTIFICATION_JOB,
} from '../constants/notifications.constants.js';
import { NotificationsService } from '../notifications.service.js';
import { WebhookService } from '../services/index.js';
import { OPEN_ALERT } from './alert.fixture.js';

const NOTIFICATION = { event: 'alert-opened', alert: OPEN_ALERT } as const;
const NOTIFICATION_ID = `${OPEN_ALERT.id}-alert-opened`;

describe('NotificationsService', () => {
  let queue: Record<'add' | 'getFailed', Mock>;
  let webhook: { isEnabled: boolean; send: Mock };
  let service: NotificationsService;

  beforeEach(async () => {
    queue = { add: vi.fn().mockResolvedValue(undefined), getFailed: vi.fn().mockResolvedValue([]) };
    webhook = { isEnabled: true, send: vi.fn().mockResolvedValue(undefined) };
    const moduleRef = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: getQueueToken(NOTIFICATIONS_QUEUE), useValue: queue },
        { provide: WebhookService, useValue: webhook },
      ],
    }).compile();
    service = moduleRef.get(NotificationsService);
  });

  it('queues a notification under an id that stays the same', async () => {
    await service.enqueue(NOTIFICATION);

    expect(queue.add).toHaveBeenCalledWith(SEND_NOTIFICATION_JOB, NOTIFICATION, {
      ...NOTIFICATION_JOB_OPTIONS,
      jobId: NOTIFICATION_ID,
    });
  });

  it('queues nothing while the webhook is off', async () => {
    webhook.isEnabled = false;

    await service.enqueue(NOTIFICATION);

    expect(queue.add).not.toHaveBeenCalled();
  });

  it('delivers the message with the id of its notification', async () => {
    await service.deliver(NOTIFICATION);

    expect(webhook.send).toHaveBeenCalledWith(expect.objectContaining({ id: NOTIFICATION_ID, event: 'alert-opened' }));
  });

  it('lists the failed notifications with their reason', async () => {
    queue.getFailed.mockResolvedValue([
      {
        data: NOTIFICATION,
        attemptsMade: 10,
        failedReason: 'the webhook answered 503',
        finishedOn: Date.parse('2026-12-28T11:00:00.000Z'),
      },
    ]);

    await expect(service.findFailed()).resolves.toEqual([
      {
        id: NOTIFICATION_ID,
        event: 'alert-opened',
        deviceId: 'cold-room-03',
        deviceName: 'Cold room 3',
        attempts: 10,
        reason: 'the webhook answered 503',
        failedAt: '2026-12-28T11:00:00.000Z',
      },
    ]);
  });

  it('sends the failed ones again from the first attempt, counting only those that could be queued', async () => {
    const queued = { retry: vi.fn().mockResolvedValue(undefined) };
    const alreadyRetried = { retry: vi.fn().mockRejectedValue(new Error('not in the failed state')) };
    queue.getFailed.mockResolvedValue([queued, alreadyRetried]);

    await expect(service.retryFailed()).resolves.toEqual({ retried: 1 });
    expect(queued.retry).toHaveBeenCalledWith('failed', { resetAttemptsMade: true });
  });
});
