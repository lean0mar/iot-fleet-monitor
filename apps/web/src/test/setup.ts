import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { useLiveStore } from '@/modules/live/store/live.store';
import { FakeEventSource } from './fake-event-source';
import { server } from './server';

class NoopResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

const ASYNC_UTIL_TIMEOUT_MS = 10_000;

configure({ asyncUtilTimeout: ASYNC_UTIL_TIMEOUT_MS });

Object.assign(globalThis, { EventSource: FakeEventSource, ResizeObserver: NoopResizeObserver });
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null });

const DIALOG_FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

if (!HTMLDialogElement.prototype.showModal) {
  const focusBeforeOpen = new WeakMap<HTMLDialogElement, Element | null>();

  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    focusBeforeOpen.set(this, document.activeElement);
    this.setAttribute('open', '');
    const target = this.querySelector('[autofocus]') ?? this.querySelector(DIALOG_FOCUSABLE);
    if (target instanceof HTMLElement) target.focus();
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    const previous = focusBeforeOpen.get(this);
    focusBeforeOpen.delete(this);
    if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    this.dispatchEvent(new Event('close'));
  };
  document.addEventListener('keydown', (event) => {
    const topModal = Array.from(document.querySelectorAll('dialog[open]')).at(-1);
    if (event.key !== 'Escape' || !(topModal instanceof HTMLDialogElement)) return;
    if (topModal.dispatchEvent(new Event('cancel', { cancelable: true }))) topModal.close();
  });
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  FakeEventSource.instances = [];
  FakeEventSource.pendingOpenFailures = 0;
  vi.useRealTimers();
  useLiveStore.getState().reset();
});
afterAll(() => server.close());
