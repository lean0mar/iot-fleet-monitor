import { Injectable } from '@nestjs/common';
import type { Metric } from '@fleet/contracts';
import { PrismaService } from '@api/prisma/prisma.service.js';
import { LATEST_RECORDED_AT_SELECT } from '../mappers/telemetry.mapper.js';
import type {
  DeviceReadingBucket,
  ReadingBucket,
  ReadingCount,
  ReadingCreateData,
  StoredReadingResult,
  WindowResolution,
} from '../types/telemetry.types.js';

@Injectable()
export class TelemetryRepository {
  constructor(private readonly prisma: PrismaService) {}

  storeReading(reading: ReadingCreateData): Promise<StoredReadingResult> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.telemetryReading.createMany({ data: [reading], skipDuplicates: true });
      const affected = await tx.$executeRaw`
        INSERT INTO "DeviceMetricLatest" ("deviceId", "metric", "value", "recordedAt")
        VALUES (${reading.deviceId}, ${reading.metric}, ${reading.value}, ${reading.recordedAt})
        ON CONFLICT ("deviceId", "metric") DO UPDATE
          SET "value" = EXCLUDED."value", "recordedAt" = EXCLUDED."recordedAt"
          WHERE "DeviceMetricLatest"."recordedAt" < EXCLUDED."recordedAt"`;
      const latest = await tx.deviceMetricLatest.findUnique({
        where: { deviceId_metric: { deviceId: reading.deviceId, metric: reading.metric } },
        select: LATEST_RECORDED_AT_SELECT,
      });
      return { insertedCount: count, latestAffectedRows: affected, latestRecordedAt: latest?.recordedAt ?? null };
    });
  }

  findSeries(deviceId: string, metric: Metric, resolution: WindowResolution): Promise<ReadingBucket[]> {
    return this.prisma.$queryRaw<ReadingBucket[]>`
      SELECT time_bucket(${resolution.bucketSeconds} * INTERVAL '1 second', "recordedAt") AS t,
             avg("value")::float8 AS avg,
             min("value") AS min,
             max("value") AS max,
             count(*)::int AS count
      FROM "TelemetryReading"
      WHERE "deviceId" = ${deviceId}
        AND "metric" = ${metric}
        AND "recordedAt" > now() - ${resolution.windowSeconds} * INTERVAL '1 second'
      GROUP BY t
      ORDER BY t`;
  }

  findFleetSeries(tenant: string, metric: Metric, resolution: WindowResolution): Promise<DeviceReadingBucket[]> {
    return this.prisma.$queryRaw<DeviceReadingBucket[]>`
      SELECT d."id" AS "deviceId",
             time_bucket(${resolution.bucketSeconds} * INTERVAL '1 second', r."recordedAt") AS t,
             avg(r."value")::float8 AS avg,
             min(r."value") AS min,
             max(r."value") AS max,
             count(r."value")::int AS count
      FROM "Device" d
      LEFT JOIN "TelemetryReading" r
        ON r."deviceId" = d."id"
       AND r."metric" = ${metric}
       AND r."recordedAt" > now() - ${resolution.windowSeconds} * INTERVAL '1 second'
      WHERE d."tenant" = ${tenant}
      GROUP BY d."id", t
      ORDER BY d."id", t`;
  }

  async countSince(tenant: string, since: Date, now: Date): Promise<number> {
    const [row] = await this.prisma.$queryRaw<ReadingCount[]>`
      SELECT count(*)::int AS count
      FROM "TelemetryReading" r
      JOIN "Device" d ON d."id" = r."deviceId"
      WHERE d."tenant" = ${tenant}
        AND r."recordedAt" > ${since}
        AND r."recordedAt" <= ${now}`;
    return row?.count ?? 0;
  }
}
