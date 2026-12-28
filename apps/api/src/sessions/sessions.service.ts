import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MS_PER_SECOND } from '@fleet/contracts';
import { AppException } from '@api/common/exceptions/app.exception.js';
import { getSessionConfig } from './config/session.config.js';
import {
  LOGIN_ATTEMPTS_LIMIT,
  LOGIN_ATTEMPTS_WINDOW_SECONDS,
  SESSION_TTL_SECONDS,
  SESSIONS_ERRORS,
  SESSIONS_MESSAGES,
} from './constants/sessions.constants.js';
import { SessionsRepository } from './repository/sessions.repository.js';
import type { Credentials, OpenedSession, SessionRecord } from './types/sessions.types.js';
import { createSessionToken, hashSessionToken, matchesCredentials } from './utils/sessions.utils.js';

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);

  constructor(
    private readonly sessionsRepository: SessionsRepository,
    private readonly configService: ConfigService,
  ) {}

  async open(credentials: Credentials, client: string, now = Date.now()): Promise<OpenedSession> {
    const attempts = await this.sessionsRepository.countAttempt(client, LOGIN_ATTEMPTS_WINDOW_SECONDS);
    if (attempts > LOGIN_ATTEMPTS_LIMIT) {
      this.logger.warn(SESSIONS_MESSAGES.BLOCKED(client));
      throw new AppException(SESSIONS_ERRORS.TOO_MANY_ATTEMPTS);
    }
    if (!matchesCredentials(credentials, getSessionConfig(this.configService))) {
      this.logger.warn(SESSIONS_MESSAGES.REJECTED(client));
      throw new AppException(SESSIONS_ERRORS.INVALID_CREDENTIALS);
    }

    const token = createSessionToken();
    const session: SessionRecord = {
      username: credentials.username,
      expiresAt: new Date(now + SESSION_TTL_SECONDS * MS_PER_SECOND).toISOString(),
    };
    await this.sessionsRepository.save(hashSessionToken(token), session, SESSION_TTL_SECONDS);
    await this.sessionsRepository.clearAttempts(client);
    this.logger.log(SESSIONS_MESSAGES.OPENED(session.username));
    return { token, session };
  }

  async find(token: string | null): Promise<SessionRecord | null> {
    return token ? this.sessionsRepository.find(hashSessionToken(token)) : null;
  }

  async close(token: string | null): Promise<void> {
    if (token) await this.sessionsRepository.delete(hashSessionToken(token));
  }
}
