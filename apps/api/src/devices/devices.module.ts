import { Module } from '@nestjs/common';
import { DevicesController, DevicesMqttController } from './controllers/index.js';
import { DevicesService } from './devices.service.js';
import { DevicesRepository } from './repository/devices.repository.js';
import { DeviceIdentityService, DevicePresenceService } from './services/index.js';

@Module({
  controllers: [DevicesController, DevicesMqttController],
  providers: [DevicesService, DevicesRepository, DeviceIdentityService, DevicePresenceService],
  exports: [DevicesService, DeviceIdentityService],
})
export class DevicesModule {}
