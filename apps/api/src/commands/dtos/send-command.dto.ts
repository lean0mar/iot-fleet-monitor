import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, Max, Min, ValidateIf } from 'class-validator';
import { COMMAND_INTERVAL_LIMITS_MS, COMMAND_NAMES, type CommandName } from '@fleet/contracts';

export class SendCommandDto {
  @ApiProperty({ enum: Object.values(COMMAND_NAMES), example: COMMAND_NAMES.SetInterval })
  @IsIn(Object.values(COMMAND_NAMES))
  name!: CommandName;

  @ApiPropertyOptional({
    description: `Required by ${COMMAND_NAMES.SetInterval}`,
    example: 5_000,
    minimum: COMMAND_INTERVAL_LIMITS_MS.min,
    maximum: COMMAND_INTERVAL_LIMITS_MS.max,
  })
  @ValidateIf((command: SendCommandDto) => command.name === COMMAND_NAMES.SetInterval)
  @IsInt()
  @Min(COMMAND_INTERVAL_LIMITS_MS.min)
  @Max(COMMAND_INTERVAL_LIMITS_MS.max)
  intervalMs?: number;
}
