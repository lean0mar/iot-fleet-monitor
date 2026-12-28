export const $Endpoints = {
  devices: '/devices',
  deviceReadings: (id: string): string => `/devices/${encodeURIComponent(id)}/readings`,
  deviceCommands: (id: string): string => `/devices/${encodeURIComponent(id)}/commands`,
  readings: '/readings',
  alerts: '/alerts',
  fleetSummary: '/fleet/summary',
  session: '/session',
  live: '/live',
  docs: '/docs',
} as const;
