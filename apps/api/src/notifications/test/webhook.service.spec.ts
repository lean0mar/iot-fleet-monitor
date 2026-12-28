import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { UnrecoverableError } from 'bullmq';
import { vi, type Mock } from 'vitest';
import { WebhookService } from '../services/index.js';
import { buildWebhookMessage } from '../utils/notifications.utils.js';
import { OPEN_ALERT } from './alert.fixture.js';

const URL = 'https://chat.example.com/hooks/secret-token';
const MESSAGE = buildWebhookMessage('n-1', { event: 'alert-opened', alert: OPEN_ALERT });

const createService = async (url: string | undefined): Promise<WebhookService> => {
  const moduleRef = await Test.createTestingModule({
    providers: [WebhookService, { provide: ConfigService, useValue: { get: () => url } }],
  }).compile();
  return moduleRef.get(WebhookService);
};

const failureOf = async (service: WebhookService): Promise<Error> => {
  try {
    await service.send(MESSAGE);
  } catch (error) {
    if (error instanceof Error) return error;
  }
  throw new Error('The webhook accepted the message');
};

describe('WebhookService', () => {
  let fetchMock: Mock;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('posts the message as JSON', async () => {
    const service = await createService(URL);

    await service.send(MESSAGE);

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(URL);
    expect(init).toMatchObject({ method: 'POST', headers: { 'Content-Type': 'application/json' }, redirect: 'manual' });
    expect(JSON.parse(init.body)).toEqual(MESSAGE);
  });

  it.each([408, 425, 429, 500, 503])('asks to try again when the webhook answers %i', async (status) => {
    fetchMock.mockResolvedValue(new Response(null, { status }));

    const error = await failureOf(await createService(URL));

    expect(error).not.toBeInstanceOf(UnrecoverableError);
    expect(error.message).toBe(`the webhook answered ${status}`);
  });

  it.each([301, 400, 401, 404, 410])('gives up when the webhook answers %i', async (status) => {
    fetchMock.mockResolvedValue(new Response(null, { status }));

    expect(await failureOf(await createService(URL))).toBeInstanceOf(UnrecoverableError);
  });

  it('asks to try again when the webhook is unreachable, without telling its address', async () => {
    fetchMock.mockRejectedValue(new TypeError(`fetch failed: ${URL}`));

    const error = await failureOf(await createService(URL));

    expect(error).not.toBeInstanceOf(UnrecoverableError);
    expect(`${error.message} ${error.stack} ${String(error.cause)}`).not.toContain('secret-token');
  });

  it.each([undefined, ''])('is off when the address is %j', async (url) => {
    const service = await createService(url);

    expect(service.isEnabled).toBe(false);
    expect(await failureOf(service)).toBeInstanceOf(UnrecoverableError);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
