import { Injectable } from '@nestjs/common';
import { DEMO_TENANT, type IDeviceResponse } from '@fleet/contracts';
import { AppException } from '@api/common/exceptions/app.exception.js';
import { DEVICES_ERRORS } from './constants/devices.constants.js';
import { DevicesMapper } from './mappers/devices.mapper.js';
import { DevicesRepository } from './repository/devices.repository.js';
import type { PresenceCount } from './types/devices.types.js';

@Injectable()
export class DevicesService {
  constructor(private readonly devicesRepository: DevicesRepository) {}

  async findAll(): Promise<IDeviceResponse[]> {
    const devices = await this.devicesRepository.findAll(DEMO_TENANT);
    return devices.map((device) => DevicesMapper.toResponse(device));
  }

  async findOne(id: string): Promise<IDeviceResponse> {
    const device = await this.devicesRepository.findById(id);
    if (!device) throw new AppException(DEVICES_ERRORS.NOT_FOUND);
    return DevicesMapper.toResponse(device);
  }

  async assertExists(id: string): Promise<void> {
    if (!(await this.devicesRepository.findIdentity(id))) throw new AppException(DEVICES_ERRORS.NOT_FOUND);
  }

  setTelemetryInterval(id: string, intervalMs: number): Promise<void> {
    return this.devicesRepository.setTelemetryInterval(id, intervalMs);
  }

  countByPresence(): Promise<PresenceCount> {
    return this.devicesRepository.countByPresence(DEMO_TENANT);
  }
}
