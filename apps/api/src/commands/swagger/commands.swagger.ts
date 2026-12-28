import { applyDecorators } from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiServiceUnavailableResponse,
} from '@nestjs/swagger';
import { COMMON_ERRORS } from '@api/common/constants/index.js';
import { DEVICES_ERRORS } from '@api/devices/constants/devices.constants.js';
import { COMMANDS_ERRORS } from '../constants/commands.constants.js';
import { COMMAND_RESPONSE_SCHEMA } from './commands-response.schema.js';

export class CommandsSwagger {
  static send(): MethodDecorator {
    return applyDecorators(
      ApiOperation({ summary: 'Send a command to a device; it stays pending until the device answers' }),
      ApiParam({ name: 'deviceId', example: 'cold-room-03' }),
      ApiAcceptedResponse({ schema: COMMAND_RESPONSE_SCHEMA }),
      ApiBadRequestResponse({
        description: `${COMMON_ERRORS.INVALID_DEVICE_ID.code} or ${COMMON_ERRORS.VALIDATION.code}`,
      }),
      ApiNotFoundResponse({ description: DEVICES_ERRORS.NOT_FOUND.code }),
      ApiConflictResponse({ description: COMMANDS_ERRORS.DEVICE_OFFLINE.code }),
      ApiServiceUnavailableResponse({ description: COMMANDS_ERRORS.NOT_SENT.code }),
    );
  }
}
