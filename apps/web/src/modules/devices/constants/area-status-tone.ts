import type { AreaStatusTone } from '../interfaces';

export const AREA_STATUS_TONE_MAP: Readonly<Record<AreaStatusTone, string>> = {
  normal: 'text-ink-500',
  alert: 'font-medium text-alert',
  offline: 'font-medium text-offline',
};
