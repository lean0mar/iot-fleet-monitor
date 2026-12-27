import { Inject, Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { Queue } from 'bullmq';
import { DEVICE_CHANNELS, isMetric, parseDeviceTopic, TelemetryReadingSchema } from '@fleet/contracts';
import { KeyedSerialQueue } from '@api/common/utils/index.js';
import { DeviceIdentityService } from '@api/devices/services/index.js';
import {
  STORE_READING_JOB,
  TELEMETRY_JOB_OPTIONS,
  TELEMETRY_MESSAGES,
  TELEMETRY_PRODUCER_QUEUE,
} from '../constants/telemetry.constants.js';
import type { ReadingJob } from '../types/telemetry.types.js';
import { buildReadingJobId, collectIssuePaths, isWithinAcceptedWindow } from '../utils/telemetry.utils.js';

@Injectable()
export class TelemetryIngestionService implements OnModuleDestroy {
  private readonly logger = new Logger(TelemetryIngestionService.name);
  private readonly perDevice = new KeyedSerialQueue();

  constructor(
    @Inject(TELEMETRY_PRODUCER_QUEUE) private readonly queue: Queue,
    private readonly deviceIdentityService: DeviceIdentityService,
  ) {}

  async onModuleDestroy(): Promise<void> {
    await this.queue.close();
  }

  async ingest(topic: string, payload: unknown, now = Date.now()): Promise<boolean> {
    const address = parseDeviceTopic(topic);
    if (address?.channel !== DEVICE_CHANNELS.Telemetry) {
      this.logger.warn(TELEMETRY_MESSAGES.UNKNOWN_TOPIC(topic));
      return false;
    }
    if (!isMetric(address.name)) {
      this.logger.warn(TELEMETRY_MESSAGES.UNKNOWN_METRIC(topic));
      return false;
    }

    const parsed = TelemetryReadingSchema.safeParse(payload);
    if (!parsed.success) {
      this.logger.warn(TELEMETRY_MESSAGES.INVALID_PAYLOAD(topic, collectIssuePaths(parsed.error)));
      return false;
    }
    if (!isWithinAcceptedWindow(parsed.data.ts, now)) {
      this.logger.warn(TELEMETRY_MESSAGES.OUT_OF_WINDOW(topic, parsed.data.ts));
      return false;
    }
    const job: ReadingJob = {
      tenant: address.tenant,
      deviceId: address.deviceId,
      metric: address.name,
      msgId: parsed.data.msgId,
      ts: parsed.data.ts,
      value: parsed.data.value,
      unit: parsed.data.unit ?? null,
    };
    return this.perDevice.run(job.deviceId, () => this.enqueue(job, now));
  }

  private async enqueue(job: ReadingJob, now: number): Promise<boolean> {
    if (!(await this.deviceIdentityService.isProvisioned(job.tenant, job.deviceId, now))) {
      this.logger.warn(TELEMETRY_MESSAGES.UNKNOWN_DEVICE(job.tenant, job.deviceId));
      return false;
    }
    try {
      await this.queue.add(STORE_READING_JOB, job, {
        ...TELEMETRY_JOB_OPTIONS,
        jobId: buildReadingJobId(job.deviceId, job.msgId),
      });
      return true;
    } catch (error) {
      this.logger.warn(TELEMETRY_MESSAGES.QUEUE_UNAVAILABLE, error);
      return false;
    }
  }
}
