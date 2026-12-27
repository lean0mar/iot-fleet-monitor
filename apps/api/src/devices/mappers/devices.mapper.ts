import { DEVICE_KINDS, type DeviceKind, type IDeviceResponse, isMetric } from '@fleet/contracts';
import type { DeviceKind as DbDeviceKind, Prisma } from '@api/generated/prisma/client.js';
import type { DeviceIdentity, DeviceRecord } from '../types/devices.types.js';

export const DEVICE_INCLUDE = {
  latest: true,
  rules: true,
  _count: { select: { alerts: { where: { closedAt: null } } } },
} satisfies Prisma.DeviceInclude;

export const DEVICE_IDENTITY_SELECT = { id: true, tenant: true } satisfies Prisma.DeviceSelect;

type DeviceWithRelations = Prisma.DeviceGetPayload<{ include: typeof DEVICE_INCLUDE }>;

type DeviceIdentityRow = Prisma.DeviceGetPayload<{ select: typeof DEVICE_IDENTITY_SELECT }>;

export class DevicesMapper {
  private static readonly KIND_FROM_DB: Readonly<Record<DbDeviceKind, DeviceKind>> = {
    COLD_ROOM: DEVICE_KINDS.ColdRoom,
    FREEZER: DEVICE_KINDS.Freezer,
    AMBIENT: DEVICE_KINDS.Ambient,
  };

  private static readonly KIND_TO_DB: Readonly<Record<DeviceKind, DbDeviceKind>> = {
    [DEVICE_KINDS.ColdRoom]: 'COLD_ROOM',
    [DEVICE_KINDS.Freezer]: 'FREEZER',
    [DEVICE_KINDS.Ambient]: 'AMBIENT',
  };

  static toDbKind(kind: DeviceKind): DbDeviceKind {
    return DevicesMapper.KIND_TO_DB[kind];
  }

  static toIdentity(device: DeviceIdentityRow): DeviceIdentity {
    return { id: device.id, tenant: device.tenant };
  }

  static toRecord(device: DeviceWithRelations): DeviceRecord {
    return {
      id: device.id,
      tenant: device.tenant,
      name: device.name,
      location: device.location,
      kind: DevicesMapper.KIND_FROM_DB[device.kind],
      online: device.online,
      statusChangedAt: device.statusChangedAt,
      lastSeenAt: device.lastSeenAt,
      telemetryIntervalMs: device.telemetryIntervalMs,
      latest: device.latest.flatMap((row) =>
        isMetric(row.metric) ? [{ metric: row.metric, value: row.value, recordedAt: row.recordedAt }] : [],
      ),
      rules: device.rules.flatMap((rule) =>
        isMetric(rule.metric)
          ? [{ metric: rule.metric, min: rule.min, max: rule.max, hysteresis: rule.hysteresis }]
          : [],
      ),
      openAlerts: device._count.alerts,
    };
  }

  static toResponse(record: DeviceRecord): IDeviceResponse {
    return {
      id: record.id,
      tenant: record.tenant,
      name: record.name,
      location: record.location,
      kind: record.kind,
      online: record.online,
      statusChangedAt: record.statusChangedAt?.toISOString() ?? null,
      lastSeenAt: record.lastSeenAt?.toISOString() ?? null,
      telemetryIntervalMs: record.telemetryIntervalMs,
      latest: Object.fromEntries(
        record.latest.map((row) => [row.metric, { value: row.value, recordedAt: row.recordedAt.toISOString() }]),
      ),
      rules: record.rules,
      openAlerts: record.openAlerts,
    };
  }
}
