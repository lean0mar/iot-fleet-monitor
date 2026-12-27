import { vi } from 'vitest';
import { retryWithBackoff } from '../utils/index.js';

const POLICY = { attempts: 3, baseDelayMs: 100 };

describe('retryWithBackoff', () => {
  afterEach(() => vi.useRealTimers());

  it('returns the first successful result without waiting', async () => {
    const task = vi.fn().mockResolvedValue('stored');

    await expect(retryWithBackoff(task, POLICY)).resolves.toBe('stored');
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('waits twice as long before each new attempt', async () => {
    vi.useFakeTimers();
    const task = vi
      .fn()
      .mockRejectedValueOnce(new Error('a'))
      .mockRejectedValueOnce(new Error('b'))
      .mockResolvedValue(1);

    const pending = retryWithBackoff(task, POLICY);
    await vi.advanceTimersByTimeAsync(99);
    expect(task).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(task).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(199);
    expect(task).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);

    await expect(pending).resolves.toBe(1);
    expect(task).toHaveBeenCalledTimes(3);
  });

  it('rethrows the last error once the attempts run out', async () => {
    vi.useFakeTimers();
    const task = vi.fn().mockRejectedValue(new Error('down'));

    const pending = retryWithBackoff(task, POLICY);
    const outcome = expect(pending).rejects.toThrow('down');
    await vi.runAllTimersAsync();

    await outcome;
    expect(task).toHaveBeenCalledTimes(POLICY.attempts);
  });
});
