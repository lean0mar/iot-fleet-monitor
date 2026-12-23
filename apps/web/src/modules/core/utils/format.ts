import type { Metric } from '@fleet/contracts';
import { DISPLAY_LOCALE, getMetricDisplay, MS_PER_HOUR, MS_PER_MINUTE, MS_PER_SECOND } from '../constants';

export const formatNumber = (metric: Metric, value: number): string => value.toFixed(getMetricDisplay(metric).decimals);

export const formatValue = (metric: Metric, value: number): string =>
  `${formatNumber(metric, value)} ${getMetricDisplay(metric).unit}`.trimEnd();

export const formatDuration = (ms: number): string => {
  const safe = Math.max(0, ms);
  if (safe < MS_PER_MINUTE) return `${Math.floor(safe / MS_PER_SECOND)}s`;
  if (safe < MS_PER_HOUR)
    return `${Math.floor(safe / MS_PER_MINUTE)}m ${Math.floor((safe % MS_PER_MINUTE) / MS_PER_SECOND)}s`;
  return `${Math.floor(safe / MS_PER_HOUR)}h ${Math.floor((safe % MS_PER_HOUR) / MS_PER_MINUTE)}m`;
};

const JUST_NOW_MS = 5_000;
const JUST_NOW = 'just now';

export const formatSince = (iso: string, now: number): string => formatDuration(now - new Date(iso).getTime());

export const formatElapsed = (iso: string, now: number): string =>
  now - new Date(iso).getTime() < JUST_NOW_MS ? JUST_NOW : formatSince(iso, now);

export const formatAgo = (iso: string, now: number): string => {
  const elapsed = formatElapsed(iso, now);
  return elapsed === JUST_NOW ? elapsed : `${elapsed} ago`;
};

export const formatClock = (iso: string): string =>
  new Date(iso).toLocaleTimeString(DISPLAY_LOCALE, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
