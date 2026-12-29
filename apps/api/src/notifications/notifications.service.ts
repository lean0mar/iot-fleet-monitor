import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { IFailedNotificationResponse, IRetriedNotificationsResponse } from '@fleet/contracts';
import { Queue } from 'bullmq';
import {
  FAILED_NOTIFICATIONS_LIMIT,
  NOTIFICATION_JOB_OPTIONS,
  NOTIFICATIONS_QUEUE,
  SEND_NOTIFICATION_JOB,
} from './constants/notifications.constants.js';
import { NotificationsMapper } from './mappers/notifications.mapper.js';
import { WebhookService } from './services/index.js';
import type { NotificationJob } from './types/notifications.types.js';
import { buildNotificationId, buildWebhookMessage } from './utils/notifications.utils.js';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectQueue(NOTIFICATIONS_QUEUE) private readonly queue: Queue<NotificationJob>,
    private readonly webhookService: WebhookService,
  ) {}

  async enqueue(notification: NotificationJob): Promise<void> {
    if (!this.webhookService.isEnabled) return;
    await this.queue.add(SEND_NOTIFICATION_JOB, notification, {
      ...NOTIFICATION_JOB_OPTIONS,
      jobId: buildNotificationId(notification.event, notification.alert.id),
    });
  }

  async deliver(notification: NotificationJob): Promise<void> {
    const id = buildNotificationId(notification.event, notification.alert.id);
    await this.webhookService.send(buildWebhookMessage(id, notification));
  }

  async findFailed(): Promise<IFailedNotificationResponse[]> {
    const jobs = await this.queue.getFailed(0, FAILED_NOTIFICATIONS_LIMIT - 1);
    return jobs.map((job) => NotificationsMapper.toResponse(NotificationsMapper.toRecord(job)));
  }

  async retryFailed(): Promise<IRetriedNotificationsResponse> {
    const jobs = await this.queue.getFailed(0, FAILED_NOTIFICATIONS_LIMIT - 1);
    const results = await Promise.allSettled(jobs.map((job) => job.retry('failed', { resetAttemptsMade: true })));
    return { retried: results.filter(({ status }) => status === 'fulfilled').length };
  }
}
