import { COMMAND_INTERVAL_LIMITS_MS } from '@fleet/contracts';
import { MS_PER_SECOND } from '@/modules/core/constants';

export const INTERVAL_LIMITS_SECONDS = {
  min: COMMAND_INTERVAL_LIMITS_MS.min / MS_PER_SECOND,
  max: COMMAND_INTERVAL_LIMITS_MS.max / MS_PER_SECOND,
} as const;

export const INTERVAL_FIELD_ERROR = `Enter a whole number from ${INTERVAL_LIMITS_SECONDS.min} to ${INTERVAL_LIMITS_SECONDS.max}.`;
