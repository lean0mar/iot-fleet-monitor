import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { TELEMETRY_QUEUE, TELEMETRY_WORKER_CONCURRENCY } from '../constants/telemetry.constants.js';
import { TelemetryService } from '../telemetry.service.js';
import type { ReadingJob } from '../types/telemetry.types.js';

@Processor(TELEMETRY_QUEUE, { concurrency: TELEMETRY_WORKER_CONCURRENCY })
export class TelemetryProcessor extends WorkerHost {
  constructor(private readonly telemetryService: TelemetryService) {
    super();
  }

  async process(job: Pick<Job<ReadingJob>, 'data' | 'attemptsStarted'>): Promise<boolean> {
    return this.telemetryService.store(job.data, job.attemptsStarted > 1);
  }
}
