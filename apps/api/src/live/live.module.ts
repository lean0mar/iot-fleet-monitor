import { Module } from '@nestjs/common';
import { LiveListener } from './listeners/live.listener.js';
import { LiveController } from './live.controller.js';
import { LiveService } from './live.service.js';
import { LIVE_REDIS_PROVIDERS } from './providers/live-redis.providers.js';
import { LiveBusService } from './services/live-bus.service.js';

@Module({
  controllers: [LiveController],
  providers: [...LIVE_REDIS_PROVIDERS, LiveBusService, LiveService, LiveListener],
})
export class LiveModule {}
