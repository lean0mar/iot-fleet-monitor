import { useCallback } from 'react';
import type { IFleetReadingsResponse, IReadingPoint } from '@fleet/contracts';
import { NO_POINTS, PRIMARY_METRIC, SPARKLINE_WINDOW } from '../constants';
import { useFleetReadings } from './useFleetReadings';

export const useDeviceSparkline = (deviceId: string) => {
  const selectSeries = useCallback(
    (data: IFleetReadingsResponse): IReadingPoint[] => data.series[deviceId] ?? NO_POINTS,
    [deviceId],
  );
  const {
    fleetReadings,
    isGettingFleetReadings,
    isRefetchingFleetReadings,
    isRetryingFleetReadings,
    isFleetReadingsError,
    fleetReadingsError,
    refetchFleetReadings,
  } = useFleetReadings(PRIMARY_METRIC, SPARKLINE_WINDOW, selectSeries);

  return {
    isGettingDeviceSparkline: isGettingFleetReadings,
    isRefetchingDeviceSparkline: isRefetchingFleetReadings,
    isRetryingDeviceSparkline: isRetryingFleetReadings,
    isDeviceSparklineError: isFleetReadingsError,
    deviceSparklineError: fleetReadingsError,
    refetchDeviceSparkline: refetchFleetReadings,

    deviceSparkline: fleetReadings,
  };
};
