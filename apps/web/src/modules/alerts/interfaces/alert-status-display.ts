import type { InlineStateTone } from '@/modules/core/interfaces';

export interface IAlertStatusDisplay {
  title: string;
  error: string;
  empty: string;
  emptyTone: InlineStateTone;
  hasCount: boolean;
  itemClass: string;
  timeClass: string;
}
