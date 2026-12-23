import { parseLiveMessage } from './parseLiveMessage';

describe('parseLiveMessage', () => {
  it('returns the typed event for a valid message', () => {
    const data = { deviceId: 'dock-01', online: true, changedAt: '2026-12-15T12:00:00.000Z' };
    expect(parseLiveMessage('presence', JSON.stringify(data))).toEqual({ type: 'presence', data });
  });

  it('drops messages that are not JSON or do not match the contract', () => {
    expect(parseLiveMessage('reading', '{not json')).toBeNull();
    expect(
      parseLiveMessage('reading', JSON.stringify({ deviceId: 'dock-01', metric: 'temperature', value: 'hot' })),
    ).toBeNull();
    expect(parseLiveMessage('command-updated', JSON.stringify({}))).toBeNull();
  });
});
