import { READING_WINDOWS, type ReadingWindow } from '@fleet/contracts';
import type { ISegmentedOption } from '../interfaces';

export const READING_WINDOW_OPTIONS: readonly ISegmentedOption<ReadingWindow>[] = [
  { value: READING_WINDOWS.FifteenMinutes, label: '15 min' },
  { value: READING_WINDOWS.OneHour, label: '1 hour' },
  { value: READING_WINDOWS.OneDay, label: '24 hours' },
];
