import { vi } from 'vitest';
import { createFrameBatcher } from './frameBatcher';

describe('createFrameBatcher', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('hands every item pushed before the next frame to a single flush', () => {
    const flush = vi.fn();
    const batcher = createFrameBatcher<number>(flush, 150);

    for (const value of [1, 2, 3, 4, 5]) batcher.push(value);
    expect(flush).not.toHaveBeenCalled();

    vi.advanceTimersByTime(150);
    expect(flush).toHaveBeenCalledTimes(1);
    expect(flush).toHaveBeenCalledWith([1, 2, 3, 4, 5]);

    batcher.push(6);
    vi.advanceTimersByTime(150);
    expect(flush).toHaveBeenCalledTimes(2);
    expect(flush).toHaveBeenLastCalledWith([6]);
  });

  it('flushes on the fallback timer when no animation frame arrives', () => {
    vi.stubGlobal('requestAnimationFrame', undefined);
    const flush = vi.fn();
    const batcher = createFrameBatcher<string>(flush, 150);

    batcher.push('a');
    batcher.push('b');
    vi.advanceTimersByTime(149);
    expect(flush).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(flush).toHaveBeenCalledWith(['a', 'b']);
    vi.unstubAllGlobals();
  });

  it('drops what is pending when cancelled', () => {
    const flush = vi.fn();
    const batcher = createFrameBatcher<number>(flush, 150);

    batcher.push(1);
    batcher.cancel();
    vi.advanceTimersByTime(500);
    expect(flush).not.toHaveBeenCalled();
  });
});
