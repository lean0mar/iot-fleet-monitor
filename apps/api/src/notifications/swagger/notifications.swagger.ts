import { applyDecorators } from '@nestjs/common';
import { ApiAcceptedResponse, ApiOkResponse, ApiOperation, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { SESSIONS_ERRORS } from '@api/sessions/constants/sessions.constants.js';
import {
  FAILED_NOTIFICATION_LIST_RESPONSE_SCHEMA,
  RETRIED_NOTIFICATIONS_RESPONSE_SCHEMA,
} from './notifications-response.schema.js';

export class NotificationsSwagger {
  static findFailed(): MethodDecorator {
    return applyDecorators(
      ApiOperation({ summary: 'Alert notifications that ran out of attempts or were rejected' }),
      ApiOkResponse({ schema: FAILED_NOTIFICATION_LIST_RESPONSE_SCHEMA }),
      ApiUnauthorizedResponse({ description: SESSIONS_ERRORS.REQUIRED.code }),
    );
  }

  static retryFailed(): MethodDecorator {
    return applyDecorators(
      ApiOperation({ summary: 'Send the failed notifications again' }),
      ApiAcceptedResponse({ schema: RETRIED_NOTIFICATIONS_RESPONSE_SCHEMA }),
      ApiUnauthorizedResponse({ description: SESSIONS_ERRORS.REQUIRED.code }),
    );
  }
}
