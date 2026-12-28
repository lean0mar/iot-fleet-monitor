import { Injectable } from '@nestjs/common';
import { PrismaService } from '@api/prisma/prisma.service.js';
import { DEVICE_IDENTITY_SELECT, DEVICE_INCLUDE, DevicesMapper } from '../mappers/devices.mapper.js';
import type { DeviceIdentity, DeviceRecord, PresenceCount, PresenceData } from '../types/devices.types.js';

@Injectable()
export class DevicesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(tenant: string): Promise<DeviceRecord[]> {
    const devices = await this.prisma.device.findMany({
      where: { tenant },
      include: DEVICE_INCLUDE,
      orderBy: { id: 'asc' },
    });
    return devices.map((device) => DevicesMapper.toRecord(device));
  }

  async findById(id: string): Promise<DeviceRecord | null> {
    const device = await this.prisma.device.findUnique({ where: { id }, include: DEVICE_INCLUDE });
    return device ? DevicesMapper.toRecord(device) : null;
  }

  async findIdentity(id: string): Promise<DeviceIdentity | null> {
    const device = await this.prisma.device.findUnique({ where: { id }, select: DEVICE_IDENTITY_SELECT });
    return device ? DevicesMapper.toIdentity(device) : null;
  }

  async setPresence(id: string, data: PresenceData): Promise<boolean> {
    const { count } = await this.prisma.device.updateMany({ where: { id, online: !data.online }, data });
    return count > 0;
  }

  async setTelemetryInterval(id: string, telemetryIntervalMs: number): Promise<void> {
    await this.prisma.device.updateMany({ where: { id }, data: { telemetryIntervalMs } });
  }

  async touchLastSeen(id: string, seenAt: Date): Promise<void> {
    await this.prisma.device.updateMany({
      where: { id, OR: [{ lastSeenAt: null }, { lastSeenAt: { lt: seenAt } }] },
      data: { lastSeenAt: seenAt },
    });
  }

  async countByPresence(tenant: string): Promise<PresenceCount> {
    const [total, online] = await Promise.all([
      this.prisma.device.count({ where: { tenant } }),
      this.prisma.device.count({ where: { tenant, online: true } }),
    ]);
    return { total, online };
  }
}
