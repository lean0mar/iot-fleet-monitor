import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { ISessionRequest } from '../interfaces/index.js';

export const SessionUsername = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string | undefined =>
    context.switchToHttp().getRequest<ISessionRequest>().sessionUsername,
);
