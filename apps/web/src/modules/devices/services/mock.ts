import type {
  IDeviceResponse,
  IFleetReadingsResponse,
  IReadingSeriesResponse,
  Metric,
  ReadingWindow,
} from '@fleet/contracts';
import { ApiError } from '@/modules/core/api';
import { getFleetSimulation, withLatency } from '@/modules/core/mocks';
import { DEVICE_NOT_FOUND_ERROR } from '../constants';

const deviceNotFound = (): ApiError =>
  new ApiError(DEVICE_NOT_FOUND_ERROR.status, DEVICE_NOT_FOUND_ERROR.code, DEVICE_NOT_FOUND_ERROR.message);

export const mockGetDevices = (): Promise<IDeviceResponse[]> => withLatency(() => getFleetSimulation().getDevices());

export const mockGetDeviceReadings = (
  deviceId: string,
  metric: Metric,
  readingWindow: ReadingWindow,
): Promise<IReadingSeriesResponse> =>
  withLatency(() => {
    const simulation = getFleetSimulation();
    if (!simulation.getDevice(deviceId)) throw deviceNotFound();
    return simulation.getSeries(deviceId, metric, readingWindow);
  });

export const mockGetFleetReadings = (metric: Metric, readingWindow: ReadingWindow): Promise<IFleetReadingsResponse> =>
  withLatency(() => getFleetSimulation().getFleetReadings(metric, readingWindow));
