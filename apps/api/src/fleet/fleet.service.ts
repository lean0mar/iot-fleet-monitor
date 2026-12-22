import { Injectable } from '@nestjs/common';
import type { IFleetSummaryResponse } from '@fleet/contracts';
import { AlertsService } from '@api/alerts/alerts.service.js';
import { TtlCache } from '@api/common/utils/index.js';
import { DevicesService } from '@api/devices/devices.service.js';
import { TelemetryService } from '@api/telemetry/telemetry.service.js';
import {
  FLEET_SUMMARY_CACHE_KEY,
  FLEET_SUMMARY_CACHE_MAX_ENTRIES,
  FLEET_SUMMARY_CACHE_TTL_MS,
} from './constants/fleet.constants.js';

@Injectable()
export class FleetService {
  private readonly cache = new TtlCache<IFleetSummaryResponse>(
    FLEET_SUMMARY_CACHE_TTL_MS,
    FLEET_SUMMARY_CACHE_MAX_ENTRIES,
  );

  constructor(
    private readonly devicesService: DevicesService,
    private readonly alertsService: AlertsService,
    private readonly telemetryService: TelemetryService,
  ) {}

  async summary(now = Date.now()): Promise<IFleetSummaryResponse> {
    const cached = this.cache.get(FLEET_SUMMARY_CACHE_KEY, now);
    if (cached) return cached;
    const summary = await this.countSummary(now);
    this.cache.set(FLEET_SUMMARY_CACHE_KEY, summary, now);
    return summary;
  }

  private async countSummary(now: number): Promise<IFleetSummaryResponse> {
    const [presence, openAlerts, resolvedAlerts, readingsLastMinute] = await Promise.all([
      this.devicesService.countByPresence(),
      this.alertsService.countOpen(),
      this.alertsService.countResolved(),
      this.telemetryService.countLastMinute(now),
    ]);
    return { devices: presence.total, online: presence.online, openAlerts, resolvedAlerts, readingsLastMinute };
  }
}
