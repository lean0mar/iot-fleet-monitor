import { randomUUID } from 'node:crypto';
import type { ConfigService } from '@nestjs/config';
import type { Params } from 'nestjs-pino';
import { LIVE_STREAM_PATH } from '@api/common/constants/index.js';
import { LOG_REDACTED_PATHS } from './constants/index.js';

export const getLoggerConfig = (configService: ConfigService): Params => ({
  pinoHttp: {
    level: configService.getOrThrow('LOG_LEVEL'),
    redact: LOG_REDACTED_PATHS,
    genReqId: () => randomUUID(),
    autoLogging: { ignore: (request) => request.url?.startsWith(LIVE_STREAM_PATH) ?? false },
  },
});
