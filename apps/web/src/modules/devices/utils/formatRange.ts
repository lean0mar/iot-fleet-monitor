import type { IThresholdRule } from '@fleet/contracts';
import { getMetricDisplay } from '@/modules/core/constants';
import { NO_LIMITS_LABEL } from '../constants';

const formatRange = (rule: IThresholdRule): string => {
  const { unit } = getMetricDisplay(rule.metric);
  if (rule.min !== null && rule.max !== null) return `${rule.min} to ${rule.max} ${unit}`;
  if (rule.max !== null) return `below ${rule.max} ${unit}`;
  if (rule.min !== null) return `above ${rule.min} ${unit}`;
  return NO_LIMITS_LABEL;
};

export const formatSafeRange = (rule: IThresholdRule): string => `Safe ${formatRange(rule)}`;
