import type { StatTone } from '../interfaces/stat-tone';

export const SUMMARY_REFETCH_MS = 5_000;

export const STAT_TONE_MAP: Readonly<Record<StatTone, string>> = {
  default: 'text-ink-100',
  alert: 'text-alert',
  ok: 'text-ok',
};

export const STAT_SKELETON_KEYS = ['alerts', 'online', 'rate', 'resolved'] as const;

export const FLEET_SUMMARY_GRID_CLASSES =
  'grid grid-cols-2 gap-x-3 border-y border-ink-700 lg:grid-cols-4 lg:divide-x lg:divide-ink-700';

export const FLEET_SUMMARY_STAT_CLASSES = 'flex flex-col gap-1 px-5 py-4 first:pl-0';
