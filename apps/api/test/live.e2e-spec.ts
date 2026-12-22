import type { INestApplication } from '@nestjs/common';
import { LIVE_EVENTS, type LiveEvent } from '@fleet/contracts';
import { concat, NEVER, of } from 'rxjs';
import { LiveController } from '@api/live/live.controller.js';
import { LiveService } from '@api/live/live.service.js';
import { LiveBusService } from '@api/live/services/live-bus.service.js';
import { createE2eApp } from './utils/create-e2e-app.js';

const READING: LiveEvent = {
  type: LIVE_EVENTS.Reading,
  data: { deviceId: 'cold-room-01', metric: 'temperature', value: 4.2, recordedAt: '2026-12-15T10:00:00.000Z' },
};

const readUntil = async (body: ReadableStream<Uint8Array>, marker: string): Promise<string> => {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  while (!text.includes(marker)) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
  }
  return text;
};

describe('LiveController (e2e)', () => {
  let app: INestApplication;
  let abort: AbortController;

  beforeEach(async () => {
    abort = new AbortController();
    app = await createE2eApp(LiveController, [
      LiveService,
      { provide: LiveBusService, useValue: { stream: concat(of(READING), NEVER) } },
    ]);
    await app.listen(0, '127.0.0.1');
  });

  afterEach(async () => {
    abort.abort();
    await app.close();
  });

  it('GET /api/live opens an event stream and forwards the bus events', async () => {
    const response = await fetch(`${await app.getUrl()}/api/live`, { signal: abort.signal });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/event-stream');
    expect(response.headers.get('cache-control')).toContain('no-cache');

    const { body } = response;
    if (!body) throw new Error('The live endpoint answered without a body');
    const text = await readUntil(body, '\n\n');
    expect(text).toContain(`event: ${LIVE_EVENTS.Reading}`);
    expect(text).toContain(`data: ${JSON.stringify(READING.data)}`);
  });
});
