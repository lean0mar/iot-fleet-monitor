import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { vi, type Mock } from 'vitest';
import { AlertsController } from '@api/alerts/alerts.controller.js';
import { AlertsService } from '@api/alerts/alerts.service.js';
import { COMMON_ERRORS } from '@api/common/constants/index.js';
import { createE2eApp } from './utils/create-e2e-app.js';

const PAGE = { items: [], total: 0, page: 1, limit: 20, totalPages: 0 };

describe('AlertsController (e2e)', () => {
  let app: INestApplication;
  let findMany: Mock;

  beforeEach(async () => {
    findMany = vi.fn().mockResolvedValue(PAGE);
    app = await createE2eApp(AlertsController, [{ provide: AlertsService, useValue: { findMany } }]);
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/alerts uses the open status and the default page', async () => {
    const response = await request(app.getHttpServer()).get('/api/alerts').expect(200);

    expect(response.body).toEqual(PAGE);
    expect(findMany).toHaveBeenCalledWith({ status: 'open', deviceId: undefined }, { page: 1, limit: 20 });
  });

  it('GET /api/alerts forwards the filters and the page', async () => {
    await request(app.getHttpServer())
      .get('/api/alerts?status=closed&page=3&limit=50&deviceId=cold-room-02')
      .expect(200);

    expect(findMany).toHaveBeenCalledWith({ status: 'closed', deviceId: 'cold-room-02' }, { page: 3, limit: 50 });
  });

  it.each([
    ['an unknown status', 'status=pending', 'status must be one of the following values'],
    ['a limit above the maximum', 'limit=101', 'limit must not be greater than 100'],
    ['a page below one', 'page=0', 'page must not be less than 1'],
    ['an unknown query parameter', 'sort=asc', 'property sort should not exist'],
  ])('GET /api/alerts rejects %s with 400', async (_label, query, constraint) => {
    const response = await request(app.getHttpServer()).get(`/api/alerts?${query}`).expect(400);

    expect(response.body).toEqual({
      statusCode: 400,
      code: COMMON_ERRORS.VALIDATION.code,
      message: expect.stringContaining(constraint),
      correlationId: expect.any(String),
    });
    expect(findMany).not.toHaveBeenCalled();
  });

  it.each([
    ['invalid characters', 'BAD!'],
    ['uppercase letters', 'Cold_Room'],
  ])('GET /api/alerts answers INVALID_DEVICE_ID for a device id with %s', async (_label, deviceId) => {
    const response = await request(app.getHttpServer()).get('/api/alerts').query({ deviceId }).expect(400);

    expect(response.body).toEqual({
      statusCode: 400,
      code: COMMON_ERRORS.INVALID_DEVICE_ID.code,
      message: COMMON_ERRORS.INVALID_DEVICE_ID.message,
      correlationId: expect.any(String),
    });
    expect(findMany).not.toHaveBeenCalled();
  });
});
