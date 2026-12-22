import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@api/api-docs/constants/index.js';
import type { IFleetSummaryResponse } from '@fleet/contracts';
import { FleetSwagger } from './swagger/index.js';
import { FleetService } from './fleet.service.js';

@ApiTags(API_TAGS.Fleet)
@Controller('fleet')
export class FleetController {
  constructor(private readonly fleetService: FleetService) {}

  @Get('summary')
  @FleetSwagger.summary()
  summary(): Promise<IFleetSummaryResponse> {
    return this.fleetService.summary();
  }
}
