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

  it('rejects unknown event types and broken payloads', () => {
    expect(parseLiveEvent({ type: 'command-updated', data: {} })).toBeNull();
    expect(
      parseLiveEvent({ type: 'reading', data: { deviceId: 'd-1', metric: 'pressure', value: 1, recordedAt: '' } }),
    ).toBeNull();
    expect(parseLiveEvent('not an object')).toBeNull();
  });
});
