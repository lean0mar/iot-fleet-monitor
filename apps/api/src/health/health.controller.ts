import { Controller, Get, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { API_TAGS } from '@api/api-docs/constants/index.js';
import { HealthService } from './health.service.js';
import type { IHealthReport } from './interfaces/health-report.interface.js';
import { HealthSwagger } from './swagger/index.js';

@ApiTags(API_TAGS.Health)
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @HealthSwagger.check()
  async check(@Res({ passthrough: true }) response: Response): Promise<IHealthReport> {
    const { httpStatus, report } = await this.healthService.check();
    response.status(httpStatus);
    return report;
  }
}
