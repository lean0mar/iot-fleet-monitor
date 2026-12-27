import { notifyManager, useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useEffect } from 'react';
import { LIVE_CONNECTION_TIMING, LIVE_INVALIDATION_TIMING } from '../constants';
import { openLiveSource } from '../services';
import { useLiveStore } from '../store/live.store';
import {
  applyLiveEvents,
  createDebouncedInvalidator,
  createLiveConnection,
  invalidationsFor,
  liveReadingsOf,
} from '../utils';

interface ILiveProviderProps {
  children: ReactNode;
}

export const LiveProvider = ({ children }: ILiveProviderProps) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const { setStatus, pushReadings, reset } = useLiveStore.getState();
    const invalidator = createDebouncedInvalidator(queryClient, LIVE_INVALIDATION_TIMING);
    const connection = createLiveConnection({
      open: openLiveSource,
      onStatus: setStatus,
      onEvents: (events) => {
        const readings = liveReadingsOf(events).toReversed();
        notifyManager.batch(() => {
          applyLiveEvents(queryClient, events);
          if (readings.length > 0) notifyManager.schedule(() => pushReadings(readings));
        });
        invalidator.invalidate(invalidationsFor(events));
      },
      onReconnected: () => void queryClient.invalidateQueries(),
      timing: LIVE_CONNECTION_TIMING,
    });

    return () => {
      connection.close();
      invalidator.cancel();
      reset();
    };
  }, [queryClient]);

  return children;
};
