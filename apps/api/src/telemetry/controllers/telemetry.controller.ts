import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { IFleetReadingsResponse, IReadingSeriesResponse } from '@fleet/contracts';
import { API_TAGS } from '@api/api-docs/constants/index.js';
import { DeviceIdPipe } from '@api/common/pipes/device-id.pipe.js';
import { ReadingsQueryDto } from '../dtos/readings-query.dto.js';
import { TelemetrySwagger } from '../swagger/index.js';
import { TelemetryService } from '../telemetry.service.js';

@ApiTags(API_TAGS.Telemetry)
@Controller()
export class TelemetryController {
  constructor(private readonly telemetryService: TelemetryService) {}

  @Get('readings')
  @TelemetrySwagger.findFleetSeries()
  findFleetSeries(@Query() query: ReadingsQueryDto): Promise<IFleetReadingsResponse> {
    return this.telemetryService.findFleetSeries(query.metric, query.window);
  }

  @Get('devices/:deviceId/readings')
  @TelemetrySwagger.findSeries()
  findSeries(
    @Param('deviceId', DeviceIdPipe) deviceId: string,
    @Query() query: ReadingsQueryDto,
  ): Promise<IReadingSeriesResponse> {
    return this.telemetryService.findSeries(deviceId, query.metric, query.window);
  }
}
