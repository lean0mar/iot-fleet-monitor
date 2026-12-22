import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DeviceStatusPayloadSchema, DEVICE_CHANNELS, DEVICE_STATUS, parseDeviceTopic } from '@fleet/contracts';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import type { PresenceChangedEvent } from '@api/common/types/domain-events.types.js';
import { KeyedSerialQueue, retryWithBackoff, TtlCache } from '@api/common/utils/index.js';
import {
  DEVICES_MESSAGES,
  LAST_SEEN_THROTTLE_MS,
  LAST_SEEN_TRACKED_MAX_DEVICES,
  PRESENCE_UPDATE_RETRY,
} from '../constants/devices.constants.js';
import { DevicesRepository } from '../repository/devices.repository.js';
import type { PresenceUpdate } from '../types/devices.types.js';
import { buildPresenceData } from '../utils/devices.utils.js';
import { DeviceIdentityService } from './device-identity.service.js';

@Injectable()
export class DevicePresenceService {
  private readonly logger = new Logger(DevicePresenceService.name);
  private readonly recentlySeen = new TtlCache<true>(LAST_SEEN_THROTTLE_MS, LAST_SEEN_TRACKED_MAX_DEVICES);
  private readonly perDevice = new KeyedSerialQueue();

  constructor(
    private readonly devicesRepository: DevicesRepository,
    private readonly deviceIdentityService: DeviceIdentityService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async update(topic: string, payload: unknown, receivedAt = new Date()): Promise<void> {
    const address = parseDeviceTopic(topic);
    if (address?.channel !== DEVICE_CHANNELS.Status) {
      this.logger.warn(DEVICES_MESSAGES.UNKNOWN_TOPIC(topic));
      return;
    }

    const status = DeviceStatusPayloadSchema.safeParse(payload);
    if (!status.success) {
      this.logger.warn(DEVICES_MESSAGES.INVALID_STATUS(topic));
      return;
    }

    const presence: PresenceUpdate = {
      tenant: address.tenant,
      deviceId: address.deviceId,
      online: status.data === DEVICE_STATUS.Online,
      changedAt: receivedAt,
    };
    await this.perDevice.run(presence.deviceId, () => this.store(presence));
  }

  async markSeen(deviceId: string, seenAt: Date): Promise<void> {
    const now = seenAt.getTime();
    if (this.recentlySeen.has(deviceId, now)) return;
    await this.devicesRepository.touchLastSeen(deviceId, seenAt);
    this.recentlySeen.set(deviceId, true, now);
  }

  private async store(presence: PresenceUpdate): Promise<void> {
    try {
      const changed = await retryWithBackoff(() => this.applyPresence(presence), PRESENCE_UPDATE_RETRY);
      if (changed) this.publishChange(presence);
    } catch (error) {
      this.logger.error(
        DEVICES_MESSAGES.PRESENCE_UPDATE_FAILED(presence.deviceId, PRESENCE_UPDATE_RETRY.attempts),
        error,
      );
    }
  }

  private async applyPresence({ tenant, deviceId, online, changedAt }: PresenceUpdate): Promise<boolean> {
    if (!(await this.deviceIdentityService.isProvisioned(tenant, deviceId))) {
      this.logger.warn(DEVICES_MESSAGES.UNKNOWN_DEVICE(tenant, deviceId));
      return false;
    }
    return this.devicesRepository.setPresence(deviceId, buildPresenceData(online, changedAt));
  }

  private publishChange({ deviceId, online, changedAt }: PresenceUpdate): void {
    this.logger.log(DEVICES_MESSAGES.PRESENCE_CHANGED(deviceId, online));
    const event: PresenceChangedEvent = { deviceId, online, changedAt: changedAt.toISOString() };
    this.eventEmitter.emit(DOMAIN_EVENTS.PresenceChanged, event);
  }
}
