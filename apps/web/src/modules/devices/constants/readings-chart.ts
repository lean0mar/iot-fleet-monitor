import { DISPLAY_LOCALE } from '@/modules/core/constants';
import type { IChartRow } from '../interfaces';

export const READINGS_CHART_HEIGHT_PX = 320;

export const READINGS_CHART_AVERAGE_KEY = 'avg' satisfies keyof IChartRow;

export const AXIS_TIME_FORMAT = new Intl.DateTimeFormat(DISPLAY_LOCALE, {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export const READINGS_CHART_AXIS_COLOR = 'var(--color-ink-700)';

export const READINGS_CHART_AXIS_TICK = { fill: 'var(--color-ink-500)', fontSize: 12 } as const;

export const READINGS_CHART_MARGIN = { top: 8, right: 8, bottom: 0, left: -12 } as const;

export const READINGS_CHART_GRID_DASH = '2 4';

export const READINGS_CHART_Y_AXIS_WIDTH = 48;

export const READINGS_CHART_TOOLTIP_STYLE = {
  background: 'var(--color-ink-850)',
  border: '1px solid var(--color-ink-700)',
  borderRadius: 8,
} as const;

export const READINGS_CHART_THRESHOLD_COLOR = 'var(--color-alert)';

export const READINGS_CHART_THRESHOLD_DASH = '4 4';

export const READINGS_CHART_SERIES_COLOR = 'var(--color-signal)';

export const READINGS_CHART_BAND_OPACITY = 0.12;

export const READINGS_CHART_LINE_WIDTH = 2;
