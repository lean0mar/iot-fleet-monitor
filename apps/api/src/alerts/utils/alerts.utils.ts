import { ALERT_STATUS, type AlertStatus } from '@fleet/contracts';
import type { Prisma } from '@api/generated/prisma/client.js';

export const buildAlertsWhere = (status: AlertStatus, deviceId?: string): Prisma.AlertWhereInput => ({
  closedAt: status === ALERT_STATUS.Open ? null : { not: null },
  ...(deviceId ? { deviceId } : {}),
});

export const buildAlertsOrderBy = (status: AlertStatus): Prisma.AlertOrderByWithRelationInput[] => [
  status === ALERT_STATUS.Open ? { openedAt: 'desc' } : { closedAt: 'desc' },
  { id: 'desc' },
];

export const buildTenantWhere = (tenant: string): Prisma.AlertWhereInput => ({ device: { tenant } });
