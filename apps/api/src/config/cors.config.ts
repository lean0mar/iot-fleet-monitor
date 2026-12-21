import type { ConfigService } from '@nestjs/config';
import type { ICorsConfig } from './interfaces/index.js';

export const getCorsConfig = (configService: ConfigService): ICorsConfig => ({
  origin: configService.getOrThrow<string[]>('CORS_ORIGIN'),
});
