import { vi } from 'vitest';
import { withTimeout } from '../utils/index.js';

describe('withTimeout', () => {
  afterEach(() => vi.useRealTimers());

  it('returns the task result when it settles in time', async () => {
    await expect(withTimeout(Promise.resolve('done'), 1_000, 'late')).resolves.toBe('done');
  });

  it('returns the fallback when the task never settles', async () => {
    vi.useFakeTimers();
    const pending = withTimeout(new Promise<string>(() => undefined), 1_000, 'late');
    await vi.advanceTimersByTimeAsync(1_000);
    await expect(pending).resolves.toBe('late');
  });
});
