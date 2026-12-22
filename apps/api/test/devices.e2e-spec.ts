import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { vi, type Mock } from 'vitest';
import { COMMON_ERRORS } from '@api/common/constants/index.js';
import { AppException } from '@api/common/exceptions/app.exception.js';
import { DEVICES_ERRORS } from '@api/devices/constants/devices.constants.js';
import { DevicesController } from '@api/devices/controllers/devices.controller.js';
import { DevicesService } from '@api/devices/devices.service.js';
import { createE2eApp } from './utils/create-e2e-app.js';

const DEVICE = { id: 'cold-room-01', name: 'Cold room 1' };

describe('DevicesController (e2e)', () => {
  let app: INestApplication;
  let findAll: Mock;
  let findOne: Mock;

  beforeEach(async () => {
    findAll = vi.fn().mockResolvedValue([DEVICE]);
    findOne = vi.fn().mockResolvedValue(DEVICE);
    app = await createE2eApp(DevicesController, [{ provide: DevicesService, useValue: { findAll, findOne } }]);
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/devices lists the fleet', async () => {
    const response = await request(app.getHttpServer()).get('/api/devices').expect(200);

    expect(response.body).toEqual([DEVICE]);
  });

  it('GET /api/devices/:id returns one device', async () => {
    await request(app.getHttpServer()).get('/api/devices/cold-room-01').expect(200);

    expect(findOne).toHaveBeenCalledWith('cold-room-01');
  });

  it('GET /api/devices/:id answers 404 with the stable error code', async () => {
    findOne.mockRejectedValueOnce(new AppException(DEVICES_ERRORS.NOT_FOUND));

    const response = await request(app.getHttpServer()).get('/api/devices/nope').expect(404);

    expect(response.body).toEqual({
      statusCode: 404,
      code: 'DEVICE_NOT_FOUND',
      message: 'Device not found',
      correlationId: expect.any(String),
    });
  });

  it('GET /api/devices/:id answers 400 with the house error shape for an invalid id', async () => {
    const response = await request(app.getHttpServer()).get('/api/devices/Cold_Room').expect(400);

    expect(response.body).toEqual({
      statusCode: 400,
      code: COMMON_ERRORS.INVALID_DEVICE_ID.code,
      message: COMMON_ERRORS.INVALID_DEVICE_ID.message,
      correlationId: expect.any(String),
    });
    expect(findOne).not.toHaveBeenCalled();
  });

  it('GET /api/devices answers 500 without leaking the error', async () => {
    findAll.mockRejectedValueOnce(new Error('connection refused'));

    const response = await request(app.getHttpServer()).get('/api/devices').expect(500);

    expect(response.body).toEqual({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'Unexpected error',
      correlationId: expect.any(String),
    });
  });
});
