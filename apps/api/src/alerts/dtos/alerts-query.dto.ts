import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { ALERT_STATUS, type AlertStatus } from '@fleet/contracts';
import { IsDeviceId } from '@api/common/decorators/is-device-id.decorator.js';
import { PaginationQueryDto } from '@api/common/dtos/pagination-query.dto.js';

export class AlertsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: Object.values(ALERT_STATUS), default: ALERT_STATUS.Open })
  @IsOptional()
  @IsIn(Object.values(ALERT_STATUS))
  status: AlertStatus = ALERT_STATUS.Open;

  @ApiPropertyOptional({ example: 'cold-room-03' })
  @IsOptional()
  @IsDeviceId()
  deviceId?: string;
}
