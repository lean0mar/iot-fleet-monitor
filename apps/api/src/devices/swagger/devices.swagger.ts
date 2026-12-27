import { applyDecorators } from '@nestjs/common';
import { COMMON_ERRORS } from '@api/common/constants/index.js';
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam } from '@nestjs/swagger';
import { DEVICES_ERRORS } from '../constants/devices.constants.js';
import { DEVICE_LIST_RESPONSE_SCHEMA, DEVICE_RESPONSE_SCHEMA } from './devices-response.schema.js';

export class DevicesSwagger {
  static findAll(): MethodDecorator {
    return applyDecorators(
      ApiOperation({ summary: 'List the fleet with presence, latest values, rules and open alerts' }),
      ApiOkResponse({ schema: DEVICE_LIST_RESPONSE_SCHEMA }),
    );
  }

  static findOne(): MethodDecorator {
    return applyDecorators(
      ApiOperation({ summary: 'Get one device' }),
      ApiParam({ name: 'id', example: 'cold-room-01' }),
      ApiOkResponse({ schema: DEVICE_RESPONSE_SCHEMA }),
      ApiBadRequestResponse({ description: COMMON_ERRORS.INVALID_DEVICE_ID.code }),
      ApiNotFoundResponse({ description: DEVICES_ERRORS.NOT_FOUND.code }),
    );
  }
}
