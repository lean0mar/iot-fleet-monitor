import { HEALTH_STATUS } from '../constants/health.constants.js';
import { MQTT_STATUS } from '@api/mqtt/constants/mqtt.constants.js';
import type { SchemaObject } from '@api/common/swagger/index.js';

export const HEALTH_RESPONSE_SCHEMA: SchemaObject = {
  type: 'object',
  properties: {
    status: { type: 'string', enum: Object.values(HEALTH_STATUS) },
    checks: {
      type: 'object',
      properties: {
        database: { type: 'boolean' },
        redis: { type: 'boolean' },
        mqtt: { type: 'string', enum: Object.values(MQTT_STATUS), example: MQTT_STATUS.Connected },
      },
    },
  },
};
