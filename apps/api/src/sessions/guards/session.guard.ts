import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { AppException } from '@api/common/exceptions/app.exception.js';
import { SESSIONS_ERRORS } from '../constants/sessions.constants.js';
import type { ISessionRequest } from '../interfaces/index.js';
import { SessionsService } from '../sessions.service.js';
import { readSessionToken } from '../utils/sessions.utils.js';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly sessionsService: SessionsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ISessionRequest>();
    const session = await this.sessionsService.find(readSessionToken(request.headers.cookie));
    if (!session) throw new AppException(SESSIONS_ERRORS.REQUIRED);
    request.sessionUsername = session.username;
    return true;
  }
}
