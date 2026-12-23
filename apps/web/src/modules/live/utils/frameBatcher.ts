import type { IFrameBatcher } from '../interfaces';

export const createFrameBatcher = <T>(onFlush: (items: T[]) => void, fallbackMs: number): IFrameBatcher<T> => {
  let pending: T[] = [];
  let frame: number | null = null;
  let timeout: ReturnType<typeof setTimeout> | null = null;

  const clearScheduled = (): void => {
    if (frame !== null) cancelAnimationFrame(frame);
    if (timeout !== null) clearTimeout(timeout);
    frame = null;
    timeout = null;
  };

  const flush = (): void => {
    clearScheduled();
    const items = pending;
    pending = [];
    if (items.length > 0) onFlush(items);
  };

  const schedule = (): void => {
    if (timeout !== null) return;
    timeout = setTimeout(flush, fallbackMs);
    if (typeof requestAnimationFrame === 'function') frame = requestAnimationFrame(flush);
  };

  return {
    push: (item) => {
      pending.push(item);
      schedule();
    },
    cancel: () => {
      clearScheduled();
      pending = [];
    },
  };
};
