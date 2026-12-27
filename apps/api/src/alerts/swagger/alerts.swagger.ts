import { applyDecorators } from '@nestjs/common';
import { ApiBadRequestResponse, ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { COMMON_ERRORS } from '@api/common/constants/index.js';
import { ALERT_PAGE_RESPONSE_SCHEMA } from './alerts-response.schema.js';

export class AlertsSwagger {
  static findMany(): MethodDecorator {
    return applyDecorators(
      ApiOperation({ summary: 'Open alerts (newest first) or the closed history (most recently closed first)' }),
      ApiOkResponse({ schema: ALERT_PAGE_RESPONSE_SCHEMA }),
      ApiBadRequestResponse({
        description: `${COMMON_ERRORS.INVALID_DEVICE_ID.code} or ${COMMON_ERRORS.VALIDATION.code}: ${COMMON_ERRORS.VALIDATION.message}`,
      }),
    );
  }
}
