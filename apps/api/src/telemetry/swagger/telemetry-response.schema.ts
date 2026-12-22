import { METRICS, READING_WINDOWS } from '@fleet/contracts';
import type { SchemaObject } from '@api/common/swagger/index.js';

const READING_POINT_SCHEMA: SchemaObject = {
  type: 'object',
  properties: {
    t: { type: 'string', format: 'date-time' },
    avg: { type: 'number', example: 4.6 },
    min: { type: 'number', example: 4.4 },
    max: { type: 'number', example: 4.8 },
    count: { type: 'integer', example: 6 },
  },
};

const READING_POINTS_SCHEMA: SchemaObject = { type: 'array', items: READING_POINT_SCHEMA };

export const READING_SERIES_RESPONSE_SCHEMA: SchemaObject = {
  type: 'object',
  properties: {
    deviceId: { type: 'string', example: 'cold-room-03' },
    metric: { type: 'string', enum: Object.values(METRICS) },
    window: { type: 'string', enum: Object.values(READING_WINDOWS) },
    bucketSeconds: { type: 'integer', example: 10 },
    points: READING_POINTS_SCHEMA,
  },
};

export const FLEET_READINGS_RESPONSE_SCHEMA: SchemaObject = {
  type: 'object',
  properties: {
    metric: { type: 'string', enum: Object.values(METRICS) },
    window: { type: 'string', enum: Object.values(READING_WINDOWS) },
    bucketSeconds: { type: 'integer', example: 10 },
    series: {
      type: 'object',
      description: 'Points keyed by device id; every device of the tenant is present, with an empty list when idle',
      additionalProperties: READING_POINTS_SCHEMA,
    },
  },
};
