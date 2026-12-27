import { EventEmitter } from 'node:events';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { LIVE_EVENTS, type LiveEvent } from '@fleet/contracts';
import { firstValueFrom, take, toArray } from 'rxjs';
import { vi, type Mock } from 'vitest';
import {
  LIVE_EVENTS_CHANNEL,
  LIVE_MESSAGES,
  LIVE_REDIS_PUBLISHER,
  LIVE_REDIS_SUBSCRIBER,
} from '../constants/live.constants.js';
import { LiveBusService } from '../services/live-bus.service.js';

const PRESENCE: LiveEvent = {
  type: LIVE_EVENTS.Presence,
  data: { deviceId: 'freezer-01', online: false, changedAt: '2026-12-15T10:00:00.000Z' },
};

const flushPromises = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

class FakeSubscriber extends EventEmitter {
  readonly subscribe: Mock = vi.fn().mockResolvedValue(1);
  readonly quit: Mock = vi.fn().mockResolvedValue('OK');
}

describe('LiveBusService', () => {
  let publish: Mock;
  let publisherQuit: Mock;
  let subscriber: FakeSubscriber;
  let service: LiveBusService;

  const buildService = async (): Promise<LiveBusService> => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        LiveBusService,
        { provide: LIVE_REDIS_PUBLISHER, useValue: { publish, quit: publisherQuit } },
        { provide: LIVE_REDIS_SUBSCRIBER, useValue: subscriber },
      ],
    }).compile();
    return moduleRef.get(LiveBusService);
  };

  beforeEach(async () => {
    publish = vi.fn().mockResolvedValue(1);
    publisherQuit = vi.fn().mockResolvedValue('OK');
    subscriber = new FakeSubscriber();
    service = await buildService();
    service.onModuleInit();
  });

  it('subscribes to the live events channel on init', () => {
    expect(subscriber.subscribe).toHaveBeenCalledWith(LIVE_EVENTS_CHANNEL);
  });

  it('retries the subscription when the client becomes ready after a failed first subscribe', async () => {
    const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    subscriber = new FakeSubscriber();
    subscriber.subscribe.mockRejectedValueOnce(new Error('connection refused'));
    const recovering = await buildService();
    recovering.onModuleInit();
    await flushPromises();

    subscriber.emit('ready');

    expect(logError).toHaveBeenCalledWith(LIVE_MESSAGES.SUBSCRIBE_FAILED, expect.any(Error));
    expect(subscriber.subscribe).toHaveBeenCalledTimes(2);
    expect(subscriber.subscribe).toHaveBeenLastCalledWith(LIVE_EVENTS_CHANNEL);
    logError.mockRestore();
  });

  it('does not subscribe again on ready once the subscription succeeded', async () => {
    await flushPromises();

    subscriber.emit('ready');

    expect(subscriber.subscribe).toHaveBeenCalledTimes(1);
  });

  it('publishes an event as JSON on the channel', async () => {
    await service.publish(PRESENCE);

    expect(publish).toHaveBeenCalledWith(LIVE_EVENTS_CHANNEL, JSON.stringify(PRESENCE));
  });

  it('lets a publish failure reach the caller', async () => {
    publish.mockRejectedValue(new Error('connection lost'));

    await expect(service.publish(PRESENCE)).rejects.toThrow('connection lost');
  });

  it('forwards valid messages and drops malformed ones', async () => {
    const received = firstValueFrom(service.stream.pipe(take(1), toArray()));

    subscriber.emit('message', LIVE_EVENTS_CHANNEL, 'not json');
    subscriber.emit('message', LIVE_EVENTS_CHANNEL, JSON.stringify({ type: 'command-updated', data: {} }));
    subscriber.emit('message', LIVE_EVENTS_CHANNEL, JSON.stringify(PRESENCE));

    await expect(received).resolves.toEqual([PRESENCE]);
  });

  it('completes the stream and closes both clients on destroy', async () => {
    const completed = firstValueFrom(service.stream.pipe(toArray()));

    await service.onModuleDestroy();

    await expect(completed).resolves.toEqual([]);
    expect(publisherQuit).toHaveBeenCalled();
    expect(subscriber.quit).toHaveBeenCalled();
  });
});
