import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  DEMO_TENANT,
  evaluateThreshold,
  type IAlertResponse,
  type IOpenAlertState,
  type IPaginatedResponse,
  type Metric,
  THRESHOLD_ACTIONS,
  type ThresholdRule,
} from '@fleet/contracts';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import type { IPageRequest, IReadingStoredEvent } from '@api/common/interfaces/index.js';
import type { AlertChangedEvent, DomainEvent } from '@api/common/types/domain-events.types.js';
import { assertNever, buildPaginationResponse, TtlCache } from '@api/common/utils/index.js';
import {
  ALERT_RULE_CACHE_MAX_ENTRIES,
  ALERT_RULE_CACHE_TTL_MS,
  ALERTS_MESSAGES,
} from './constants/alerts.constants.js';
import { AlertsMapper } from './mappers/alerts.mapper.js';
import { AlertsRepository } from './repository/alerts.repository.js';
import type { AlertsFilter, OpenDecision } from './types/alerts.types.js';

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);
  private readonly rules = new TtlCache<ThresholdRule | null>(ALERT_RULE_CACHE_TTL_MS, ALERT_RULE_CACHE_MAX_ENTRIES);

  constructor(
    private readonly alertsRepository: AlertsRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async evaluate(reading: IReadingStoredEvent, now = Date.now()): Promise<void> {
    if (!reading.isLatest) return;

    const rule = await this.findRule(reading.deviceId, reading.metric, now);
    if (!rule) return;

    const openAlert = await this.alertsRepository.findOpen(reading.deviceId, reading.metric);
    await this.apply(rule, reading, openAlert);
  }

  async findMany(filter: AlertsFilter, pageRequest: IPageRequest): Promise<IPaginatedResponse<IAlertResponse>> {
    const { items, total } = await this.alertsRepository.findMany(DEMO_TENANT, filter, pageRequest);
    return buildPaginationResponse(
      items.map((alert) => AlertsMapper.toResponse(alert)),
      total,
      pageRequest,
    );
  }

  countOpen(): Promise<number> {
    return this.alertsRepository.countOpen(DEMO_TENANT);
  }

  countResolved(): Promise<number> {
    return this.alertsRepository.countResolved(DEMO_TENANT);
  }

  private async findRule(deviceId: string, metric: Metric, now: number): Promise<ThresholdRule | null> {
    const key = `${deviceId}.${metric}`;
    const cached = this.rules.get(key, now);
    if (cached !== undefined) return cached;
    const rule = await this.alertsRepository.findRule(deviceId, metric);
    this.rules.set(key, rule, now);
    return rule;
  }

  private async apply(
    rule: ThresholdRule,
    reading: IReadingStoredEvent,
    openAlert: IOpenAlertState | null,
  ): Promise<void> {
    const decision = evaluateThreshold(rule, openAlert, reading.value);
    switch (decision.action) {
      case THRESHOLD_ACTIONS.None:
        return;
      case THRESHOLD_ACTIONS.Open:
        return this.open(rule, reading, decision);
      case THRESHOLD_ACTIONS.Update:
        if (openAlert) await this.alertsRepository.updateValues(openAlert.id, decision.peakValue, reading.value);
        return;
      case THRESHOLD_ACTIONS.Close:
        if (openAlert) await this.close(openAlert, reading);
        return;
      default:
        return assertNever(decision);
    }
  }

  private async open(rule: ThresholdRule, reading: IReadingStoredEvent, decision: OpenDecision): Promise<void> {
    const alert = await this.alertsRepository.createOpen({
      deviceId: reading.deviceId,
      metric: reading.metric,
      kind: decision.kind,
      threshold: decision.threshold,
      value: reading.value,
      openedAt: new Date(reading.recordedAt),
    });
    if (!alert) {
      this.logger.debug(ALERTS_MESSAGES.OPENED_CONCURRENTLY(reading.deviceId, reading.metric));
      const concurrent = await this.alertsRepository.findOpen(reading.deviceId, reading.metric);
      if (concurrent) await this.apply(rule, reading, concurrent);
      return;
    }
    this.logger.log(ALERTS_MESSAGES.OPENED(reading.deviceId, reading.metric, reading.value));
    this.publish(DOMAIN_EVENTS.AlertOpened, AlertsMapper.toResponse(alert));
  }

  private async close(openAlert: IOpenAlertState, reading: IReadingStoredEvent): Promise<void> {
    const alert = await this.alertsRepository.close(openAlert.id, reading.value, new Date(reading.recordedAt));
    this.logger.log(ALERTS_MESSAGES.CLOSED(reading.deviceId, reading.metric, reading.value));
    this.publish(DOMAIN_EVENTS.AlertClosed, AlertsMapper.toResponse(alert));
  }

  private publish(event: DomainEvent, alert: AlertChangedEvent): void {
    this.eventEmitter.emit(event, alert);
  }
}
