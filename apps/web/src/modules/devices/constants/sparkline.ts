import { type IReadingPoint, READING_WINDOWS, type ReadingWindow } from '@fleet/contracts';

export const SPARKLINE_WINDOW: ReadingWindow = READING_WINDOWS.FifteenMinutes;

export const NO_POINTS: IReadingPoint[] = [];

export const SPARKLINE_SPAN_HEADROOM = 1.2;

export const SPARKLINE_WIDTH = 240;

export const SPARKLINE_HEIGHT = 52;

export const SPARKLINE_PADDING = 4;

export const SPARKLINE_MIN_SPAN = 3;

export const SPARKLINE_BAND_FILL = 'var(--color-alert)';

export const SPARKLINE_BAND_OPACITY = 0.1;

export const SPARKLINE_STROKE_WIDTH = 1.75;

export const SPARKLINE_DASH = '4 4';

export const SPARKLINE_DOT_RADIUS = 2.75;

export const SPARKLINE_MIN_POINTS = 2;

export const SPARKLINE_COORDINATE_DECIMALS = 1;
