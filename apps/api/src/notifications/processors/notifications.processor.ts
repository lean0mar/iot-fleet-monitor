import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import {
  NOTIFICATIONS_MESSAGES,
  NOTIFICATIONS_QUEUE,
  NOTIFICATIONS_WORKER_CONCURRENCY,
} from '../constants/notifications.constants.js';
import { NotificationsService } from '../notifications.service.js';
import type { NotificationJob } from '../types/notifications.types.js';

@Processor(NOTIFICATIONS_QUEUE, { concurrency: NOTIFICATIONS_WORKER_CONCURRENCY })
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(private readonly notificationsService: NotificationsService) {
    super();
  }

  async process(job: Pick<Job<NotificationJob>, 'id' | 'data'>): Promise<void> {
    await this.notificationsService.deliver(job.data);
    this.logger.log(NOTIFICATIONS_MESSAGES.DELIVERED(job.id ?? job.data.alert.id));
  }

  @OnWorkerEvent('failed')
  onFailed(job: Pick<Job<NotificationJob>, 'id' | 'data' | 'attemptsMade'> | undefined, error: Error): void {
    if (!job) return;
    this.logger.warn(
      NOTIFICATIONS_MESSAGES.ATTEMPT_FAILED(job.id ?? job.data.alert.id, job.attemptsMade, error.message),
    );
  }
}
