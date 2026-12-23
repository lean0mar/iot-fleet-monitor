import type { SchemaObject } from '@api/common/swagger/index.js';

export const FLEET_SUMMARY_RESPONSE_SCHEMA: SchemaObject = {
  type: 'object',
  properties: {
    devices: { type: 'integer', example: 8 },
    online: { type: 'integer', example: 7 },
    openAlerts: { type: 'integer', example: 1 },
    resolvedAlerts: { type: 'integer', example: 4 },
    readingsLastMinute: { type: 'integer', example: 420 },
  },
};
