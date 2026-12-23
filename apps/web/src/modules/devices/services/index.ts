import type {
  IDeviceResponse,
  IFleetReadingsResponse,
  IReadingSeriesResponse,
  Metric,
  ReadingWindow,
} from '@fleet/contracts';
import { $Endpoints, httpGet, USE_MOCK } from '@/modules/core/api';

export const getDevices = async (): Promise<IDeviceResponse[]> => {
  if (USE_MOCK) return (await import('./mock')).mockGetDevices();
  return httpGet<IDeviceResponse[]>($Endpoints.devices);
};

export const getDeviceReadings = async (
  deviceId: string,
  metric: Metric,
  readingWindow: ReadingWindow,
): Promise<IReadingSeriesResponse> => {
  if (USE_MOCK) return (await import('./mock')).mockGetDeviceReadings(deviceId, metric, readingWindow);
  return httpGet<IReadingSeriesResponse>($Endpoints.deviceReadings(deviceId), { metric, window: readingWindow });
};

export const getFleetReadings = async (
  metric: Metric,
  readingWindow: ReadingWindow,
): Promise<IFleetReadingsResponse> => {
  if (USE_MOCK) return (await import('./mock')).mockGetFleetReadings(metric, readingWindow);
  return httpGet<IFleetReadingsResponse>($Endpoints.readings, { metric, window: readingWindow });
};
