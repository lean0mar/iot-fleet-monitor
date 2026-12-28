import { MS_PER_SECOND } from '@/modules/core/constants';
import { INTERVAL_LIMITS_SECONDS } from '../constants';

export const parseIntervalSeconds = (value: string): number | null => {
  const seconds = Number(value);
  const isInRange =
    Number.isInteger(seconds) && seconds >= INTERVAL_LIMITS_SECONDS.min && seconds <= INTERVAL_LIMITS_SECONDS.max;
  return isInRange ? seconds * MS_PER_SECOND : null;
};
