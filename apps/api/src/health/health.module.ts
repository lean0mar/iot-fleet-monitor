import { Module } from '@nestjs/common';
import { TelemetryModule } from '@api/telemetry/telemetry.module.js';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';
import { HealthRepository } from './repository/health.repository.js';

@Module({
  imports: [TelemetryModule],
  controllers: [HealthController],
  providers: [HealthService, HealthRepository],
})
export class HealthModule {}
