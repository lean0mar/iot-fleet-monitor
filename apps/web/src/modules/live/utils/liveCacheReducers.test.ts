import type { ILiveReading, IReadingSeriesResponse } from '@fleet/contracts';
import { coldRoom, fleetReadings, openAlert, paginated, series } from '@/test/fixtures';
import {
  withAlertReading,
  withFleetPoint,
  withOpenAlertDelta,
  withPresence,
  withReading,
  withSeriesPoint,
} from './liveCacheReducers';

const reading = (
  value: number,
  metric: 'temperature' | 'humidity' = 'temperature',
  recordedAt = new Date().toISOString(),
): ILiveReading => ({ deviceId: 'cold-room-03', metric, value, recordedAt });

const at = (iso: string, value: number): ILiveReading => reading(value, 'temperature', iso);

const emptySeries = (overrides: Partial<IReadingSeriesResponse> = {}): IReadingSeriesResponse => ({
  ...series('cold-room-03'),
  points: [],
  ...overrides,
});

describe('live cache reducers', () => {
  it('moves the latest value and marks the device as seen', () => {
    const [updated] =
      withReading([coldRoom], {
        deviceId: 'cold-room-03',
        metric: 'humidity',
        value: 90,
        recordedAt: '2026-12-15T12:00:00.000Z',
      }) ?? [];
    expect(updated?.latest.humidity).toEqual({ value: 90, recordedAt: '2026-12-15T12:00:00.000Z' });
    expect(updated?.latest.temperature).toEqual(coldRoom.latest.temperature);
  });

  it('leaves other devices untouched', () => {
    const result = withPresence([coldRoom], { deviceId: 'someone-else', online: false, changedAt: '' });
    expect(result?.[0]).toBe(coldRoom);
  });

  it('never lets the open alert count go negative', () => {
    const [updated] = withOpenAlertDelta([{ ...coldRoom, openAlerts: 0 }], 'cold-room-03', -1) ?? [];
    expect(updated?.openAlerts).toBe(0);
  });

  it('opens a new bucket at the start of its interval and drops the ones older than the window', () => {
    const base = series('cold-room-03');
    const old = {
      ...base,
      points: [{ t: '2026-12-15T11:00:00.000Z', avg: 4, min: 4, max: 4, count: 1 }, ...base.points],
    };
    const live = reading(5);
    const bucketStart = Math.floor(new Date(live.recordedAt).getTime() / 10_000) * 10_000;
    const result = withSeriesPoint(old, live);
    expect(result?.points.at(-1)).toEqual({ t: new Date(bucketStart).toISOString(), avg: 5, min: 5, max: 5, count: 1 });
    expect(result?.points.some((point) => point.t === '2026-12-15T11:00:00.000Z')).toBe(false);
  });

  it('folds readings of the same interval into one bucket with a running average', () => {
    const result = [
      at('2026-12-15T12:00:01.000Z', 5),
      at('2026-12-15T12:00:04.000Z', 7),
      at('2026-12-15T12:00:09.999Z', 9),
    ].reduce(withSeriesPoint, emptySeries());

    expect(result?.points).toEqual([{ t: '2026-12-15T12:00:00.000Z', avg: 7, min: 5, max: 9, count: 3 }]);
  });

  it('starts a new bucket when the reading crosses into the next interval', () => {
    const result = [at('2026-12-15T12:00:08.000Z', 5), at('2026-12-15T12:00:12.000Z', 6)].reduce(
      withSeriesPoint,
      emptySeries(),
    );

    expect(result?.points.map((point) => point.t)).toEqual(['2026-12-15T12:00:00.000Z', '2026-12-15T12:00:10.000Z']);
    expect(result?.points.at(-1)).toMatchObject({ avg: 6, min: 6, max: 6, count: 1 });
  });

  it('weighs a live reading against the real count of a bucket loaded from the API', () => {
    const loaded = emptySeries({ points: [{ t: '2026-12-15T12:00:00.000Z', avg: 4, min: 3, max: 5, count: 30 }] });
    const result = withSeriesPoint(loaded, at('2026-12-15T12:00:05.000Z', 35));

    expect(result?.points).toEqual([{ t: '2026-12-15T12:00:00.000Z', avg: 5, min: 3, max: 35, count: 31 }]);
  });

  it('keeps the 24 hour window bounded to one bucket per interval', () => {
    const start = Date.parse('2026-12-15T00:00:00.000Z');
    const readings = Array.from({ length: 26 * 120 }, (_, index) =>
      at(new Date(start + index * 30_000).toISOString(), index % 10),
    );
    const result = readings.reduce(withSeriesPoint, emptySeries({ window: '24h', bucketSeconds: 600 }));
    const times = result?.points.map((point) => Date.parse(point.t)) ?? [];
    const last = readings.at(-1);

    expect(times.length).toBeLessThanOrEqual(24 * 6 + 1);
    expect(times.length).toBeGreaterThanOrEqual(24 * 6);
    expect(times).toEqual(times.toSorted((a, b) => a - b));
    expect(times.every((time) => time > Date.parse(last?.recordedAt ?? '') - 24 * 60 * 60_000)).toBe(true);
    expect(result?.points.at(-1)).toMatchObject({ count: 20 });
  });

  it('appends the point only to the series of the device that reported', () => {
    const fleet = fleetReadings();
    const result = withFleetPoint(fleet, reading(5));
    expect(result?.series['cold-room-03']?.at(-1)?.avg).toBe(5);
    expect(result?.series['dock-01']).toBe(fleet.series['dock-01']);
  });

  it('raises the peak of a high alert only when the reading goes higher', () => {
    const page = paginated([openAlert]);
    const higher = withAlertReading(page, reading(10.5))?.items[0];
    expect(higher).toMatchObject({ peakValue: 10.5, lastValue: 10.5 });

    const lower = withAlertReading(page, reading(9))?.items[0];
    expect(lower).toMatchObject({ peakValue: openAlert.peakValue, lastValue: 9 });
  });

  it('lowers the peak of a low alert when the reading goes lower', () => {
    const page = paginated([{ ...openAlert, kind: 'low' as const, threshold: 2, peakValue: 1.5 }]);
    expect(withAlertReading(page, reading(1.2))?.items[0]?.peakValue).toBe(1.2);
    expect(withAlertReading(page, reading(1.8))?.items[0]?.peakValue).toBe(1.5);
  });

  it('keeps the page untouched when the reading belongs to another metric', () => {
    const page = paginated([openAlert]);
    expect(withAlertReading(page, reading(99, 'humidity'))).toBe(page);
  });
});
