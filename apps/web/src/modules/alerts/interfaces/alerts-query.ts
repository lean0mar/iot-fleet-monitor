import type { QueryObserverResult } from '@tanstack/react-query';
import type { AlertStatus, IAlertResponse, IPaginatedResponse } from '@fleet/contracts';

export interface IAlertsQuery {
  status: AlertStatus;
  page: number;
  limit: number;
  deviceId?: string;
}

export interface IAlertListQuery {
  alerts: IPaginatedResponse<IAlertResponse> | undefined;
  isGettingAlerts: boolean;
  isRetryingAlerts: boolean;
  isAlertsError: boolean;
  refetchAlerts: () => Promise<QueryObserverResult<IPaginatedResponse<IAlertResponse>>>;
}
