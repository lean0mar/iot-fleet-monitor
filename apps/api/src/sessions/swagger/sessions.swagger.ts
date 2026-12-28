import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { COMMON_ERRORS } from '@api/common/constants/index.js';
import { SESSIONS_ERRORS } from '../constants/sessions.constants.js';
import { SESSION_RESPONSE_SCHEMA } from './sessions-response.schema.js';

export class SessionsSwagger {
  static find(): MethodDecorator {
    return applyDecorators(
      ApiOperation({ summary: 'The current session, with null fields when there is none' }),
      ApiOkResponse({ schema: SESSION_RESPONSE_SCHEMA }),
    );
  }

  static open(): MethodDecorator {
    return applyDecorators(
      ApiOperation({ summary: 'Sign in; the session travels in a cookie the page cannot read' }),
      ApiOkResponse({ schema: SESSION_RESPONSE_SCHEMA }),
      ApiBadRequestResponse({ description: COMMON_ERRORS.VALIDATION.code }),
      ApiUnauthorizedResponse({ description: SESSIONS_ERRORS.INVALID_CREDENTIALS.code }),
      ApiTooManyRequestsResponse({ description: SESSIONS_ERRORS.TOO_MANY_ATTEMPTS.code }),
    );
  }

  static close(): MethodDecorator {
    return applyDecorators(ApiOperation({ summary: 'Sign out' }), ApiNoContentResponse());
  }
}
