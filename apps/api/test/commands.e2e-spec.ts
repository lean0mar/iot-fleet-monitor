import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { vi, type Mock } from 'vitest';
import { COMMAND_NAMES } from '@fleet/contracts';
import { CommandsController } from '@api/commands/controllers/index.js';
import { CommandsService } from '@api/commands/commands.service.js';
import { COMMANDS_ERRORS } from '@api/commands/constants/commands.constants.js';
import { COMMON_ERRORS } from '@api/common/constants/index.js';
import { AppException } from '@api/common/exceptions/app.exception.js';
import { SESSION_COOKIE } from '@api/sessions/constants/sessions.constants.js';
import { SessionsService } from '@api/sessions/sessions.service.js';
import { createE2eApp } from './utils/create-e2e-app.js';

const ROUTE = '/api/devices/cold-room-03/commands';
const COOKIE = `${SESSION_COOKIE}=secret-token`;
const COMMAND = { id: 'c-1', deviceId: 'cold-room-03', name: COMMAND_NAMES.Reboot, status: 'pending' };

describe('CommandsController (e2e)', () => {
  let app: INestApplication;
  let send: Mock;
  let findRecent: Mock;
  let findSession: Mock;

  beforeEach(async () => {
    send = vi.fn().mockResolvedValue(COMMAND);
    findSession = vi.fn().mockResolvedValue({ username: 'demo', expiresAt: '' });
    findRecent = vi.fn().mockResolvedValue([COMMAND]);
    app = await createE2eApp(CommandsController, [
      { provide: CommandsService, useValue: { send, findRecent } },
      { provide: SessionsService, useValue: { find: findSession } },
    ]);
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET lists the last commands of the device', async () => {
    const response = await request(app.getHttpServer()).get(ROUTE).expect(200);

    expect(response.body).toEqual([COMMAND]);
    expect(findRecent).toHaveBeenCalledWith('cold-room-03');
  });

  it('POST accepts a command and answers it as pending', async () => {
    const response = await request(app.getHttpServer())
      .post(ROUTE)
      .set('Cookie', COOKIE)
      .send({ name: COMMAND_NAMES.Reboot })
      .expect(202);

    expect(response.body).toEqual(COMMAND);
    expect(send).toHaveBeenCalledWith('cold-room-03', { name: COMMAND_NAMES.Reboot }, 'demo');
    expect(findSession).toHaveBeenCalledWith('secret-token');
  });

  it.each([1_000, 60_000])('POST accepts an interval of %i ms', async (intervalMs) => {
    await request(app.getHttpServer())
      .post(ROUTE)
      .set('Cookie', COOKIE)
      .send({ name: COMMAND_NAMES.SetInterval, intervalMs })
      .expect(202);
  });

  it.each([
    ['an unknown command', { name: 'self-destruct' }],
    ['no interval', { name: COMMAND_NAMES.SetInterval }],
    ['an interval below the minimum', { name: COMMAND_NAMES.SetInterval, intervalMs: 999 }],
    ['an interval above the maximum', { name: COMMAND_NAMES.SetInterval, intervalMs: 60_001 }],
    ['an unknown property', { name: COMMAND_NAMES.Reboot, force: true }],
  ])('POST answers 400 for %s', async (_label, body) => {
    const response = await request(app.getHttpServer()).post(ROUTE).set('Cookie', COOKIE).send(body).expect(400);

    expect(response.body.code).toBe(COMMON_ERRORS.VALIDATION.code);
    expect(send).not.toHaveBeenCalled();
  });

  it('POST answers 401 without a session and never reaches the device', async () => {
    findSession.mockResolvedValue(null);

    const response = await request(app.getHttpServer()).post(ROUTE).send({ name: COMMAND_NAMES.Reboot }).expect(401);

    expect(response.body).toMatchObject({ statusCode: 401, code: 'SESSION_REQUIRED' });
    expect(send).not.toHaveBeenCalled();
  });

  it('GET lists the commands without a session', async () => {
    findSession.mockResolvedValue(null);

    await request(app.getHttpServer()).get(ROUTE).expect(200);
    expect(findSession).not.toHaveBeenCalled();
  });

  it('POST answers 409 with a stable code when the device is offline', async () => {
    send.mockRejectedValueOnce(new AppException(COMMANDS_ERRORS.DEVICE_OFFLINE));

    const response = await request(app.getHttpServer())
      .post(ROUTE)
      .set('Cookie', COOKIE)
      .send({ name: COMMAND_NAMES.Reboot })
      .expect(409);

    expect(response.body).toMatchObject({ statusCode: 409, code: 'DEVICE_OFFLINE' });
  });
});
