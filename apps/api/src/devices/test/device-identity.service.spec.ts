import { Test } from '@nestjs/testing';
import { DEMO_TENANT } from '@fleet/contracts';
import { vi, type Mock } from 'vitest';
import { DEVICE_IDENTITY_CACHE_TTL_MS, DEVICE_IDENTITY_NEGATIVE_CACHE_TTL_MS } from '../constants/devices.constants.js';
import { DevicesRepository } from '../repository/devices.repository.js';
import { DeviceIdentityService } from '../services/index.js';

const NOW = 1_765_800_000_000;
const DEVICE_ID = 'cold-room-01';

describe('DeviceIdentityService', () => {
  let findIdentity: Mock;
  let service: DeviceIdentityService;

  beforeEach(async () => {
    findIdentity = vi.fn().mockResolvedValue({ id: DEVICE_ID, tenant: DEMO_TENANT });
    const moduleRef = await Test.createTestingModule({
      providers: [DeviceIdentityService, { provide: DevicesRepository, useValue: { findIdentity } }],
    }).compile();
    service = moduleRef.get(DeviceIdentityService);
  });

  it('accepts a device of the tenant and rejects it for another tenant', async () => {
    await expect(service.isProvisioned(DEMO_TENANT, DEVICE_ID, NOW)).resolves.toBe(true);
    await expect(service.isProvisioned('other', DEVICE_ID, NOW)).resolves.toBe(false);
    expect(findIdentity).toHaveBeenCalledTimes(1);
  });

  it('keeps a known device for the positive ttl', async () => {
    await service.isProvisioned(DEMO_TENANT, DEVICE_ID, NOW);
    await service.isProvisioned(DEMO_TENANT, DEVICE_ID, NOW + DEVICE_IDENTITY_CACHE_TTL_MS - 1);
    expect(findIdentity).toHaveBeenCalledTimes(1);

    await service.isProvisioned(DEMO_TENANT, DEVICE_ID, NOW + DEVICE_IDENTITY_CACHE_TTL_MS);
    expect(findIdentity).toHaveBeenCalledTimes(2);
  });

  it('keeps an unknown device only for the negative ttl', async () => {
    findIdentity.mockResolvedValueOnce(null);

    await expect(service.isProvisioned(DEMO_TENANT, DEVICE_ID, NOW)).resolves.toBe(false);
    await expect(
      service.isProvisioned(DEMO_TENANT, DEVICE_ID, NOW + DEVICE_IDENTITY_NEGATIVE_CACHE_TTL_MS - 1),
    ).resolves.toBe(false);
    expect(findIdentity).toHaveBeenCalledTimes(1);

    await expect(
      service.isProvisioned(DEMO_TENANT, DEVICE_ID, NOW + DEVICE_IDENTITY_NEGATIVE_CACHE_TTL_MS),
    ).resolves.toBe(true);
    expect(findIdentity).toHaveBeenCalledTimes(2);
  });
});
