import type { ConfigService } from '@nestjs/config';
import type { ISessionConfig } from '../interfaces/index.js';

export const getSessionConfig = (configService: ConfigService): ISessionConfig => ({
  username: configService.getOrThrow('DEMO_USERNAME'),
  password: configService.getOrThrow('DEMO_PASSWORD'),
  isCookieSecure: configService.getOrThrow<boolean>('SESSION_COOKIE_SECURE'),
});
