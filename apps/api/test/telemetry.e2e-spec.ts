import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { vi, type Mock } from 'vitest';
import { COMMON_ERRORS } from '@api/common/constants/index.js';
import { AppException } from '@api/common/exceptions/app.exception.js';
import { DEVICES_ERRORS } from '@api/devices/constants/devices.constants.js';
import { TelemetryController } from '@api/telemetry/controllers/index.js';
import { TelemetryService } from '@api/telemetry/telemetry.service.js';
import { createE2eApp } from './utils/create-e2e-app.js';

const FLEET_SERIES = { metric: 'temperature', window: '15m', bucketSeconds: 10, series: { 'cold-room-01': [] } };
const DEVICE_SERIES = { deviceId: 'cold-room-01', metric: 'humidity', window: '1h', bucketSeconds: 30, points: [] };

describe('TelemetryController (e2e)', () => {
  let app: INestApplication;
  let findFleetSeries: Mock;
  let findSeries: Mock;

  beforeEach(async () => {
    findFleetSeries = vi.fn().mockResolvedValue(FLEET_SERIES);
    findSeries = vi.fn().mockResolvedValue(DEVICE_SERIES);
    app = await createE2eApp(TelemetryController, [
      { provide: TelemetryService, useValue: { findFleetSeries, findSeries } },
    ]);
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/readings returns the series of the whole fleet', async () => {
    const response = await request(app.getHttpServer()).get('/api/readings?metric=temperature&window=15m').expect(200);

    expect(response.body).toEqual(FLEET_SERIES);
    expect(findFleetSeries).toHaveBeenCalledWith('temperature', '15m');
  });

  it.each([
    ['an unknown metric', 'metric=pressure&window=15m', 'metric must be one of the following values'],
    ['an unknown window', 'metric=temperature&window=7d', 'window must be one of the following values'],
    ['a missing metric', 'window=15m', 'metric must be one of the following values'],
  ])('GET /api/readings rejects %s with the catalog validation error', async (_label, query, constraint) => {
    const response = await request(app.getHttpServer()).get(`/api/readings?${query}`).expect(400);

    expect(response.body).toEqual({
      statusCode: 400,
      code: COMMON_ERRORS.VALIDATION.code,
      message: expect.stringContaining(constraint),
      correlationId: expect.any(String),
    });
  });

  it('GET /api/devices/:deviceId/readings returns the series of one device', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/devices/cold-room-01/readings?metric=humidity&window=1h')
      .expect(200);

    expect(response.body).toEqual(DEVICE_SERIES);
    expect(findSeries).toHaveBeenCalledWith('cold-room-01', 'humidity', '1h');
  });

  it('GET /api/devices/:deviceId/readings answers 404 for an unknown device', async () => {
    findSeries.mockRejectedValueOnce(new AppException(DEVICES_ERRORS.NOT_FOUND));

    const response = await request(app.getHttpServer())
      .get('/api/devices/nope/readings?metric=temperature&window=15m')
      .expect(404);

    expect(response.body.code).toBe('DEVICE_NOT_FOUND');
  });

  it('GET /api/devices/:deviceId/readings answers 400 for an invalid device id', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/devices/COLD-ROOM/readings?metric=temperature&window=15m')
      .expect(400);

    expect(response.body).toEqual({
      statusCode: 400,
      code: COMMON_ERRORS.INVALID_DEVICE_ID.code,
      message: COMMON_ERRORS.INVALID_DEVICE_ID.message,
      correlationId: expect.any(String),
    });
    expect(findSeries).not.toHaveBeenCalled();
  });
});
