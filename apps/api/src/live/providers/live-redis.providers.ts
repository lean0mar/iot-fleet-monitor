import type { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { getRedisConfig } from '@api/config/index.js';
import { LIVE_REDIS_PUBLISHER, LIVE_REDIS_SUBSCRIBER } from '../constants/live.constants.js';

export const createLiveRedisClient = (configService: ConfigService): Redis =>
  new Redis({ ...getRedisConfig(configService), lazyConnect: true });

export const createLiveRedisSubscriber = (configService: ConfigService): Redis =>
  new Redis({ ...getRedisConfig(configService), lazyConnect: true, maxRetriesPerRequest: null });

export const LIVE_REDIS_PROVIDERS: Provider[] = [
  { provide: LIVE_REDIS_PUBLISHER, inject: [ConfigService], useFactory: createLiveRedisClient },
  { provide: LIVE_REDIS_SUBSCRIBER, inject: [ConfigService], useFactory: createLiveRedisSubscriber },
];
