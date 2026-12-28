import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { vi, type Mock } from 'vitest';
import {
  LOGIN_ATTEMPTS_LIMIT,
  LOGIN_ATTEMPTS_WINDOW_SECONDS,
  SESSION_TTL_SECONDS,
  SESSIONS_ERRORS,
} from '../constants/sessions.constants.js';
import { SessionsRepository } from '../repository/sessions.repository.js';
import { SessionsService } from '../sessions.service.js';
import { hashSessionToken } from '../utils/sessions.utils.js';

const CONFIG: Record<string, unknown> = {
  DEMO_USERNAME: 'demo',
  DEMO_PASSWORD: 'right-password',
  SESSION_COOKIE_SECURE: false,
};
const RIGHT = { username: 'demo', password: 'right-password' };
const CLIENT = '10.0.0.1';
const NOW = 1_766_900_000_000;

describe('SessionsService', () => {
  let repository: Record<'save' | 'find' | 'delete' | 'countAttempt' | 'clearAttempts', Mock>;
  let logged: Mock;
  let service: SessionsService;

  beforeEach(async () => {
    logged = vi.fn();
    vi.spyOn(Logger.prototype, 'log').mockImplementation(logged);
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(logged);
    repository = {
      save: vi.fn().mockResolvedValue(undefined),
      find: vi.fn().mockResolvedValue(null),
      delete: vi.fn().mockResolvedValue(undefined),
      countAttempt: vi.fn().mockResolvedValue(1),
      clearAttempts: vi.fn().mockResolvedValue(undefined),
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        SessionsService,
        { provide: SessionsRepository, useValue: repository },
        { provide: ConfigService, useValue: { getOrThrow: (key: string) => CONFIG[key] } },
      ],
    }).compile();
    service = moduleRef.get(SessionsService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens a session that expires, storing only the hash of its token', async () => {
    const { token, session } = await service.open(RIGHT, CLIENT, NOW);

    expect(session).toEqual({
      username: 'demo',
      expiresAt: new Date(NOW + SESSION_TTL_SECONDS * 1_000).toISOString(),
    });
    expect(repository.save).toHaveBeenCalledWith(hashSessionToken(token), session, SESSION_TTL_SECONDS);
    expect(JSON.stringify(repository.save.mock.calls)).not.toContain(token);
    expect(repository.clearAttempts).toHaveBeenCalledWith(CLIENT);
  });

  it('gives every session a different token', async () => {
    const first = await service.open(RIGHT, CLIENT);
    const second = await service.open(RIGHT, CLIENT);

    expect(first.token).not.toBe(second.token);
  });

  it.each([
    ['the user', { ...RIGHT, username: 'admin' }],
    ['the password', { ...RIGHT, password: 'wrong-password' }],
  ])('answers the same error when %s is wrong, and logs no credentials', async (_label, credentials) => {
    await expect(service.open(credentials, CLIENT)).rejects.toMatchObject({
      code: SESSIONS_ERRORS.INVALID_CREDENTIALS.code,
    });
    expect(repository.save).not.toHaveBeenCalled();
    expect(repository.clearAttempts).not.toHaveBeenCalled();
    expect(JSON.stringify(logged.mock.calls)).not.toMatch(/admin|password/);
  });

  it('blocks a client after too many attempts, even with the right password', async () => {
    repository.countAttempt.mockResolvedValue(LOGIN_ATTEMPTS_LIMIT + 1);

    await expect(service.open(RIGHT, CLIENT)).rejects.toMatchObject({
      code: SESSIONS_ERRORS.TOO_MANY_ATTEMPTS.code,
    });
    expect(repository.countAttempt).toHaveBeenCalledWith(CLIENT, LOGIN_ATTEMPTS_WINDOW_SECONDS);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('finds and closes a session by the hash of its token', async () => {
    const session = { username: 'demo', expiresAt: new Date(NOW).toISOString() };
    repository.find.mockResolvedValue(session);

    await expect(service.find('token')).resolves.toEqual(session);
    await service.close('token');

    expect(repository.find).toHaveBeenCalledWith(hashSessionToken('token'));
    expect(repository.delete).toHaveBeenCalledWith(hashSessionToken('token'));
  });

  it('does not ask the store when there is no token', async () => {
    await expect(service.find(null)).resolves.toBeNull();
    await service.close(null);

    expect(repository.find).not.toHaveBeenCalled();
    expect(repository.delete).not.toHaveBeenCalled();
  });
});
