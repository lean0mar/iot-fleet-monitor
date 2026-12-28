import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import { vi, type Mock } from 'vitest';
import { AppException } from '@api/common/exceptions/app.exception.js';
import { SESSION_COOKIE, SESSIONS_ERRORS } from '@api/sessions/constants/sessions.constants.js';
import { SessionsController } from '@api/sessions/sessions.controller.js';
import { SessionsService } from '@api/sessions/sessions.service.js';
import { createE2eApp } from './utils/create-e2e-app.js';

const SESSION = { username: 'demo', expiresAt: '2026-12-28T20:00:00.000Z' };
const CREDENTIALS = { username: 'demo', password: 'right-password' };

describe('SessionsController (e2e)', () => {
  let app: INestApplication;
  let service: Record<'open' | 'find' | 'close', Mock>;

  const start = async (isCookieSecure: boolean): Promise<void> => {
    app = await createE2eApp(SessionsController, [
      { provide: SessionsService, useValue: service },
      { provide: ConfigService, useValue: { getOrThrow: () => isCookieSecure } },
    ]);
  };

  beforeEach(async () => {
    service = {
      open: vi.fn().mockResolvedValue({ token: 'secret-token', session: SESSION }),
      find: vi.fn().mockResolvedValue(null),
      close: vi.fn().mockResolvedValue(undefined),
    };
    await start(false);
  });

  afterEach(async () => {
    await app.close();
  });

  it('POST signs in with a cookie that scripts and other sites cannot use', async () => {
    const response = await request(app.getHttpServer()).post('/api/session').send(CREDENTIALS).expect(200);

    expect(response.body).toEqual(SESSION);
    const [cookie] = response.headers['set-cookie'] ?? [];
    expect(cookie).toContain(`${SESSION_COOKIE}=secret-token`);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain('Path=/api');
    expect(cookie).toContain('Max-Age=28800');
    expect(cookie).not.toContain('Secure');
  });

  it('POST marks the cookie as secure when the stack is behind HTTPS', async () => {
    await app.close();
    await start(true);

    const response = await request(app.getHttpServer()).post('/api/session').send(CREDENTIALS).expect(200);

    expect(response.headers['set-cookie']?.[0]).toContain('Secure');
  });

  it('POST answers 401 without a cookie when the credentials are wrong', async () => {
    service.open.mockRejectedValue(new AppException(SESSIONS_ERRORS.INVALID_CREDENTIALS));

    const response = await request(app.getHttpServer()).post('/api/session').send(CREDENTIALS).expect(401);

    expect(response.body.code).toBe('INVALID_CREDENTIALS');
    expect(response.headers['set-cookie']).toBeUndefined();
  });

  it.each([
    ['no password', { username: 'demo' }],
    ['an empty user', { username: '', password: 'x' }],
    ['a password that is not text', { username: 'demo', password: { $gt: '' } }],
    ['a password that is too long', { username: 'demo', password: 'x'.repeat(129) }],
  ])('POST answers 400 for %s', async (_label, body) => {
    await request(app.getHttpServer()).post('/api/session').send(body).expect(400);

    expect(service.open).not.toHaveBeenCalled();
  });

  it('GET answers the session of the cookie, or an empty one', async () => {
    const empty = await request(app.getHttpServer()).get('/api/session').expect(200);
    expect(empty.body).toEqual({ username: null, expiresAt: null });

    service.find.mockResolvedValue(SESSION);
    const open = await request(app.getHttpServer())
      .get('/api/session')
      .set('Cookie', `other=1; ${SESSION_COOKIE}=secret-token`)
      .expect(200);
    expect(open.body).toEqual(SESSION);
    expect(service.find).toHaveBeenLastCalledWith('secret-token');
  });

  it('DELETE closes the session and clears the cookie', async () => {
    const response = await request(app.getHttpServer())
      .delete('/api/session')
      .set('Cookie', `${SESSION_COOKIE}=secret-token`)
      .expect(204);

    expect(service.close).toHaveBeenCalledWith('secret-token');
    expect(response.headers['set-cookie']?.[0]).toMatch(new RegExp(`^${SESSION_COOKIE}=;.*Expires=Thu, 01 Jan 1970`));
  });
});
