import { Injectable } from '@nestjs/common';
import { ALERT_STATUS, type IOpenAlertState, type Metric, type ThresholdRule } from '@fleet/contracts';
import type { IPageRequest, IPagedRecords } from '@api/common/interfaces/index.js';
import { isUniqueViolation, toSkip } from '@api/common/utils/index.js';
import { PrismaService } from '@api/prisma/prisma.service.js';
import { AlertsMapper, OPEN_ALERT_SELECT, THRESHOLD_RULE_SELECT, WITH_DEVICE_NAME } from '../mappers/alerts.mapper.js';
import type { AlertCreateData, AlertRecord, AlertsFilter } from '../types/alerts.types.js';
import { buildAlertsOrderBy, buildAlertsWhere, buildTenantWhere } from '../utils/alerts.utils.js';

@Injectable()
export class AlertsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findRule(deviceId: string, metric: Metric): Promise<ThresholdRule | null> {
    const rule = await this.prisma.alertRule.findUnique({
      where: { deviceId_metric: { deviceId, metric } },
      select: THRESHOLD_RULE_SELECT,
    });
    return rule ? AlertsMapper.toThresholdRule(rule) : null;
  }

  async findOpen(deviceId: string, metric: Metric): Promise<IOpenAlertState | null> {
    const alert = await this.prisma.alert.findFirst({
      where: { deviceId, metric, ...buildAlertsWhere(ALERT_STATUS.Open) },
      select: OPEN_ALERT_SELECT,
    });
    return alert ? AlertsMapper.toOpenState(alert) : null;
  }

  async createOpen(data: AlertCreateData): Promise<AlertRecord | null> {
    try {
      const alert = await this.prisma.alert.create({
        data: {
          deviceId: data.deviceId,
          metric: data.metric,
          kind: AlertsMapper.toDbKind(data.kind),
          threshold: data.threshold,
          peakValue: data.value,
          lastValue: data.value,
          openedAt: data.openedAt,
        },
        include: WITH_DEVICE_NAME,
      });
      return AlertsMapper.toRecord(alert);
    } catch (error) {
      if (isUniqueViolation(error)) return null;
      throw error;
    }
  }

  async updateValues(id: string, peakValue: number, lastValue: number): Promise<void> {
    await this.prisma.alert.update({ where: { id }, data: { peakValue, lastValue } });
  }

  async close(id: string, lastValue: number, closedAt: Date): Promise<AlertRecord> {
    const alert = await this.prisma.alert.update({
      where: { id },
      data: { lastValue, closedAt },
      include: WITH_DEVICE_NAME,
    });
    return AlertsMapper.toRecord(alert);
  }

  async findMany(tenant: string, filter: AlertsFilter, pageRequest: IPageRequest): Promise<IPagedRecords<AlertRecord>> {
    const where = { ...buildAlertsWhere(filter.status, filter.deviceId), ...buildTenantWhere(tenant) };
    const [alerts, total] = await Promise.all([
      this.prisma.alert.findMany({
        where,
        include: WITH_DEVICE_NAME,
        orderBy: buildAlertsOrderBy(filter.status),
        skip: toSkip(pageRequest),
        take: pageRequest.limit,
      }),
      this.prisma.alert.count({ where }),
    ]);
    return { items: alerts.map((alert) => AlertsMapper.toRecord(alert)), total };
  }

  countOpen(tenant: string): Promise<number> {
    return this.prisma.alert.count({ where: { ...buildAlertsWhere(ALERT_STATUS.Open), ...buildTenantWhere(tenant) } });
  }

  countResolved(tenant: string): Promise<number> {
    return this.prisma.alert.count({
      where: { ...buildAlertsWhere(ALERT_STATUS.Closed), ...buildTenantWhere(tenant) },
    });
  }
}
