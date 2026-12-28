import type { AlertStatus, Metric, ReadingWindow } from '@fleet/contracts';

const deviceReadingsByMetric = (deviceId: string, metric: Metric) => ['devices', deviceId, 'readings', metric] as const;

const fleetReadingsByMetric = (metric: Metric) => ['fleet', 'readings', metric] as const;

const alertsByStatus = (status: AlertStatus) => ['alerts', status] as const;

export const $QueryKeys = {
  devices: ['devices', 'list'] as const,
  deviceReadingsByMetric,
  deviceReadings: (deviceId: string, metric: Metric, readingWindow: ReadingWindow) =>
    [...deviceReadingsByMetric(deviceId, metric), readingWindow] as const,
  fleetReadingsByMetric,
  fleetReadings: (metric: Metric, readingWindow: ReadingWindow) =>
    [...fleetReadingsByMetric(metric), readingWindow] as const,
  alertsAll: ['alerts'] as const,
  alertsByStatus,
  alerts: (status: AlertStatus, page: number, limit: number, deviceId?: string) =>
    [...alertsByStatus(status), deviceId ?? 'all', page, limit] as const,
  session: ['session'] as const,
  commandsAll: ['commands'] as const,
  deviceCommands: (deviceId: string) => ['commands', deviceId] as const,
  fleetSummary: ['fleet', 'summary'] as const,
} as const;
