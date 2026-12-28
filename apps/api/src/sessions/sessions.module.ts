import { Module } from '@nestjs/common';
import { SessionGuard } from './guards/session.guard.js';
import { SESSION_REDIS_PROVIDER } from './providers/session-redis.provider.js';
import { SessionsRepository } from './repository/sessions.repository.js';
import { SessionsController } from './sessions.controller.js';
import { SessionsService } from './sessions.service.js';

@Module({
  controllers: [SessionsController],
  providers: [SESSION_REDIS_PROVIDER, SessionsRepository, SessionsService, SessionGuard],
  exports: [SessionsService, SessionGuard],
})
export class SessionsModule {}
