import { DEVICE_KINDS, METRICS } from '@fleet/contracts';
import type { SchemaObject } from '@api/common/swagger/index.js';

const LATEST_READING_SCHEMA: SchemaObject = {
  type: 'object',
  properties: {
    value: { type: 'number', example: 4.6 },
    recordedAt: { type: 'string', format: 'date-time' },
  },
};

const THRESHOLD_RULE_SCHEMA: SchemaObject = {
  type: 'object',
  properties: {
    metric: { type: 'string', enum: Object.values(METRICS) },
    min: { type: 'number', nullable: true, example: 2 },
    max: { type: 'number', nullable: true, example: 8 },
    hysteresis: { type: 'number', example: 0.5 },
  },
};

export const DEVICE_RESPONSE_SCHEMA: SchemaObject = {
  type: 'object',
  properties: {
    id: { type: 'string', example: 'cold-room-03' },
    tenant: { type: 'string', example: 'demo' },
    name: { type: 'string', example: 'Cold room 3' },
    location: { type: 'string', example: 'Warehouse B' },
    kind: { type: 'string', enum: Object.values(DEVICE_KINDS) },
    online: { type: 'boolean' },
    statusChangedAt: { type: 'string', format: 'date-time', nullable: true },
    lastSeenAt: { type: 'string', format: 'date-time', nullable: true },
    telemetryIntervalMs: { type: 'integer', example: 2000 },
    latest: {
      type: 'object',
      properties: Object.fromEntries(Object.values(METRICS).map((metric) => [metric, LATEST_READING_SCHEMA])),
    },
    rules: { type: 'array', items: THRESHOLD_RULE_SCHEMA },
    openAlerts: { type: 'integer', example: 1 },
  },
};

export const DEVICE_LIST_RESPONSE_SCHEMA: SchemaObject = { type: 'array', items: DEVICE_RESPONSE_SCHEMA };
