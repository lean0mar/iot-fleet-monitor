import type { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import { getRedisConfig } from '@api/config/index.js';
import { TELEMETRY_PRODUCER_QUEUE, TELEMETRY_QUEUE } from '../constants/telemetry.constants.js';

export const createTelemetryProducerQueue = (configService: ConfigService): Queue =>
  new Queue(TELEMETRY_QUEUE, { connection: { ...getRedisConfig(configService), enableOfflineQueue: false } });

export const TELEMETRY_PRODUCER_QUEUE_PROVIDER: Provider = {
  provide: TELEMETRY_PRODUCER_QUEUE,
  inject: [ConfigService],
  useFactory: createTelemetryProducerQueue,
};
