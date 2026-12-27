import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  DEMO_TENANT,
  type IFleetReadingsResponse,
  type IReadingSeriesResponse,
  type Metric,
  MS_PER_MINUTE,
  type ReadingWindow,
} from '@fleet/contracts';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import { DevicesService } from '@api/devices/devices.service.js';
import { TELEMETRY_MESSAGES } from './constants/telemetry.constants.js';
import { TelemetryMapper } from './mappers/telemetry.mapper.js';
import { TelemetryRepository } from './repository/telemetry.repository.js';
import type { ReadingCreateData, ReadingJob, StoreReadingFacts } from './types/telemetry.types.js';
import { toResolution, toStoreReadingFacts } from './utils/telemetry.utils.js';

@Injectable()
export class TelemetryService {
  private readonly logger = new Logger(TelemetryService.name);

  constructor(
    private readonly telemetryRepository: TelemetryRepository,
    private readonly devicesService: DevicesService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async store(job: ReadingJob, isRetry = false): Promise<boolean> {
    const reading = TelemetryMapper.toCreateData(job);
    const facts = toStoreReadingFacts(await this.telemetryRepository.storeReading(reading));
    if (!facts.inserted && !isRetry) {
      this.logger.debug(TELEMETRY_MESSAGES.DUPLICATE(job.deviceId, job.msgId));
      return false;
    }

    await this.eventEmitter.emitAsync(
      DOMAIN_EVENTS.ReadingStored,
      TelemetryMapper.toStoredEvent(reading, this.isLatest(reading, facts)),
    );
    return true;
  }

  async findSeries(deviceId: string, metric: Metric, window: ReadingWindow): Promise<IReadingSeriesResponse> {
    await this.devicesService.assertExists(deviceId);
    const resolution = toResolution(window);
    const buckets = await this.telemetryRepository.findSeries(deviceId, metric, resolution);
    return TelemetryMapper.toSeriesResponse(deviceId, metric, window, resolution, buckets);
  }

  async findFleetSeries(metric: Metric, window: ReadingWindow): Promise<IFleetReadingsResponse> {
    const resolution = toResolution(window);
    const buckets = await this.telemetryRepository.findFleetSeries(DEMO_TENANT, metric, resolution);
    return TelemetryMapper.toFleetReadingsResponse(metric, window, resolution, buckets);
  }

  countLastMinute(now = Date.now()): Promise<number> {
    return this.telemetryRepository.countSince(DEMO_TENANT, new Date(now - MS_PER_MINUTE), new Date(now));
  }

  private isLatest(reading: ReadingCreateData, facts: StoreReadingFacts): boolean {
    if (facts.latestUpdated) return true;
    if (facts.inserted) return false;
    return facts.latestRecordedAt?.getTime() === reading.recordedAt.getTime();
  }
}
