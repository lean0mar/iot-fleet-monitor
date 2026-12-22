import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { METRICS, READING_WINDOWS, type Metric, type ReadingWindow } from '@fleet/contracts';

export class ReadingsQueryDto {
  @ApiProperty({ enum: Object.values(METRICS), example: METRICS.Temperature })
  @IsIn(Object.values(METRICS))
  metric: Metric;

  @ApiProperty({ enum: Object.values(READING_WINDOWS), example: READING_WINDOWS.FifteenMinutes })
  @IsIn(Object.values(READING_WINDOWS))
  window: ReadingWindow;
}
