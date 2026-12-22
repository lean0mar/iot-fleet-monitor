import { applyDecorators } from '@nestjs/common';
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam } from '@nestjs/swagger';
import { COMMON_ERRORS } from '@api/common/constants/index.js';
import { DEVICES_ERRORS } from '@api/devices/constants/devices.constants.js';
import { FLEET_READINGS_RESPONSE_SCHEMA, READING_SERIES_RESPONSE_SCHEMA } from './telemetry-response.schema.js';

const VALIDATION_DESCRIPTION = `${COMMON_ERRORS.VALIDATION.code}: ${COMMON_ERRORS.VALIDATION.message}`;

export class TelemetrySwagger {
  static findSeries(): MethodDecorator {
    return applyDecorators(
      ApiOperation({ summary: 'Readings of one metric, downsampled into time buckets (avg, min, max, count)' }),
      ApiParam({ name: 'deviceId', example: 'cold-room-03' }),
      ApiOkResponse({ schema: READING_SERIES_RESPONSE_SCHEMA }),
      ApiBadRequestResponse({ description: `${COMMON_ERRORS.INVALID_DEVICE_ID.code} or ${VALIDATION_DESCRIPTION}` }),
      ApiNotFoundResponse({ description: DEVICES_ERRORS.NOT_FOUND.code }),
    );
  }

  static findFleetSeries(): MethodDecorator {
    return applyDecorators(
      ApiOperation({ summary: 'Readings of one metric for every device of the fleet, downsampled into time buckets' }),
      ApiOkResponse({ schema: FLEET_READINGS_RESPONSE_SCHEMA }),
      ApiBadRequestResponse({ description: VALIDATION_DESCRIPTION }),
    );
  }
}
