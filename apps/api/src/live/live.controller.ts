import { Controller, Sse, type MessageEvent } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Observable } from 'rxjs';
import { API_TAGS } from '@api/api-docs/constants/index.js';
import { LIVE_ROUTE } from '@api/common/constants/index.js';
import { LiveService } from './live.service.js';
import { LiveSwagger } from './swagger/live.swagger.js';

@ApiTags(API_TAGS.Live)
@Controller(LIVE_ROUTE)
export class LiveController {
  constructor(private readonly liveService: LiveService) {}

  @Sse()
  @LiveSwagger.stream()
  stream(): Observable<MessageEvent> {
    return this.liveService.stream();
  }
}
