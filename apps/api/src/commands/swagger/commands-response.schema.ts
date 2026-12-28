import { COMMAND_NAMES, COMMAND_STATUS } from '@fleet/contracts';
import type { SchemaObject } from '@api/common/swagger/index.js';

export const COMMAND_RESPONSE_SCHEMA: SchemaObject = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    deviceId: { type: 'string', example: 'cold-room-03' },
    name: { type: 'string', enum: Object.values(COMMAND_NAMES) },
    intervalMs: { type: 'number', nullable: true, example: 5_000 },
    status: { type: 'string', enum: Object.values(COMMAND_STATUS) },
    reason: { type: 'string', nullable: true, example: null },
    sentBy: { type: 'string', nullable: true, example: 'demo' },
    issuedAt: { type: 'string', format: 'date-time' },
    resolvedAt: { type: 'string', format: 'date-time', nullable: true },
  },
};

export const COMMAND_LIST_RESPONSE_SCHEMA: SchemaObject = { type: 'array', items: COMMAND_RESPONSE_SCHEMA };
