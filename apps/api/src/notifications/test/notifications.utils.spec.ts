import { ALERT_KINDS, METRICS } from '@fleet/contracts';
import { buildNotificationId, buildWebhookMessage } from '../utils/notifications.utils.js';
import { CLOSED_ALERT, OPEN_ALERT } from './alert.fixture.js';

describe('buildWebhookMessage', () => {
  it('says which device left its range, with the value and the limit', () => {
    const message = buildWebhookMessage('n-1', { event: 'alert-opened', alert: OPEN_ALERT });

    expect(message.text).toBe('🔴 Cold room 3: temperature at 8.7 °C, above its limit of 8.0 °C');
    expect(message).toEqual({
      id: 'n-1',
      event: 'alert-opened',
      text: message.text,
      content: message.text,
      alert: OPEN_ALERT,
    });
  });

  it('names a value below its limit', () => {
    const alert = { ...OPEN_ALERT, metric: METRICS.Humidity, kind: ALERT_KINDS.Low, threshold: 40, lastValue: 38 };

    expect(buildWebhookMessage('n-1', { event: 'alert-opened', alert }).text).toBe(
      '🔴 Cold room 3: humidity at 38.0 %, below its limit of 40.0 %',
    );
  });

  it.each([
    ['2026-12-28T10:00:40.000Z', '40 s'],
    ['2026-12-28T10:25:00.000Z', '25 min'],
    ['2026-12-28T12:05:00.000Z', '2 h 5 min'],
  ])('says how long an alert closed at %s lasted', (closedAt, duration) => {
    const message = buildWebhookMessage('n-1', { event: 'alert-closed', alert: { ...CLOSED_ALERT, closedAt } });

    expect(message.text).toBe(`🟢 Cold room 3: temperature back in range after ${duration}, peak 10.7 °C`);
  });
});

describe('buildNotificationId', () => {
  it('is stable for the same alert and different for each event', () => {
    expect(buildNotificationId('alert-opened', 'a-1')).toBe('a-1-alert-opened');
    expect(buildNotificationId('alert-closed', 'a-1')).toBe('a-1-alert-closed');
  });
});
