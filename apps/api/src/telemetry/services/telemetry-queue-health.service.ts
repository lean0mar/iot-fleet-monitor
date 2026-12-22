import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { REDIS_READY_STATUS, TELEMETRY_QUEUE } from '../constants/telemetry.constants.js';

@Injectable()
export class TelemetryQueueHealthService {
  constructor(@InjectQueue(TELEMETRY_QUEUE) private readonly queue: Queue) {}

  async isUp(): Promise<boolean> {
    try {
      const client = await this.queue.backend.client;
      return client.status === REDIS_READY_STATUS;
    } catch {
      return false;
    }
  }
}
