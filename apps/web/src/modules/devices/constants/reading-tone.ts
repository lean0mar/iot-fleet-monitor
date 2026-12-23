import type { ReadingTone } from '../interfaces';

export const READING_TONE_CLASS_MAP: Readonly<Record<ReadingTone, string>> = {
  alert: 'text-alert',
  current: 'text-ink-100',
  stale: 'text-ink-500',
};
