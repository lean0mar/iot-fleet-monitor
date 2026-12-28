import { vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import type {
  CommandStatus,
  IAlertResponse,
  IDeviceResponse,
  IFleetReadingsResponse,
  ILiveReading,
  IPaginatedResponse,
  IReadingSeriesResponse,
  ReadingWindow,
} from '@fleet/contracts';
import { $QueryKeys } from '@/modules/core/api';
import { coldRoom, fleetReadings, openAlert, paginated, series } from '@/test/fixtures';
import { applyLiveEvents } from './applyLiveEvents';

const reading = (value: number, recordedAt = new Date().toISOString()): ILiveReading => ({
  deviceId: 'cold-room-03',
  metric: 'temperature',
  value,
  recordedAt,
});

describe('applyLiveEvents', () => {
  it('updates the open alert and the fleet readings in the cache without refetching', () => {
    const queryClient = new QueryClient();
    const openKey = $QueryKeys.alerts('open', 1, 6);
    const fleetKey = $QueryKeys.fleetReadings('temperature', '15m');
    queryClient.setQueryData($QueryKeys.devices, [coldRoom]);
    queryClient.setQueryData(openKey, paginated([openAlert]));
    queryClient.setQueryData(fleetKey, fleetReadings());
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    applyLiveEvents(queryClient, [{ type: 'reading', data: reading(11.2) }]);

    expect(queryClient.getQueryData<IPaginatedResponse<IAlertResponse>>(openKey)?.items[0]).toMatchObject({
      peakValue: 11.2,
      lastValue: 11.2,
    });
    expect(queryClient.getQueryData<IFleetReadingsResponse>(fleetKey)?.series['cold-room-03']?.at(-1)?.avg).toBe(11.2);
    expect(invalidate).not.toHaveBeenCalled();
  });

  it.each<[CommandStatus, number]>([
    ['done', 5_000],
    ['pending', coldRoom.telemetryIntervalMs],
    ['failed', coldRoom.telemetryIntervalMs],
  ])('shows the interval a device reports with after a command that is %s', (status, expected) => {
    const queryClient = new QueryClient();
    queryClient.setQueryData($QueryKeys.devices, [coldRoom]);

    applyLiveEvents(queryClient, [
      {
        type: 'command-changed',
        data: {
          id: 'command-1',
          deviceId: coldRoom.id,
          name: 'set-interval',
          intervalMs: 5_000,
          status,
          reason: null,
          sentBy: 'demo',
          issuedAt: '',
          resolvedAt: null,
        },
      },
    ]);

    expect(queryClient.getQueryData<IDeviceResponse[]>($QueryKeys.devices)?.[0]?.telemetryIntervalMs).toBe(expected);
  });

  it('writes each cached query once for a whole batch of events', () => {
    const queryClient = new QueryClient();
    const fleetKey = $QueryKeys.fleetReadings('temperature', '15m');
    queryClient.setQueryData($QueryKeys.devices, [coldRoom]);
    queryClient.setQueryData(fleetKey, fleetReadings());
    const setQueryData = vi.spyOn(queryClient, 'setQueryData');
    const bucketStart = Math.floor(Date.now() / 10_000) * 10_000;
    const inBucket = (offsetMs: number) => new Date(bucketStart + offsetMs).toISOString();

    applyLiveEvents(queryClient, [
      { type: 'reading', data: reading(7.1, inBucket(1_000)) },
      { type: 'reading', data: reading(7.2, inBucket(2_000)) },
      { type: 'reading', data: reading(7.3, inBucket(3_000)) },
      { type: 'presence', data: { deviceId: 'cold-room-03', online: true, changedAt: new Date().toISOString() } },
    ]);

    const writtenKeys = setQueryData.mock.calls.map(([queryKey]) => JSON.stringify(queryKey));
    expect(writtenKeys.filter((key) => key === JSON.stringify($QueryKeys.devices))).toHaveLength(1);
    expect(writtenKeys.filter((key) => key === JSON.stringify(fleetKey))).toHaveLength(1);
    const lastBucket = queryClient.getQueryData<IFleetReadingsResponse>(fleetKey)?.series['cold-room-03']?.at(-1);
    expect(lastBucket).toMatchObject({ t: new Date(bucketStart).toISOString(), min: 7.1, max: 7.3, count: 3 });
    expect(lastBucket?.avg).toBeCloseTo(7.2);
  });

  it('patches every cached window of the metric and trims each one with its own duration', () => {
    const queryClient = new QueryClient();
    const now = Date.now();
    const pointAt = (msAgo: number) => {
      const t = new Date(now - msAgo).toISOString();
      return { t, avg: 4, min: 4, max: 4, count: 1 };
    };
    const history = [pointAt(2 * 60 * 60_000), pointAt(20 * 60_000)];
    const windows: readonly ReadingWindow[] = ['15m', '1h', '24h'];
    for (const readingWindow of windows) {
      queryClient.setQueryData<IReadingSeriesResponse>(
        $QueryKeys.deviceReadings('cold-room-03', 'temperature', readingWindow),
        { ...series('cold-room-03'), window: readingWindow, points: history },
      );
      queryClient.setQueryData<IFleetReadingsResponse>($QueryKeys.fleetReadings('temperature', readingWindow), {
        ...fleetReadings(),
        window: readingWindow,
        series: { 'cold-room-03': history },
      });
    }

    applyLiveEvents(queryClient, [{ type: 'reading', data: reading(5) }]);

    const expectedLengths: Readonly<Record<ReadingWindow, number>> = { '15m': 1, '1h': 2, '24h': 3 };
    for (const readingWindow of windows) {
      const deviceSeries = queryClient.getQueryData<IReadingSeriesResponse>(
        $QueryKeys.deviceReadings('cold-room-03', 'temperature', readingWindow),
      );
      const fleet = queryClient.getQueryData<IFleetReadingsResponse>(
        $QueryKeys.fleetReadings('temperature', readingWindow),
      );
      expect(deviceSeries?.points).toHaveLength(expectedLengths[readingWindow]);
      expect(deviceSeries?.points.at(-1)?.avg).toBe(5);
      expect(fleet?.series['cold-room-03']).toHaveLength(expectedLengths[readingWindow]);
      expect(fleet?.series['cold-room-03']?.at(-1)?.avg).toBe(5);
    }
  });

  it('skips queries that nobody has loaded', () => {
    const queryClient = new QueryClient();
    const setQueryData = vi.spyOn(queryClient, 'setQueryData');

    applyLiveEvents(queryClient, [{ type: 'reading', data: reading(7.1) }]);
    expect(setQueryData).not.toHaveBeenCalled();
  });
});
