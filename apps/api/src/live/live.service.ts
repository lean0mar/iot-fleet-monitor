import { Injectable, type MessageEvent } from '@nestjs/common';
import { endWith, ignoreElements, interval, map, merge, type Observable, takeUntil } from 'rxjs';
import { HEARTBEAT_EVENT, HEARTBEAT_INTERVAL_MS } from './constants/live.constants.js';
import { LiveBusService } from './services/live-bus.service.js';

@Injectable()
export class LiveService {
  constructor(private readonly liveBusService: LiveBusService) {}

  stream(): Observable<MessageEvent> {
    const bus = this.liveBusService.stream;
    const events = bus.pipe(map((event): MessageEvent => ({ type: event.type, data: event.data })));
    const heartbeat = interval(HEARTBEAT_INTERVAL_MS).pipe(
      takeUntil(bus.pipe(ignoreElements(), endWith(null))),
      map((): MessageEvent => ({ type: HEARTBEAT_EVENT, data: {} })),
    );
    return merge(events, heartbeat);
  }
}
