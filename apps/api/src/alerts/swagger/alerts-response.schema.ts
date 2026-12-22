import { ALERT_KINDS, ALERT_STATUS, METRICS } from '@fleet/contracts';
import { buildPaginatedSchema, type SchemaObject } from '@api/common/swagger/index.js';

const ALERT_RESPONSE_SCHEMA: SchemaObject = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    deviceId: { type: 'string', example: 'cold-room-03' },
    deviceName: { type: 'string', example: 'Cold room 3' },
    metric: { type: 'string', enum: Object.values(METRICS) },
    kind: { type: 'string', enum: Object.values(ALERT_KINDS) },
    status: { type: 'string', enum: Object.values(ALERT_STATUS) },
    threshold: { type: 'number', example: 8 },
    peakValue: { type: 'number', example: 10.7 },
    lastValue: { type: 'number', example: 9.2 },
    openedAt: { type: 'string', format: 'date-time' },
    closedAt: { type: 'string', format: 'date-time', nullable: true },
  },
};

export const ALERT_PAGE_RESPONSE_SCHEMA: SchemaObject = buildPaginatedSchema(ALERT_RESPONSE_SCHEMA);
