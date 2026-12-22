import type { HttpStatus } from '@nestjs/common';
import type { MqttConnectionStatus } from '@api/mqtt/types/mqtt.types.js';
import type { HealthStatus } from '../types/health.types.js';

export interface IHealthChecks {
  database: boolean;
  redis: boolean;
  mqtt: MqttConnectionStatus;
}

export interface IHealthReport {
  status: HealthStatus;
  checks: IHealthChecks;
}

export interface IHealthCheckResult {
  httpStatus: HttpStatus;
  report: IHealthReport;
}
