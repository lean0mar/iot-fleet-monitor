import { randomUUID } from 'node:crypto';
import type { ConfigService } from '@nestjs/config';
import type { Params } from 'nestjs-pino';

export const getLoggerConfig = (configService: ConfigService): Params => ({
  pinoHttp: {
    level: configService.getOrThrow('LOG_LEVEL'),
    genReqId: () => randomUUID(),
  },
});
