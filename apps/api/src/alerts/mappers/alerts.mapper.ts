import {
  ALERT_KINDS,
  ALERT_STATUS,
  type AlertKind,
  type IAlertResponse,
  type IOpenAlertState,
  type ThresholdRule,
  parseMetric,
} from '@fleet/contracts';
import type { AlertKind as DbAlertKind, Prisma } from '@api/generated/prisma/client.js';
import type { AlertRecord } from '../types/alerts.types.js';

export const WITH_DEVICE_NAME = { device: { select: { name: true } } } satisfies Prisma.AlertInclude;

export const THRESHOLD_RULE_SELECT = { min: true, max: true, hysteresis: true } satisfies Prisma.AlertRuleSelect;

export const OPEN_ALERT_SELECT = {
  id: true,
  kind: true,
  threshold: true,
  peakValue: true,
} satisfies Prisma.AlertSelect;

type AlertWithDevice = Prisma.AlertGetPayload<{ include: typeof WITH_DEVICE_NAME }>;

type ThresholdRuleRow = Prisma.AlertRuleGetPayload<{ select: typeof THRESHOLD_RULE_SELECT }>;

type OpenAlertRow = Prisma.AlertGetPayload<{ select: typeof OPEN_ALERT_SELECT }>;

export class AlertsMapper {
  private static readonly KIND_FROM_DB: Readonly<Record<DbAlertKind, AlertKind>> = {
    HIGH: ALERT_KINDS.High,
    LOW: ALERT_KINDS.Low,
  };

  private static readonly KIND_TO_DB: Readonly<Record<AlertKind, DbAlertKind>> = {
    [ALERT_KINDS.High]: 'HIGH',
    [ALERT_KINDS.Low]: 'LOW',
  };

  static toDbKind(kind: AlertKind): DbAlertKind {
    return AlertsMapper.KIND_TO_DB[kind];
  }

  static toThresholdRule(rule: ThresholdRuleRow): ThresholdRule {
    return { min: rule.min, max: rule.max, hysteresis: rule.hysteresis };
  }

  static toOpenState(alert: OpenAlertRow): IOpenAlertState {
    return {
      id: alert.id,
      kind: AlertsMapper.KIND_FROM_DB[alert.kind],
      threshold: alert.threshold,
      peakValue: alert.peakValue,
    };
  }

  static toRecord(alert: AlertWithDevice): AlertRecord {
    return {
      id: alert.id,
      deviceId: alert.deviceId,
      deviceName: alert.device.name,
      metric: parseMetric(alert.metric),
      kind: AlertsMapper.KIND_FROM_DB[alert.kind],
      threshold: alert.threshold,
      peakValue: alert.peakValue,
      lastValue: alert.lastValue,
      openedAt: alert.openedAt,
      closedAt: alert.closedAt,
    };
  }

  static toResponse(record: AlertRecord): IAlertResponse {
    return {
      id: record.id,
      deviceId: record.deviceId,
      deviceName: record.deviceName,
      metric: record.metric,
      kind: record.kind,
      status: record.closedAt ? ALERT_STATUS.Closed : ALERT_STATUS.Open,
      threshold: record.threshold,
      peakValue: record.peakValue,
      lastValue: record.lastValue,
      openedAt: record.openedAt.toISOString(),
      closedAt: record.closedAt?.toISOString() ?? null,
    };
  }
}
