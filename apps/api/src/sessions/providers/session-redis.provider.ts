import type { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { getRedisConfig } from '@api/config/index.js';
import { SESSION_REDIS } from '../constants/sessions.constants.js';

export const createSessionRedisClient = (configService: ConfigService): Redis =>
  new Redis({ ...getRedisConfig(configService), lazyConnect: true, maxRetriesPerRequest: 1 });

export const SESSION_REDIS_PROVIDER: Provider = {
  provide: SESSION_REDIS,
  inject: [ConfigService],
  useFactory: createSessionRedisClient,
};
