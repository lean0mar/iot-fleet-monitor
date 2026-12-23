import type { QueryClient, QueryKey } from '@tanstack/react-query';
import {
  ALERT_STATUS,
  type IAlertResponse,
  type IDeviceResponse,
  type IFleetReadingsResponse,
  type ILiveReading,
  type IPaginatedResponse,
  type IReadingSeriesResponse,
  LIVE_EVENTS,
  type LiveEvent,
} from '@fleet/contracts';
import { $QueryKeys } from '@/modules/core/api';
import { groupBy } from '@/modules/core/utils';
import { withAlertReading, withDeviceEvent, withFleetPoint, withSeriesPoint } from './liveCacheReducers';

const updateIfChanged = <T>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  update: (current: T) => T | undefined,
): void => {
  const current = queryClient.getQueryData<T>(queryKey);
  if (current === undefined) return;
  const next = update(current);
  if (next !== undefined && next !== current) queryClient.setQueryData<T>(queryKey, next);
};

const updateEveryCached = <T>(
  queryClient: QueryClient,
  queryKeyPrefix: QueryKey,
  update: (current: T) => T | undefined,
): void => {
  for (const [queryKey] of queryClient.getQueriesData<T>({ queryKey: queryKeyPrefix })) {
    updateIfChanged<T>(queryClient, queryKey, update);
  }
};

export const liveReadingsOf = (events: readonly LiveEvent[]): ILiveReading[] =>
  events.flatMap((event) => (event.type === LIVE_EVENTS.Reading ? [event.data] : []));

const applyReadings = (queryClient: QueryClient, readings: readonly ILiveReading[]): void => {
  if (readings.length === 0) return;

  for (const group of groupBy(readings, (reading) => reading.metric).values()) {
    const [first] = group;
    if (!first) continue;
    updateEveryCached<IFleetReadingsResponse>(queryClient, $QueryKeys.fleetReadingsByMetric(first.metric), (fleet) =>
      group.reduce(withFleetPoint, fleet),
    );
  }

  for (const group of groupBy(readings, (reading) => `${reading.deviceId}:${reading.metric}`).values()) {
    const [first] = group;
    if (!first) continue;
    updateEveryCached<IReadingSeriesResponse>(
      queryClient,
      $QueryKeys.deviceReadingsByMetric(first.deviceId, first.metric),
      (series) => group.reduce(withSeriesPoint, series),
    );
  }

  updateEveryCached<IPaginatedResponse<IAlertResponse>>(
    queryClient,
    $QueryKeys.alertsByStatus(ALERT_STATUS.Open),
    (alerts) => readings.reduce(withAlertReading, alerts),
  );
};

export const applyLiveEvents = (queryClient: QueryClient, events: readonly LiveEvent[]): void => {
  if (events.length === 0) return;
  updateIfChanged<IDeviceResponse[]>(queryClient, $QueryKeys.devices, (devices) =>
    events.reduce(withDeviceEvent, devices),
  );
  applyReadings(queryClient, liveReadingsOf(events));
};
