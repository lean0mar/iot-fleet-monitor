import { Module } from '@nestjs/common';
import { AlertsModule } from '@api/alerts/alerts.module.js';
import { DevicesModule } from '@api/devices/devices.module.js';
import { TelemetryModule } from '@api/telemetry/telemetry.module.js';
import { FleetController } from './fleet.controller.js';
import { FleetService } from './fleet.service.js';

@Module({
  imports: [DevicesModule, AlertsModule, TelemetryModule],
  controllers: [FleetController],
  providers: [FleetService],
})
export class FleetModule {}
