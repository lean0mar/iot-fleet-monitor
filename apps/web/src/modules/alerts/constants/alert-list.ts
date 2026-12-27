import { ALERTS_DEVICE_HISTORY_LIMIT, ALERTS_PANEL_LIMIT } from './pagination';

export const ALERT_LIST_CLASSES = 'flex flex-col gap-2';

export const ALERT_ITEM_BOX_CLASSES = 'flex w-full flex-col gap-1 rounded-lg border px-3 py-2.5';

export const ALERT_HISTORY_LIST_CLASSES = 'divide-y divide-ink-700 rounded-lg border border-ink-700';

export const ALERT_HISTORY_ROW_CLASSES = 'flex items-center justify-between gap-3 px-3 py-2.5 text-sm';

export const ALERT_LIST_SKELETON_KEYS = Array.from(
  { length: ALERTS_PANEL_LIMIT },
  (_, index) => `alert-skeleton-${index}`,
);

export const ALERT_HISTORY_SKELETON_KEYS = Array.from(
  { length: ALERTS_DEVICE_HISTORY_LIMIT },
  (_, index) => `alert-history-skeleton-${index}`,
);
