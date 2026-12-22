import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { DevicesModule } from '@api/devices/devices.module.js';
import { TELEMETRY_QUEUE } from './constants/telemetry.constants.js';
import { TelemetryMqttController } from './controllers/telemetry-mqtt.controller.js';
import { TelemetryProcessor } from './processors/telemetry.processor.js';
import { TELEMETRY_PRODUCER_QUEUE_PROVIDER } from './providers/telemetry-queue.providers.js';
import { TelemetryRepository } from './repository/telemetry.repository.js';
import { TelemetryIngestionService } from './services/telemetry-ingestion.service.js';
import { TelemetryService } from './telemetry.service.js';

@Module({
  imports: [DevicesModule, BullModule.registerQueue({ name: TELEMETRY_QUEUE })],
  controllers: [TelemetryMqttController],
  providers: [
    TelemetryService,
    TelemetryRepository,
    TELEMETRY_PRODUCER_QUEUE_PROVIDER,
    TelemetryIngestionService,
    TelemetryProcessor,
  ],
  exports: [TelemetryService],
})
export class TelemetryModule {}
