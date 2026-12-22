import type {
  IFleetReadingsResponse,
  IReadingPoint,
  IReadingSeriesResponse,
  Metric,
  ReadingWindow,
} from '@fleet/contracts';
import type { Prisma } from '@api/generated/prisma/client.js';
import type { IReadingStoredEvent } from '@api/common/interfaces/index.js';
import type {
  DeviceReadingBucket,
  ReadingBucket,
  ReadingCreateData,
  ReadingJob,
  WindowResolution,
} from '../types/telemetry.types.js';

export const LATEST_RECORDED_AT_SELECT = { recordedAt: true } satisfies Prisma.DeviceMetricLatestSelect;

export class TelemetryMapper {
  static toCreateData(job: ReadingJob): ReadingCreateData {
    return {
      deviceId: job.deviceId,
      msgId: job.msgId,
      metric: job.metric,
      value: job.value,
      unit: job.unit,
      recordedAt: new Date(job.ts),
    };
  }

  static toStoredEvent(reading: ReadingCreateData, isLatest: boolean): IReadingStoredEvent {
    return {
      deviceId: reading.deviceId,
      metric: reading.metric,
      value: reading.value,
      recordedAt: reading.recordedAt.toISOString(),
      isLatest,
    };
  }

  static toPoint(bucket: ReadingBucket): IReadingPoint {
    return { t: bucket.t.toISOString(), avg: bucket.avg, min: bucket.min, max: bucket.max, count: bucket.count };
  }

  static toSeriesResponse(
    deviceId: string,
    metric: Metric,
    window: ReadingWindow,
    resolution: WindowResolution,
    buckets: ReadingBucket[],
  ): IReadingSeriesResponse {
    return {
      deviceId,
      metric,
      window,
      bucketSeconds: resolution.bucketSeconds,
      points: buckets.map((bucket) => TelemetryMapper.toPoint(bucket)),
    };
  }

  static toFleetReadingsResponse(
    metric: Metric,
    window: ReadingWindow,
    resolution: WindowResolution,
    buckets: DeviceReadingBucket[],
  ): IFleetReadingsResponse {
    const series: Record<string, IReadingPoint[]> = {};
    for (const bucket of buckets) {
      const points = series[bucket.deviceId] ?? [];
      series[bucket.deviceId] = points;
      const point = TelemetryMapper.toFilledBucket(bucket);
      if (point) points.push(TelemetryMapper.toPoint(point));
    }
    return { metric, window, bucketSeconds: resolution.bucketSeconds, series };
  }

  private static toFilledBucket(bucket: DeviceReadingBucket): ReadingBucket | null {
    const { t, avg, min, max, count } = bucket;
    if (t === null || avg === null || min === null || max === null) return null;
    return { t, avg, min, max, count };
  }
}
