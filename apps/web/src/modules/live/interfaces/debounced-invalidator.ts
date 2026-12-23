import type { QueryKey } from '@tanstack/react-query';

export interface IDebouncedInvalidator {
  invalidate: (queryKeys: readonly QueryKey[]) => void;
  cancel: () => void;
}

export interface IDebounceTiming {
  waitMs: number;
  maxWaitMs: number;
}
