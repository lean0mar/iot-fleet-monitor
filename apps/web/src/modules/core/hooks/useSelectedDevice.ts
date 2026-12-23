import { useCallback, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { $SearchParams } from '../constants';
import type { IDeviceSelectionState } from '../interfaces';
import { useSearchParamState } from './useSearchParamState';

const isDeviceSelectionState = (state: unknown): state is IDeviceSelectionState =>
  typeof state === 'object' && state !== null && 'openedFrom' in state && typeof state.openedFrom === 'string';

const pathWithoutDevice = (pathname: string, search: string): string => {
  const params = new URLSearchParams(search);
  params.delete($SearchParams.device);
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
};

export const useSelectedDevice = () => {
  const [deviceId, setDeviceId] = useSearchParamState($SearchParams.device);
  const location = useLocation();
  const locationRef = useRef(location);
  useLayoutEffect(() => {
    locationRef.current = location;
  }, [location]);
  const navigate = useNavigate();
  const { pathname, search, state } = location;
  const isReturningToPrevious =
    isDeviceSelectionState(state) && state.openedFrom === pathWithoutDevice(pathname, search);

  const openDevice = useCallback(
    (id: string) => {
      const current = locationRef.current;
      const params = new URLSearchParams(current.search);
      params.set($SearchParams.device, id);
      const openedFrom: IDeviceSelectionState = { openedFrom: `${current.pathname}${current.search}` };
      void navigate({ pathname: current.pathname, search: `?${params.toString()}` }, { state: openedFrom });
    },
    [navigate],
  );

  const closeDevice = useCallback(() => {
    if (deviceId === null) return;
    if (isReturningToPrevious) {
      void navigate(-1);
      return;
    }
    setDeviceId(null, { replace: true });
  }, [deviceId, isReturningToPrevious, navigate, setDeviceId]);

  return { deviceId, openDevice, closeDevice };
};
