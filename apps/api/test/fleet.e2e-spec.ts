import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { vi } from 'vitest';
import { FleetController } from '@api/fleet/fleet.controller.js';
import { FleetService } from '@api/fleet/fleet.service.js';
import { createE2eApp } from './utils/create-e2e-app.js';

const SUMMARY = { devices: 8, online: 7, openAlerts: 1, resolvedAlerts: 4, readingsLastMinute: 420 };

describe('FleetController (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    app = await createE2eApp(FleetController, [
      { provide: FleetService, useValue: { summary: vi.fn().mockResolvedValue(SUMMARY) } },
    ]);
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/fleet/summary returns the counters', async () => {
    const response = await request(app.getHttpServer()).get('/api/fleet/summary').expect(200);

    expect(response.body).toEqual(SUMMARY);
  });
});
