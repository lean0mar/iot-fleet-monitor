export const $Endpoints = {
  devices: '/devices',
  deviceReadings: (id: string): string => `/devices/${encodeURIComponent(id)}/readings`,
  readings: '/readings',
  alerts: '/alerts',
  fleetSummary: '/fleet/summary',
  live: '/live',
  docs: '/docs',
} as const;
