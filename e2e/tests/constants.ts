export const $DeviceCardState = {
  online: /^Online\. /,
  alert: /^Alert\. /,
  offline: /^Offline\. /,
} as const;

export const ALERT_CYCLE_TIMEOUT_MS = 200_000;

export const OFFLINE_TIMEOUT_MS = 60_000;

export const SCRIPTED_ALERT_TEST_TIMEOUT_MS = 300_000;

export const FLEET_DEVICE_COUNT = 8;

export const LIVE_FEED_SIZE = 8;

export const MEDIA_TEST_TIMEOUT_MS = 3 * ALERT_CYCLE_TIMEOUT_MS;

export const MS_PER_SECOND = 1_000;

export const $ApiPaths = {
  health: '/api/health',
  docs: '/api/docs',
  session: '/api/session',
} as const;

export const DEMO_CREDENTIALS = {
  username: process.env.DEMO_USERNAME ?? 'demo',
  password: process.env.DEMO_PASSWORD ?? 'demo-password',
};

export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
