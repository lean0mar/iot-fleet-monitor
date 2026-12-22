import { applyDecorators } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiServiceUnavailableResponse } from '@nestjs/swagger';
import { HEALTH_RESPONSE_SCHEMA } from './health-response.schema.js';

export class HealthSwagger {
  static check(): MethodDecorator {
    return applyDecorators(
      ApiOperation({ summary: 'Database, Redis and MQTT connectivity' }),
      ApiOkResponse({ schema: HEALTH_RESPONSE_SCHEMA }),
      ApiServiceUnavailableResponse({ schema: HEALTH_RESPONSE_SCHEMA }),
    );
  }
}
