import { applyDecorators } from '@nestjs/common';
import { ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { FLEET_SUMMARY_RESPONSE_SCHEMA } from './fleet-response.schema.js';

export class FleetSwagger {
  static summary(): MethodDecorator {
    return applyDecorators(
      ApiOperation({ summary: 'Devices, devices online, open alerts and readings stored in the last minute' }),
      ApiOkResponse({ schema: FLEET_SUMMARY_RESPONSE_SCHEMA }),
    );
  }
}
