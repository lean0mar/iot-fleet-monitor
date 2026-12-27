import { getFleetSimulation } from '@/modules/core/mocks';
import { $LiveSourceState } from '../constants';
import type { ILiveSource, LiveMessageListener } from '../interfaces';

export class MockLiveSource implements ILiveSource {
  readyState: number = $LiveSourceState.Connecting;
  onopen: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  private readonly listeners = new Map<string, Set<LiveMessageListener>>();
  private readonly unsubscribe: () => void;

  constructor() {
    this.unsubscribe = getFleetSimulation().subscribe((event) => {
      const message = new MessageEvent<string>(event.type, { data: JSON.stringify(event.data) });
      for (const listener of this.listeners.get(event.type) ?? []) listener(message);
    });
    setTimeout(() => {
      if (this.readyState === $LiveSourceState.Closed) return;
      this.readyState = $LiveSourceState.Open;
      this.onopen?.(new Event('open'));
    }, 0);
  }

  addEventListener(type: string, listener: LiveMessageListener): void {
    const set = this.listeners.get(type) ?? new Set<LiveMessageListener>();
    set.add(listener);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, listener: LiveMessageListener): void {
    this.listeners.get(type)?.delete(listener);
  }

  close(): void {
    this.readyState = $LiveSourceState.Closed;
    this.unsubscribe();
    this.listeners.clear();
  }
}
