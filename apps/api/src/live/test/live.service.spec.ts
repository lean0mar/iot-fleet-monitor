import type { MessageEvent } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { LIVE_EVENTS, type LiveEvent } from '@fleet/contracts';
import { Subject, type Subscription } from 'rxjs';
import { vi } from 'vitest';
import { HEARTBEAT_EVENT, HEARTBEAT_INTERVAL_MS } from '../constants/live.constants.js';
import { LiveService } from '../live.service.js';
import { LiveBusService } from '../services/live-bus.service.js';

const PRESENCE: LiveEvent = {
  type: LIVE_EVENTS.Presence,
  data: { deviceId: 'freezer-01', online: true, changedAt: '2026-12-15T10:00:00.000Z' },
};

describe('LiveService', () => {
  let bus: Subject<LiveEvent>;
  let received: MessageEvent[];
  let subscription: Subscription;

  beforeEach(async () => {
    vi.useFakeTimers();
    bus = new Subject<LiveEvent>();
    received = [];
    const moduleRef = await Test.createTestingModule({
      providers: [LiveService, { provide: LiveBusService, useValue: { stream: bus.asObservable() } }],
    }).compile();
    const service = moduleRef.get(LiveService);
    subscription = service.stream().subscribe((event) => received.push(event));
  });

  afterEach(() => {
    subscription.unsubscribe();
    vi.useRealTimers();
  });

  it('forwards every bus event with its type and data', () => {
    bus.next(PRESENCE);

    expect(received).toEqual([{ type: LIVE_EVENTS.Presence, data: PRESENCE.data }]);
  });

  it('sends nothing before the first heartbeat interval', () => {
    vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS - 1);

    expect(received).toEqual([]);
  });

  it('merges a heartbeat into the stream on every interval', () => {
    vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS);
    bus.next(PRESENCE);
    vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS);

    expect(received.map((event) => event.type)).toEqual([HEARTBEAT_EVENT, LIVE_EVENTS.Presence, HEARTBEAT_EVENT]);
    expect(received[0]).toEqual({ type: HEARTBEAT_EVENT, data: {} });
  });

  it('completes the stream and stops the heartbeat when the bus completes', () => {
    let completed = false;
    subscription.add(() => {
      completed = true;
    });

    bus.complete();
    vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS * 3);

    expect(completed).toBe(true);
    expect(received).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops the heartbeat once the client unsubscribes', () => {
    subscription.unsubscribe();
    vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS * 3);

    expect(received).toEqual([]);
  });
});
