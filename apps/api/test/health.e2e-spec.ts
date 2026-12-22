import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { vi, type Mock } from 'vitest';
import { HealthController } from '@api/health/health.controller.js';
import { HealthService } from '@api/health/health.service.js';
import { createE2eApp } from './utils/create-e2e-app.js';

const HEALTHY = { status: 'ok', checks: { database: true, redis: true, mqtt: 'connected' } };
const DEGRADED = { status: 'degraded', checks: { database: true, redis: false, mqtt: 'connected' } };

describe('HealthController (e2e)', () => {
  let app: INestApplication;
  let check: Mock;

  beforeEach(async () => {
    check = vi.fn();
    app = await createE2eApp(HealthController, [{ provide: HealthService, useValue: { check } }]);
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/health answers 200 when every dependency is up', async () => {
    check.mockResolvedValueOnce({ httpStatus: 200, report: HEALTHY });

    const response = await request(app.getHttpServer()).get('/api/health').expect(200);

    expect(response.body).toEqual(HEALTHY);
  });

  it('GET /api/health answers 503 when a dependency is down', async () => {
    check.mockResolvedValueOnce({ httpStatus: 503, report: DEGRADED });

    const response = await request(app.getHttpServer()).get('/api/health').expect(503);

    expect(response.body).toEqual(DEGRADED);
  });

  it('GET /api/health answers 500 with a correlationId when the check throws', async () => {
    check.mockRejectedValueOnce(new Error('unexpected'));

    const response = await request(app.getHttpServer()).get('/api/health').expect(500);

    expect(response.body).toEqual({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'Unexpected error',
      correlationId: expect.any(String),
    });
  });
});
