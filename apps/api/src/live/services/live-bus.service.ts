import { Inject, Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { type LiveEvent, parseLiveEvent } from '@fleet/contracts';
import { Redis } from 'ioredis';
import { type Observable, Subject } from 'rxjs';
import {
  LIVE_EVENTS_CHANNEL,
  LIVE_MESSAGES,
  LIVE_REDIS_PUBLISHER,
  LIVE_REDIS_SUBSCRIBER,
} from '../constants/live.constants.js';

@Injectable()
export class LiveBusService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(LiveBusService.name);
  private readonly events = new Subject<LiveEvent>();
  private subscription: Promise<void> | null = null;

  constructor(
    @Inject(LIVE_REDIS_PUBLISHER) private readonly publisher: Redis,
    @Inject(LIVE_REDIS_SUBSCRIBER) private readonly subscriber: Redis,
  ) {}

  get stream(): Observable<LiveEvent> {
    return this.events.asObservable();
  }

  onModuleInit(): void {
    this.subscriber.on('message', (_channel: string, message: string) => this.forward(message));
    this.subscriber.on('ready', () => this.ensureSubscribed());
    this.ensureSubscribed();
  }

  async onModuleDestroy(): Promise<void> {
    this.events.complete();
    await Promise.allSettled([this.publisher.quit(), this.subscriber.quit()]);
  }

  async publish(event: LiveEvent): Promise<void> {
    await this.publisher.publish(LIVE_EVENTS_CHANNEL, JSON.stringify(event));
  }

  private ensureSubscribed(): void {
    this.subscription ??= this.subscribe();
  }

  private async subscribe(): Promise<void> {
    try {
      await this.subscriber.subscribe(LIVE_EVENTS_CHANNEL);
    } catch (error) {
      this.logger.error(LIVE_MESSAGES.SUBSCRIBE_FAILED, error);
      this.subscription = null;
    }
  }

  private forward(message: string): void {
    const event = parseLiveEvent(this.decode(message));
    if (!event) {
      this.logger.warn(LIVE_MESSAGES.INVALID_EVENT);
      return;
    }
    this.events.next(event);
  }

  private decode(message: string): unknown {
    try {
      return JSON.parse(message);
    } catch {
      return null;
    }
  }
}
