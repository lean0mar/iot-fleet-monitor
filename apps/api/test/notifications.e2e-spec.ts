import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { vi, type Mock } from 'vitest';
import { NotificationsController } from '@api/notifications/notifications.controller.js';
import { NotificationsService } from '@api/notifications/notifications.service.js';
import { SESSION_COOKIE } from '@api/sessions/constants/sessions.constants.js';
import { SessionsService } from '@api/sessions/sessions.service.js';
import { createE2eApp } from './utils/create-e2e-app.js';

const ROUTE = '/api/notifications/failed';
const COOKIE = `${SESSION_COOKIE}=secret-token`;
const FAILED = { id: 'n-1', event: 'alert-opened', reason: 'the webhook answered 503' };

describe('NotificationsController (e2e)', () => {
  let app: INestApplication;
  let findSession: Mock;
  let service: Record<'findFailed' | 'retryFailed', Mock>;

  beforeEach(async () => {
    findSession = vi.fn().mockResolvedValue({ username: 'demo', expiresAt: '' });
    service = {
      findFailed: vi.fn().mockResolvedValue([FAILED]),
      retryFailed: vi.fn().mockResolvedValue({ retried: 1 }),
    };
    app = await createE2eApp(NotificationsController, [
      { provide: NotificationsService, useValue: service },
      { provide: SessionsService, useValue: { find: findSession } },
    ]);
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET lists the failed notifications', async () => {
    const response = await request(app.getHttpServer()).get(ROUTE).set('Cookie', COOKIE).expect(200);

    expect(response.body).toEqual([FAILED]);
  });

  it('POST sends them again', async () => {
    const response = await request(app.getHttpServer()).post(`${ROUTE}/retry`).set('Cookie', COOKIE).expect(202);

    expect(response.body).toEqual({ retried: 1 });
  });

  it('asks for a session on both routes', async () => {
    findSession.mockResolvedValue(null);

    await request(app.getHttpServer()).get(ROUTE).expect(401);
    await request(app.getHttpServer()).post(`${ROUTE}/retry`).expect(401);
    expect(service.findFailed).not.toHaveBeenCalled();
    expect(service.retryFailed).not.toHaveBeenCalled();
  });
});
