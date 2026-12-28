import {
  ALERT_KINDS,
  ALERT_STATUS,
  type AlertKind,
  COMMAND_STATUS,
  type IAlertResponse,
  type ICommandResponse,
  type IDeviceResponse,
  type IFleetReadingsResponse,
  type ILivePresence,
  type ILiveReading,
  type IPaginatedResponse,
  type IReadingPoint,
  type IReadingSeriesResponse,
  LIVE_EVENTS,
  type LiveEvent,
  READING_WINDOW_MS,
} from '@fleet/contracts';
import { MS_PER_SECOND } from '@/modules/core/constants';
import { isKeyOf } from '@/modules/core/utils';
import { MIN_BUCKET_MS } from '../constants';

const PEAK_OF: Readonly<Record<AlertKind, (peak: number, value: number) => number>> = {
  [ALERT_KINDS.High]: Math.max,
  [ALERT_KINDS.Low]: Math.min,
};

const keepPeak = (peak: number): number => peak;

const peakOf = (kind: string): ((peak: number, value: number) => number) =>
  isKeyOf(PEAK_OF, kind) ? PEAK_OF[kind] : keepPeak;

const updateDevice = (
  devices: IDeviceResponse[] | undefined,
  deviceId: string,
  update: (device: IDeviceResponse) => IDeviceResponse,
): IDeviceResponse[] | undefined => devices?.map((device) => (device.id === deviceId ? update(device) : device));

export const withReading = (
  devices: IDeviceResponse[] | undefined,
  reading: ILiveReading,
): IDeviceResponse[] | undefined =>
  updateDevice(devices, reading.deviceId, (device) => ({
    ...device,
    online: true,
    lastSeenAt: reading.recordedAt,
    latest: { ...device.latest, [reading.metric]: { value: reading.value, recordedAt: reading.recordedAt } },
  }));

export const withPresence = (
  devices: IDeviceResponse[] | undefined,
  presence: ILivePresence,
): IDeviceResponse[] | undefined =>
  updateDevice(devices, presence.deviceId, (device) => ({
    ...device,
    online: presence.online,
    statusChangedAt: presence.changedAt,
  }));

export const withOpenAlertDelta = (
  devices: IDeviceResponse[] | undefined,
  deviceId: string,
  delta: 1 | -1,
): IDeviceResponse[] | undefined =>
  updateDevice(devices, deviceId, (device) => ({ ...device, openAlerts: Math.max(0, device.openAlerts + delta) }));

const withCommandResult = (
  devices: IDeviceResponse[] | undefined,
  { deviceId, status, intervalMs }: ICommandResponse,
): IDeviceResponse[] | undefined =>
  status === COMMAND_STATUS.Done && intervalMs !== null
    ? updateDevice(devices, deviceId, (device) => ({ ...device, telemetryIntervalMs: intervalMs }))
    : devices;

export const withDeviceEvent = (
  devices: IDeviceResponse[] | undefined,
  event: LiveEvent,
): IDeviceResponse[] | undefined => {
  switch (event.type) {
    case LIVE_EVENTS.Reading:
      return withReading(devices, event.data);
    case LIVE_EVENTS.Presence:
      return withPresence(devices, event.data);
    case LIVE_EVENTS.AlertOpened:
      return withOpenAlertDelta(devices, event.data.deviceId, 1);
    case LIVE_EVENTS.AlertClosed:
      return withOpenAlertDelta(devices, event.data.deviceId, -1);
    case LIVE_EVENTS.CommandChanged:
      return withCommandResult(devices, event.data);
  }
};

const timeOf = (point: IReadingPoint): number => new Date(point.t).getTime();

const newBucket = (start: number, value: number): IReadingPoint => ({
  t: new Date(start).toISOString(),
  avg: value,
  min: value,
  max: value,
  count: 1,
});

const withBucketValue = (bucket: IReadingPoint, value: number): IReadingPoint => {
  const count = bucket.count + 1;
  return {
    t: bucket.t,
    avg: bucket.avg + (value - bucket.avg) / count,
    min: Math.min(bucket.min, value),
    max: Math.max(bucket.max, value),
    count,
  };
};

const appendLivePoint = (
  points: readonly IReadingPoint[],
  reading: ILiveReading,
  windowMs: number,
  bucketMs: number,
): IReadingPoint[] => {
  const recordedAt = new Date(reading.recordedAt).getTime();
  const safeBucketMs = Math.max(bucketMs, MIN_BUCKET_MS);
  const bucketStart = Math.floor(recordedAt / safeBucketMs) * safeBucketMs;
  const index = points.findLastIndex((point) => timeOf(point) <= bucketStart);
  const current = points[index];
  const next =
    current !== undefined && timeOf(current) === bucketStart
      ? points.with(index, withBucketValue(current, reading.value))
      : points.toSpliced(index + 1, 0, newBucket(bucketStart, reading.value));
  const cutoff = recordedAt - windowMs;
  return next.filter((point) => timeOf(point) > cutoff);
};

export const withSeriesPoint = (
  series: IReadingSeriesResponse | undefined,
  reading: ILiveReading,
): IReadingSeriesResponse | undefined => {
  if (!series) return series;
  const points = appendLivePoint(
    series.points,
    reading,
    READING_WINDOW_MS[series.window],
    series.bucketSeconds * MS_PER_SECOND,
  );
  return { ...series, points };
};

export const withFleetPoint = (
  fleet: IFleetReadingsResponse | undefined,
  reading: ILiveReading,
): IFleetReadingsResponse | undefined => {
  if (!fleet) return fleet;
  const points = appendLivePoint(
    fleet.series[reading.deviceId] ?? [],
    reading,
    READING_WINDOW_MS[fleet.window],
    fleet.bucketSeconds * MS_PER_SECOND,
  );
  return { ...fleet, series: { ...fleet.series, [reading.deviceId]: points } };
};

const isAlertFor = (alert: IAlertResponse, reading: ILiveReading): boolean =>
  alert.status === ALERT_STATUS.Open && alert.deviceId === reading.deviceId && alert.metric === reading.metric;

export const withAlertReading = (
  alerts: IPaginatedResponse<IAlertResponse> | undefined,
  reading: ILiveReading,
): IPaginatedResponse<IAlertResponse> | undefined => {
  if (!alerts?.items.some((alert) => isAlertFor(alert, reading))) return alerts;
  return {
    ...alerts,
    items: alerts.items.map((alert) =>
      isAlertFor(alert, reading)
        ? { ...alert, lastValue: reading.value, peakValue: peakOf(alert.kind)(alert.peakValue, reading.value) }
        : alert,
    ),
  };
};
