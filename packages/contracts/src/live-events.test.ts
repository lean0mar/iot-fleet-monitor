import { describe, expect, it } from 'vitest';
import { parseLiveEvent } from './live-events.js';

describe('parseLiveEvent', () => {
  it('accepts a well formed reading', () => {
    const event = {
      type: 'reading',
      data: { deviceId: 'd-1', metric: 'temperature', value: 4.2, recordedAt: '2026-12-15T12:00:00.000Z' },
    };
    expect(parseLiveEvent(event)).toEqual(event);
  });

  it('accepts a command result', () => {
    const event = {
      type: 'command-changed',
      data: {
        id: 'c-1',
        deviceId: 'd-1',
        name: 'set-interval',
        intervalMs: 5_000,
        status: 'done',
        reason: null,
        sentBy: 'demo',
        issuedAt: '2026-12-28T12:00:00.000Z',
        resolvedAt: '2026-12-28T12:00:01.000Z',
      },
    };
    expect(parseLiveEvent(event)).toEqual(event);
  });

  it('rejects unknown event types and broken payloads', () => {
    expect(parseLiveEvent({ type: 'command-updated', data: {} })).toBeNull();
    expect(
      parseLiveEvent({ type: 'reading', data: { deviceId: 'd-1', metric: 'pressure', value: 1, recordedAt: '' } }),
    ).toBeNull();
    expect(parseLiveEvent('not an object')).toBeNull();
  });
});
