import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { IAlertResponse, IPaginatedResponse } from '@fleet/contracts';
import { API_TAGS } from '@api/api-docs/constants/index.js';
import { AlertsService } from './alerts.service.js';
import { AlertsQueryDto } from './dtos/alerts-query.dto.js';
import { AlertsSwagger } from './swagger/index.js';

@ApiTags(API_TAGS.Alerts)
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  @AlertsSwagger.findMany()
  findMany(@Query() query: AlertsQueryDto): Promise<IPaginatedResponse<IAlertResponse>> {
    return this.alertsService.findMany(
      { status: query.status, deviceId: query.deviceId },
      { page: query.page, limit: query.limit },
    );
  }
}
