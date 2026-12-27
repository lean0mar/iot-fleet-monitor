import { Injectable } from '@nestjs/common';
import type { IFleetSummaryResponse } from '@fleet/contracts';
import { AlertsService } from '@api/alerts/alerts.service.js';
import { TtlCache } from '@api/common/utils/index.js';
import { DevicesService } from '@api/devices/devices.service.js';
import { TelemetryService } from '@api/telemetry/telemetry.service.js';
import {
  READING_RATE_CACHE_KEY,
  READING_RATE_CACHE_MAX_ENTRIES,
  READING_RATE_CACHE_TTL_MS,
} from './constants/fleet.constants.js';

@Injectable()
export class FleetService {
  private readonly readingRate = new TtlCache<number>(READING_RATE_CACHE_TTL_MS, READING_RATE_CACHE_MAX_ENTRIES);

  constructor(
    private readonly devicesService: DevicesService,
    private readonly alertsService: AlertsService,
    private readonly telemetryService: TelemetryService,
  ) {}

  async summary(now = Date.now()): Promise<IFleetSummaryResponse> {
    const [presence, openAlerts, resolvedAlerts, readingsLastMinute] = await Promise.all([
      this.devicesService.countByPresence(),
      this.alertsService.countOpen(),
      this.alertsService.countResolved(),
      this.countReadingsLastMinute(now),
    ]);
    return { devices: presence.total, online: presence.online, openAlerts, resolvedAlerts, readingsLastMinute };
  }

  private async countReadingsLastMinute(now: number): Promise<number> {
    const cached = this.readingRate.get(READING_RATE_CACHE_KEY, now);
    if (cached !== undefined) return cached;
    const readings = await this.telemetryService.countLastMinute(now);
    this.readingRate.set(READING_RATE_CACHE_KEY, readings, now);
    return readings;
  }
}
