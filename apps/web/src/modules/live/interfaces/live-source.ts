export type LiveMessageListener = (event: MessageEvent<string>) => void;

export interface ILiveSource {
  readonly readyState: number;
  onopen: ((event: Event) => void) | null;
  onerror: ((event: Event) => void) | null;
  addEventListener(type: string, listener: LiveMessageListener): void;
  removeEventListener(type: string, listener: LiveMessageListener): void;
  close(): void;
}
