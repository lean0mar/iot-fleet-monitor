import { HttpStatus } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import { MQTT_STATUS } from '@api/mqtt/constants/mqtt.constants.js';
import type { MqttConnectionStatus } from '@api/mqtt/types/mqtt.types.js';
import { MqttStatusService } from '@api/mqtt/services/mqtt-status.service.js';
import { TelemetryQueueHealthService } from '@api/telemetry/services/index.js';
import { HEALTH_CHECK_TIMEOUT_MS, HEALTH_STATUS } from '../constants/health.constants.js';
import { HealthService } from '../health.service.js';
import { HealthRepository } from '../repository/health.repository.js';

describe('HealthService', () => {
  let pingDatabase: Mock;
  let isQueueUp: Mock<() => Promise<boolean>>;
  let mqttStatus: { current: MqttConnectionStatus; isConnected: boolean };
  let service: HealthService;

  beforeEach(async () => {
    pingDatabase = vi.fn().mockResolvedValue(undefined);
    isQueueUp = vi.fn<() => Promise<boolean>>().mockResolvedValue(true);
    mqttStatus = { current: MQTT_STATUS.Connected, isConnected: true };
    const moduleRef = await Test.createTestingModule({
      providers: [
        HealthService,
        { provide: HealthRepository, useValue: { pingDatabase } },
        { provide: TelemetryQueueHealthService, useValue: { isUp: isQueueUp } },
        { provide: MqttStatusService, useValue: mqttStatus },
      ],
    }).compile();
    service = moduleRef.get(HealthService);
  });

  it('answers 200 with an ok report when every dependency is up', async () => {
    await expect(service.check()).resolves.toEqual({
      httpStatus: HttpStatus.OK,
      report: { status: HEALTH_STATUS.Ok, checks: { database: true, redis: true, mqtt: MQTT_STATUS.Connected } },
    });
  });

  it('answers 503 when the database ping fails', async () => {
    pingDatabase.mockRejectedValue(new Error('connection refused'));

    const result = await service.check();

    expect(result.httpStatus).toBe(HttpStatus.SERVICE_UNAVAILABLE);
    expect(result.report).toMatchObject({ status: HEALTH_STATUS.Degraded, checks: { database: false } });
  });

  it('answers 503 instead of hanging when the telemetry queue check never settles', async () => {
    vi.useFakeTimers();
    isQueueUp.mockReturnValue(new Promise(() => undefined));

    const pending = service.check();
    await vi.advanceTimersByTimeAsync(HEALTH_CHECK_TIMEOUT_MS);
    const result = await pending;
    vi.useRealTimers();

    expect(result.httpStatus).toBe(HttpStatus.SERVICE_UNAVAILABLE);
    expect(result.report.checks).toMatchObject({ database: true, redis: false });
  });

  it('answers 503 when the telemetry queue reports Redis down', async () => {
    isQueueUp.mockResolvedValue(false);

    const result = await service.check();

    expect(result.httpStatus).toBe(HttpStatus.SERVICE_UNAVAILABLE);
    expect(result.report.checks.redis).toBe(false);
  });

  it('answers 503 when the MQTT consumer is disconnected', async () => {
    mqttStatus.current = MQTT_STATUS.Disconnected;
    mqttStatus.isConnected = false;

    const result = await service.check();

    expect(result).toMatchObject({
      httpStatus: HttpStatus.SERVICE_UNAVAILABLE,
      report: { status: HEALTH_STATUS.Degraded, checks: { mqtt: MQTT_STATUS.Disconnected } },
    });
  });
});
