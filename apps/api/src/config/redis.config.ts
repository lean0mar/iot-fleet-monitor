import type { ConfigService } from '@nestjs/config';
import type { IRedisConfig } from './interfaces/index.js';
import { parseRedisUrl } from './utils/redis-url.util.js';

export const getRedisConfig = (configService: ConfigService): IRedisConfig =>
  parseRedisUrl(configService.getOrThrow('REDIS_URL'));
