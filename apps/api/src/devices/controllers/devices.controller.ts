import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@api/api-docs/constants/index.js';
import { DeviceIdPipe } from '@api/common/pipes/device-id.pipe.js';
import type { IDeviceResponse } from '@fleet/contracts';
import { DevicesService } from '../devices.service.js';
import { DevicesSwagger } from '../swagger/index.js';

@ApiTags(API_TAGS.Devices)
@Controller('devices')
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Get()
  @DevicesSwagger.findAll()
  findAll(): Promise<IDeviceResponse[]> {
    return this.devicesService.findAll();
  }

  @Get(':id')
  @DevicesSwagger.findOne()
  findOne(@Param('id', DeviceIdPipe) id: string): Promise<IDeviceResponse> {
    return this.devicesService.findOne(id);
  }
}
