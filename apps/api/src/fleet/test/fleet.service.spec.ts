import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import { AlertsService } from '@api/alerts/alerts.service.js';
import { DevicesService } from '@api/devices/devices.service.js';
import { TelemetryService } from '@api/telemetry/telemetry.service.js';
import { READING_RATE_CACHE_TTL_MS } from '../constants/fleet.constants.js';
import { FleetService } from '../fleet.service.js';

const NOW = 1_765_800_000_000;

describe('FleetService', () => {
  let countByPresence: Mock;
  let countOpen: Mock;
  let countLastMinute: Mock;
  let service: FleetService;

  beforeEach(async () => {
    countByPresence = vi.fn().mockResolvedValue({ total: 8, online: 7 });
    countOpen = vi.fn().mockResolvedValue(1);
    countLastMinute = vi.fn().mockResolvedValue(420);
    const moduleRef = await Test.createTestingModule({
      providers: [
        FleetService,
        { provide: DevicesService, useValue: { countByPresence } },
        {
          provide: AlertsService,
          useValue: { countOpen, countResolved: vi.fn().mockResolvedValue(4) },
        },
        { provide: TelemetryService, useValue: { countLastMinute } },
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

  it('shows a new alert and a device going offline right away', async () => {
    await service.summary(NOW);
    countOpen.mockResolvedValue(2);
    countByPresence.mockResolvedValue({ total: 8, online: 6 });

    await expect(service.summary(NOW + 1)).resolves.toMatchObject({ openAlerts: 2, online: 6 });
  });

  it('counts the readings of the last minute once per ttl', async () => {
    await service.summary(NOW);
    await service.summary(NOW + READING_RATE_CACHE_TTL_MS - 1);
    expect(countLastMinute).toHaveBeenCalledTimes(1);

    await service.summary(NOW + READING_RATE_CACHE_TTL_MS);
    expect(countLastMinute).toHaveBeenCalledTimes(2);
  });
});
