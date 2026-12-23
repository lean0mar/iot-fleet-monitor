import { $LiveSourceState } from '@/modules/live/constants';
import type { LiveMessageListener } from '@/modules/live/interfaces';

export class FakeEventSource {
  static instances: FakeEventSource[] = [];
  static pendingOpenFailures = 0;

  readyState: number = $LiveSourceState.Connecting;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private readonly listeners = new Map<string, Set<LiveMessageListener>>();

  constructor(readonly url: string) {
    if (FakeEventSource.pendingOpenFailures > 0) {
      FakeEventSource.pendingOpenFailures -= 1;
      throw new Error('EventSource could not be created');
    }
    FakeEventSource.instances.push(this);
    setTimeout(() => this.open(), 0);
  }

  addEventListener(type: string, listener: LiveMessageListener): void {
    const set = this.listeners.get(type) ?? new Set<LiveMessageListener>();
    set.add(listener);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, listener: LiveMessageListener): void {
    this.listeners.get(type)?.delete(listener);
  }

  emit(type: string, data: unknown): void {
    this.emitRaw(type, JSON.stringify(data));
  }

  emitRaw(type: string, raw: string): void {
    const event = new MessageEvent<string>(type, { data: raw });
    for (const listener of this.listeners.get(type) ?? []) listener(event);
  }

  fail(): void {
    this.readyState = $LiveSourceState.Connecting;
    this.onerror?.();
  }

  drop(): void {
    this.readyState = $LiveSourceState.Closed;
    this.onerror?.();
  }

  reopen(): void {
    this.open();
  }

  close(): void {
    this.readyState = $LiveSourceState.Closed;
    FakeEventSource.instances = FakeEventSource.instances.filter((instance) => instance !== this);
  }

  private open(): void {
    if (this.readyState === $LiveSourceState.Closed) return;
    this.readyState = $LiveSourceState.Open;
    this.onopen?.();
  }

  static latest(): FakeEventSource {
    const instance = FakeEventSource.instances.at(-1);
    if (!instance) throw new Error('No EventSource was opened');
    return instance;
  }
}
