import { CLOCK_TICK_MS } from '../constants';
import type { IClock } from '../interfaces';

export const createClock = (tickMs: number): IClock => {
  const listeners = new Set<() => void>();
  let now = Date.now();
  let timer: ReturnType<typeof setInterval> | null = null;

  const tick = (): void => {
    now = Date.now();
    for (const listener of listeners) listener();
  };

  const stop = (): void => {
    if (timer === null) return;
    clearInterval(timer);
    timer = null;
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      if (timer === null) {
        now = Date.now();
        timer = setInterval(tick, tickMs);
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) stop();
      };
    },
    getSnapshot: () => {
      if (timer === null && Date.now() - now >= tickMs) now = Date.now();
      return now;
    },
  };
};

export const sharedClock: IClock = createClock(CLOCK_TICK_MS);
