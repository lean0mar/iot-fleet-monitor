import { Injectable } from '@nestjs/common';
import { TtlCache } from '@api/common/utils/index.js';
import {
  DEVICE_IDENTITY_CACHE_MAX_ENTRIES,
  DEVICE_IDENTITY_CACHE_TTL_MS,
  DEVICE_IDENTITY_NEGATIVE_CACHE_TTL_MS,
} from '../constants/devices.constants.js';
import { DevicesRepository } from '../repository/devices.repository.js';
import type { DeviceIdentity } from '../types/devices.types.js';

@Injectable()
export class DeviceIdentityService {
  private readonly cache = new TtlCache<DeviceIdentity | null>(
    DEVICE_IDENTITY_CACHE_TTL_MS,
    DEVICE_IDENTITY_CACHE_MAX_ENTRIES,
  );

  constructor(private readonly devicesRepository: DevicesRepository) {}

  async isProvisioned(tenant: string, deviceId: string, now = Date.now()): Promise<boolean> {
    const cached = this.cache.get(deviceId, now);
    const identity = cached === undefined ? await this.refresh(deviceId, now) : cached;
    return identity?.tenant === tenant;
  }

  private async refresh(deviceId: string, now: number): Promise<DeviceIdentity | null> {
    const identity = await this.devicesRepository.findIdentity(deviceId);
    const ttlMs = identity ? DEVICE_IDENTITY_CACHE_TTL_MS : DEVICE_IDENTITY_NEGATIVE_CACHE_TTL_MS;
    this.cache.set(deviceId, identity, now, ttlMs);
    return identity;
  }
}
