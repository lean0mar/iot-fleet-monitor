import { HttpStatus, Injectable } from '@nestjs/common';
import { MqttStatusService } from '@api/mqtt/services/mqtt-status.service.js';
import { TelemetryQueueHealthService } from '@api/telemetry/services/index.js';
import { withTimeout } from '@api/common/utils/index.js';
import { HEALTH_CHECK_TIMEOUT_MS, HEALTH_STATUS } from './constants/health.constants.js';
import type { IHealthCheckResult } from './interfaces/health-report.interface.js';
import { HealthRepository } from './repository/health.repository.js';

@Injectable()
export class HealthService {
  constructor(
    private readonly healthRepository: HealthRepository,
    private readonly telemetryQueueHealthService: TelemetryQueueHealthService,
    private readonly mqttStatusService: MqttStatusService,
  ) {}

  async check(): Promise<IHealthCheckResult> {
    const [database, redis] = await Promise.all([
      withTimeout(this.isDatabaseUp(), HEALTH_CHECK_TIMEOUT_MS, false),
      withTimeout(this.telemetryQueueHealthService.isUp(), HEALTH_CHECK_TIMEOUT_MS, false),
    ]);
    const mqtt = this.mqttStatusService.current;
    const healthy = database && redis && this.mqttStatusService.isConnected;
    return {
      httpStatus: healthy ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE,
      report: { status: healthy ? HEALTH_STATUS.Ok : HEALTH_STATUS.Degraded, checks: { database, redis, mqtt } },
    };
  }

  private async isDatabaseUp(): Promise<boolean> {
    try {
      await this.healthRepository.pingDatabase();
      return true;
    } catch {
      return false;
    }
  }
}
