import { QueryClient } from '@tanstack/react-query';
import { vi } from 'vitest';
import { $QueryKeys } from '@/modules/core/api';
import { createDebouncedInvalidator } from './debouncedInvalidator';

describe('createDebouncedInvalidator', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('turns a storm of requests into one invalidation per query', () => {
    const queryClient = new QueryClient();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const invalidator = createDebouncedInvalidator(queryClient, { waitMs: 300, maxWaitMs: 1_000 });

    for (let index = 0; index < 50; index += 1) {
      invalidator.invalidate([$QueryKeys.alertsAll, $QueryKeys.fleetSummary]);
      vi.advanceTimersByTime(5);
    }
    expect(invalidate).not.toHaveBeenCalled();

    vi.advanceTimersByTime(300);
    expect(invalidate).toHaveBeenCalledTimes(2);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: $QueryKeys.alertsAll });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: $QueryKeys.fleetSummary });
  });

  it('still refetches during a storm that never pauses', () => {
    const queryClient = new QueryClient();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const invalidator = createDebouncedInvalidator(queryClient, { waitMs: 300, maxWaitMs: 1_000 });

    for (let index = 0; index < 10; index += 1) {
      invalidator.invalidate([$QueryKeys.fleetSummary]);
      vi.advanceTimersByTime(100);
    }
    expect(invalidate).toHaveBeenCalledTimes(1);
  });

  it('forgets pending requests when cancelled', () => {
    const queryClient = new QueryClient();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const invalidator = createDebouncedInvalidator(queryClient, { waitMs: 300, maxWaitMs: 1_000 });

    invalidator.invalidate([$QueryKeys.fleetSummary]);
    invalidator.cancel();
    vi.advanceTimersByTime(1_000);
    expect(invalidate).not.toHaveBeenCalled();
  });
});
