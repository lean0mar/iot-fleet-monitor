import { act, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { ElapsedSince } from '../components';
import { createClock } from './clock';

describe('shared clock', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('runs one interval for every subscriber and stops it with the last one', () => {
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval');
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');
    const clock = createClock(1_000);
    const listeners = Array.from({ length: 50 }, () => vi.fn());

    const unsubscribers = listeners.map((listener) => clock.subscribe(listener));
    expect(setIntervalSpy).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1_000);
    for (const listener of listeners) expect(listener).toHaveBeenCalledTimes(1);

    for (const unsubscribe of unsubscribers) unsubscribe();
    expect(clearIntervalSpy).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(5_000);
    for (const listener of listeners) expect(listener).toHaveBeenCalledTimes(1);
  });

  it('moves the snapshot forward on every tick', () => {
    const clock = createClock(1_000);
    const unsubscribe = clock.subscribe(() => undefined);
    const before = clock.getSnapshot();

    vi.advanceTimersByTime(1_000);
    expect(clock.getSnapshot()).toBe(before + 1_000);
    unsubscribe();
  });

  it('keeps many elapsed labels on a single interval', () => {
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval');
    const since = new Date(Date.now() - 10_000).toISOString();
    const keys = Array.from({ length: 20 }, (_, index) => `elapsed-${index}`);

    render(
      <ul>
        {keys.map((key) => (
          <li key={key}>
            <ElapsedSince since={since} />
          </li>
        ))}
      </ul>,
    );
    expect(screen.getAllByText('10s ago')).toHaveLength(20);
    expect(setIntervalSpy).toHaveBeenCalledTimes(1);

    act(() => vi.advanceTimersByTime(2_000));
    expect(screen.getAllByText('12s ago')).toHaveLength(20);
  });
});
