import { Module } from '@nestjs/common';
import { DevicesController } from './controllers/devices.controller.js';
import { DevicesService } from './devices.service.js';
import { DevicesRepository } from './repository/devices.repository.js';

@Module({
  controllers: [DevicesController],
  providers: [DevicesService, DevicesRepository],
  exports: [DevicesService],
})
export class DevicesModule {}
