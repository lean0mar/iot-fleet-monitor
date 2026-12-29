import { NOTIFICATION_EVENTS } from '@fleet/contracts';
import type { SchemaObject } from '@api/common/swagger/index.js';

export const FAILED_NOTIFICATION_LIST_RESPONSE_SCHEMA: SchemaObject = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      event: { type: 'string', enum: Object.values(NOTIFICATION_EVENTS) },
      deviceId: { type: 'string', example: 'cold-room-03' },
      deviceName: { type: 'string', example: 'Cold room 3' },
      attempts: { type: 'number', example: 10 },
      reason: { type: 'string', example: 'the webhook answered 503' },
      failedAt: { type: 'string', format: 'date-time' },
    },
  },
};

export const RETRIED_NOTIFICATIONS_RESPONSE_SCHEMA: SchemaObject = {
  type: 'object',
  properties: { retried: { type: 'number', example: 3 } },
};
