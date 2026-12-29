import type { IFailedNotificationResponse } from '@fleet/contracts';
import type { Job } from 'bullmq';
import type { FailedNotificationRecord, NotificationJob } from '../types/notifications.types.js';
import { buildNotificationId } from '../utils/notifications.utils.js';

type FailedJob = Pick<Job<NotificationJob>, 'data' | 'attemptsMade' | 'failedReason' | 'finishedOn' | 'timestamp'>;

export class NotificationsMapper {
  static toRecord({ data, attemptsMade, failedReason, finishedOn, timestamp }: FailedJob): FailedNotificationRecord {
    return {
      id: buildNotificationId(data.event, data.alert.id),
      event: data.event,
      alert: data.alert,
      attempts: attemptsMade,
      reason: failedReason,
      failedAt: new Date(finishedOn ?? timestamp),
    };
  }

  static toResponse(record: FailedNotificationRecord): IFailedNotificationResponse {
    return {
      id: record.id,
      event: record.event,
      deviceId: record.alert.deviceId,
      deviceName: record.alert.deviceName,
      attempts: record.attempts,
      reason: record.reason,
      failedAt: record.failedAt.toISOString(),
    };
  }
}
