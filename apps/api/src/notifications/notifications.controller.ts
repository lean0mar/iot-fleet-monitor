import { Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { IFailedNotificationResponse, IRetriedNotificationsResponse } from '@fleet/contracts';
import { API_TAGS } from '@api/api-docs/constants/index.js';
import { SessionGuard } from '@api/sessions/guards/session.guard.js';
import { NotificationsService } from './notifications.service.js';
import { NotificationsSwagger } from './swagger/index.js';

@ApiTags(API_TAGS.Notifications)
@UseGuards(SessionGuard)
@Controller('notifications/failed')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @NotificationsSwagger.findFailed()
  findFailed(): Promise<IFailedNotificationResponse[]> {
    return this.notificationsService.findFailed();
  }

  @Post('retry')
  @HttpCode(HttpStatus.ACCEPTED)
  @NotificationsSwagger.retryFailed()
  retryFailed(): Promise<IRetriedNotificationsResponse> {
    return this.notificationsService.retryFailed();
  }
}
