import { vi } from 'vitest';
import { $LiveSourceState, $LiveStatus } from '../constants';
import type { ILiveConnectionTiming, ILiveSource, LiveMessageListener } from '../interfaces';
import { createLiveConnection } from './liveConnection';

const TIMING: ILiveConnectionTiming = { reconnectInitialMs: 100, reconnectMaxMs: 400, flushFallbackMs: 10 };

class TestSource implements ILiveSource {
  readyState: number = $LiveSourceState.Connecting;
  onopen: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  readonly listeners = new Map<string, Set<LiveMessageListener>>();
  readonly close = vi.fn(() => {
    this.readyState = $LiveSourceState.Closed;
  });

  addEventListener(type: string, listener: LiveMessageListener): void {
    const set = this.listeners.get(type) ?? new Set<LiveMessageListener>();
    set.add(listener);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, listener: LiveMessageListener): void {
    this.listeners.get(type)?.delete(listener);
  }

  open(): void {
    this.readyState = $LiveSourceState.Open;
    this.onopen?.(new Event('open'));
  }

  drop(): void {
    this.readyState = $LiveSourceState.Closed;
    this.onerror?.(new Event('error'));
  }

  emit(type: string, data: unknown): void {
    const message = new MessageEvent<string>(type, { data: JSON.stringify(data) });
    for (const listener of this.listeners.get(type) ?? []) listener(message);
  }

  listenerCount(): number {
    return [...this.listeners.values()].reduce((total, set) => total + set.size, 0);
  }
}

const deferred = <T>() => {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
};

const setup = (open: () => Promise<ILiveSource>) => {
  const onStatus = vi.fn();
  const onEvents = vi.fn();
  const onReconnected = vi.fn();
  const connection = createLiveConnection({ open, onStatus, onEvents, onReconnected, timing: TIMING });
  return { connection, onStatus, onEvents, onReconnected };
};

describe('createLiveConnection', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('requestAnimationFrame', undefined);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('doubles the wait between failed attempts up to the maximum', async () => {
    const open = vi.fn(() => Promise.reject(new Error('down')));
    const { connection, onStatus } = setup(open);

    await vi.advanceTimersByTimeAsync(0);
    expect(open).toHaveBeenCalledTimes(1);
    expect(onStatus).toHaveBeenLastCalledWith($LiveStatus.Reconnecting);

    const attemptsAfter = async (ms: number): Promise<number> => {
      await vi.advanceTimersByTimeAsync(ms - 1);
      const before = open.mock.calls.length;
      await vi.advanceTimersByTimeAsync(1);
      expect(open.mock.calls.length).toBe(before + 1);
      return open.mock.calls.length;
    };

    expect(await attemptsAfter(100)).toBe(2);
    expect(await attemptsAfter(200)).toBe(3);
    expect(await attemptsAfter(400)).toBe(4);
    expect(await attemptsAfter(400)).toBe(5);

    connection.close();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(open).toHaveBeenCalledTimes(5);
  });

  it('goes back to the initial wait once a source opens, and reports the reconnection', async () => {
    const sources: TestSource[] = [];
    let failures = 2;
    const open = vi.fn(() => {
      if (failures > 0) {
        failures -= 1;
        return Promise.reject(new Error('down'));
      }
      const source = new TestSource();
      sources.push(source);
      return Promise.resolve<ILiveSource>(source);
    });
    const { connection, onStatus, onReconnected } = setup(open);

    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(100);
    await vi.advanceTimersByTimeAsync(200);
    expect(open).toHaveBeenCalledTimes(3);

    sources[0]?.open();
    expect(onStatus).toHaveBeenLastCalledWith($LiveStatus.Live);
    expect(onReconnected).toHaveBeenCalledTimes(1);

    sources[0]?.drop();
    expect(onStatus).toHaveBeenLastCalledWith($LiveStatus.Reconnecting);
    expect(sources[0]?.close).toHaveBeenCalled();
    expect(sources[0]?.listenerCount()).toBe(0);

    await vi.advanceTimersByTimeAsync(99);
    expect(open).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(1);
    expect(open).toHaveBeenCalledTimes(4);

    connection.close();
  });

  it('does not report a reconnection on the first successful open', async () => {
    const source = new TestSource();
    const { connection, onStatus, onReconnected } = setup(() => Promise.resolve(source));

    await vi.advanceTimersByTimeAsync(0);
    source.open();

    expect(onStatus).toHaveBeenCalledWith($LiveStatus.Live);
    expect(onReconnected).not.toHaveBeenCalled();
    connection.close();
  });

  it('closes a source that resolves after the connection was closed', async () => {
    const pending = deferred<ILiveSource>();
    const open = vi.fn(() => pending.promise);
    const { connection, onStatus } = setup(open);

    connection.close();
    const late = new TestSource();
    pending.resolve(late);
    await vi.advanceTimersByTimeAsync(0);

    expect(late.close).toHaveBeenCalledTimes(1);
    expect(late.listenerCount()).toBe(0);
    expect(late.onopen).toBeNull();

    late.open();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(onStatus).not.toHaveBeenCalled();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('does not retry when an attempt still pending at close time fails', async () => {
    let reject: (reason: Error) => void = () => {};
    const open = vi.fn(
      () =>
        new Promise<ILiveSource>((_, fail) => {
          reject = fail;
        }),
    );
    const { connection, onStatus } = setup(open);

    connection.close();
    reject(new Error('down'));
    await vi.advanceTimersByTimeAsync(1_000);

    expect(onStatus).not.toHaveBeenCalled();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('hands parsed events to the consumer in one batch and skips malformed ones', async () => {
    const source = new TestSource();
    const { connection, onEvents } = setup(() => Promise.resolve(source));
    await vi.advanceTimersByTimeAsync(0);
    source.open();

    const reading = { deviceId: 'd-1', metric: 'temperature', value: 4.2, recordedAt: new Date().toISOString() };
    source.emit('reading', reading);
    source.emit('reading', { deviceId: 'd-1', metric: 'pressure', value: 1, recordedAt: '' });
    source.emit('reading', { ...reading, value: 4.3 });
    await vi.advanceTimersByTimeAsync(10);

    expect(onEvents).toHaveBeenCalledTimes(1);
    expect(onEvents).toHaveBeenCalledWith([
      { type: 'reading', data: reading },
      { type: 'reading', data: { ...reading, value: 4.3 } },
    ]);
    connection.close();
  });
});
