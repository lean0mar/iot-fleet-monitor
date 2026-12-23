import { hashKey, type QueryClient, type QueryKey } from '@tanstack/react-query';
import type { IDebouncedInvalidator, IDebounceTiming } from '../interfaces';

export const createDebouncedInvalidator = (
  queryClient: QueryClient,
  { waitMs, maxWaitMs }: IDebounceTiming,
): IDebouncedInvalidator => {
  const pending = new Map<string, QueryKey>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let firstRequestAt: number | null = null;

  const reset = (): void => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    firstRequestAt = null;
  };

  const flush = (): void => {
    reset();
    const queryKeys = [...pending.values()];
    pending.clear();
    for (const queryKey of queryKeys) void queryClient.invalidateQueries({ queryKey });
  };

  return {
    invalidate: (queryKeys) => {
      if (queryKeys.length === 0) return;
      for (const queryKey of queryKeys) pending.set(hashKey(queryKey), queryKey);
      const now = Date.now();
      firstRequestAt ??= now;
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(flush, Math.min(waitMs, Math.max(0, firstRequestAt + maxWaitMs - now)));
    },
    cancel: () => {
      reset();
      pending.clear();
    },
  };
};
