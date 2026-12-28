import type { SchemaObject } from '@api/common/swagger/index.js';

export const SESSION_RESPONSE_SCHEMA: SchemaObject = {
  type: 'object',
  properties: {
    username: { type: 'string', nullable: true, example: 'demo' },
    expiresAt: { type: 'string', format: 'date-time', nullable: true },
  },
};
