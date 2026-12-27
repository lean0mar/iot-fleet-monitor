import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import { DEMO_TENANT, DEVICE_KINDS } from '@fleet/contracts';
import { AppException } from '@api/common/exceptions/app.exception.js';
import { DevicesService } from '../devices.service.js';
import { DevicesRepository } from '../repository/devices.repository.js';
import type { DeviceRecord } from '../types/devices.types.js';

const RECORDED_AT = new Date('2026-12-15T10:00:00.000Z');

const DEVICE: DeviceRecord = {
  id: 'cold-room-01',
  tenant: DEMO_TENANT,
  name: 'Cold room 1',
  location: 'Warehouse A',
  kind: DEVICE_KINDS.ColdRoom,
  online: true,
  statusChangedAt: RECORDED_AT,
  lastSeenAt: null,
  telemetryIntervalMs: 2_000,
  latest: [{ metric: 'temperature', value: 4.2, recordedAt: RECORDED_AT }],
  rules: [{ metric: 'temperature', min: 2, max: 8, hysteresis: 0.5 }],
  openAlerts: 0,
};

describe('DevicesService', () => {
  let repository: Record<'findAll' | 'findById' | 'findIdentity' | 'countByPresence', Mock>;
  let service: DevicesService;

  beforeEach(async () => {
    repository = {
      findAll: vi.fn().mockResolvedValue([DEVICE]),
      findById: vi.fn().mockResolvedValue(DEVICE),
      findIdentity: vi.fn().mockResolvedValue({ id: DEVICE.id, tenant: DEMO_TENANT }),
      countByPresence: vi.fn().mockResolvedValue({ total: 8, online: 7 }),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [DevicesService, { provide: DevicesRepository, useValue: repository }],
    }).compile();
    service = moduleRef.get(DevicesService);
  });

  it('lists the devices of the tenant as responses', async () => {
    const devices = await service.findAll();

    expect(repository.findAll).toHaveBeenCalledWith(DEMO_TENANT);
    expect(devices[0]).toMatchObject({
      id: 'cold-room-01',
      statusChangedAt: RECORDED_AT.toISOString(),
      lastSeenAt: null,
      latest: { temperature: { value: 4.2, recordedAt: RECORDED_AT.toISOString() } },
    });
  });

  it('returns one device', async () => {
    await expect(service.findOne('cold-room-01')).resolves.toMatchObject({ id: 'cold-room-01' });
  });

  it('throws DEVICE_NOT_FOUND for an unknown device', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(service.findOne('nope')).rejects.toMatchObject({ code: 'DEVICE_NOT_FOUND' });
  });

  it('asserts that a device exists', async () => {
    await expect(service.assertExists('cold-room-01')).resolves.toBeUndefined();
    repository.findIdentity.mockResolvedValue(null);
    await expect(service.assertExists('nope')).rejects.toBeInstanceOf(AppException);
  });

  it('counts the devices by presence', async () => {
    await expect(service.countByPresence()).resolves.toEqual({ total: 8, online: 7 });
  });
});
