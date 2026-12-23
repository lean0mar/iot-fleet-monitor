import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import { AlertsService } from '@api/alerts/alerts.service.js';
import { DevicesService } from '@api/devices/devices.service.js';
import { TelemetryService } from '@api/telemetry/telemetry.service.js';
import { FLEET_SUMMARY_CACHE_TTL_MS } from '../constants/fleet.constants.js';
import { FleetService } from '../fleet.service.js';

const NOW = 1_765_800_000_000;

describe('FleetService', () => {
  let countByPresence: Mock;
  let service: FleetService;

  beforeEach(async () => {
    countByPresence = vi.fn().mockResolvedValue({ total: 8, online: 7 });
    const moduleRef = await Test.createTestingModule({
      providers: [
        FleetService,
        { provide: DevicesService, useValue: { countByPresence } },
        {
          provide: AlertsService,
          useValue: { countOpen: vi.fn().mockResolvedValue(1), countResolved: vi.fn().mockResolvedValue(4) },
        },
        { provide: TelemetryService, useValue: { countLastMinute: vi.fn().mockResolvedValue(420) } },
      ],
    }).compile();
    service = moduleRef.get(FleetService);
  });

  it('combines the counters of devices, alerts and telemetry', async () => {
    await expect(service.summary(NOW)).resolves.toEqual({
      devices: 8,
      online: 7,
      openAlerts: 1,
      resolvedAlerts: 4,
      readingsLastMinute: 420,
    });
  });

  it('serves the cached summary inside the ttl and counts again once it expires', async () => {
    await service.summary(NOW);
    await service.summary(NOW + FLEET_SUMMARY_CACHE_TTL_MS - 1);
    expect(countByPresence).toHaveBeenCalledTimes(1);

    await service.summary(NOW + FLEET_SUMMARY_CACHE_TTL_MS);
    expect(countByPresence).toHaveBeenCalledTimes(2);
  });
});
