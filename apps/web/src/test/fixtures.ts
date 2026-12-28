import {
  ALERT_KINDS,
  ALERT_STATUS,
  COMMAND_NAMES,
  COMMAND_STATUS,
  DEMO_TENANT,
  DEVICE_KINDS,
  type IAlertResponse,
  type ICommandResponse,
  type IDeviceResponse,
  type IFleetReadingsResponse,
  type IFleetSummaryResponse,
  type IPaginatedResponse,
  type IReadingPoint,
  type IReadingSeriesResponse,
  type ISessionResponse,
  METRICS,
  READING_WINDOWS,
} from '@fleet/contracts';

const NOW = new Date().toISOString();

export const coldRoom: IDeviceResponse = {
  id: 'cold-room-03',
  tenant: DEMO_TENANT,
  name: 'Cold room 3',
  location: 'Warehouse B',
  kind: DEVICE_KINDS.ColdRoom,
  online: true,
  statusChangedAt: NOW,
  lastSeenAt: NOW,
  telemetryIntervalMs: 2_000,
  latest: {
    [METRICS.Temperature]: { value: 9.4, recordedAt: NOW },
    [METRICS.Humidity]: { value: 87, recordedAt: NOW },
  },
  rules: [
    { metric: METRICS.Temperature, min: 2, max: 8, hysteresis: 0.5 },
    { metric: METRICS.Humidity, min: null, max: 95, hysteresis: 2 },
  ],
  openAlerts: 1,
};

export const dock: IDeviceResponse = {
  id: 'dock-01',
  tenant: DEMO_TENANT,
  name: 'Loading dock',
  location: 'Warehouse A',
  kind: DEVICE_KINDS.Ambient,
  online: false,
  statusChangedAt: NOW,
  lastSeenAt: NOW,
  telemetryIntervalMs: 2_000,
  latest: { [METRICS.Temperature]: { value: 19.2, recordedAt: NOW } },
  rules: [{ metric: METRICS.Temperature, min: 10, max: 30, hysteresis: 1 }],
  openAlerts: 0,
};

export const openAlert: IAlertResponse = {
  id: 'alert-1',
  deviceId: coldRoom.id,
  deviceName: coldRoom.name,
  metric: METRICS.Temperature,
  kind: ALERT_KINDS.High,
  status: ALERT_STATUS.Open,
  threshold: 8,
  peakValue: 10.1,
  lastValue: 9.4,
  openedAt: NOW,
  closedAt: null,
};

export const demoSession: ISessionResponse = { username: 'demo', expiresAt: NOW };

export const pendingCommand: ICommandResponse = {
  id: 'command-1',
  deviceId: coldRoom.id,
  name: COMMAND_NAMES.SetInterval,
  intervalMs: 5_000,
  status: COMMAND_STATUS.Pending,
  reason: null,
  sentBy: 'demo',
  issuedAt: NOW,
  resolvedAt: null,
};

export const summary: IFleetSummaryResponse = {
  devices: 2,
  online: 1,
  openAlerts: 1,
  resolvedAlerts: 3,
  readingsLastMinute: 412,
};

const points = (): IReadingPoint[] => [
  { t: new Date(Date.now() - 20_000).toISOString(), avg: 4.5, min: 4.4, max: 4.6, count: 5 },
  { t: new Date(Date.now() - 10_000).toISOString(), avg: 4.7, min: 4.6, max: 4.8, count: 5 },
];

export const series = (deviceId: string): IReadingSeriesResponse => ({
  deviceId,
  metric: METRICS.Temperature,
  window: READING_WINDOWS.FifteenMinutes,
  bucketSeconds: 10,
  points: points(),
});

export const fleetReadings = (): IFleetReadingsResponse => ({
  metric: METRICS.Temperature,
  window: READING_WINDOWS.FifteenMinutes,
  bucketSeconds: 10,
  series: { [coldRoom.id]: points(), [dock.id]: points() },
});

export const paginated = <T>(items: T[], page = 1, limit = 10): IPaginatedResponse<T> => ({
  items: items.slice((page - 1) * limit, page * limit),
  total: items.length,
  page,
  limit,
  totalPages: Math.ceil(items.length / limit),
});
