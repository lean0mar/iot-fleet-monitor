import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { ICommandResponse } from '@fleet/contracts';
import { API_TAGS } from '@api/api-docs/constants/index.js';
import { DeviceIdPipe } from '@api/common/pipes/device-id.pipe.js';
import { CommandsService } from '../commands.service.js';
import { SendCommandDto } from '../dtos/send-command.dto.js';
import { CommandsSwagger } from '../swagger/index.js';

@ApiTags(API_TAGS.Commands)
@Controller('devices/:deviceId/commands')
export class CommandsController {
  constructor(private readonly commandsService: CommandsService) {}

  @Get()
  @CommandsSwagger.findRecent()
  findRecent(@Param('deviceId', DeviceIdPipe) deviceId: string): Promise<ICommandResponse[]> {
    return this.commandsService.findRecent(deviceId);
  }

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @CommandsSwagger.send()
  send(@Param('deviceId', DeviceIdPipe) deviceId: string, @Body() command: SendCommandDto): Promise<ICommandResponse> {
    return this.commandsService.send(deviceId, command);
  }
}
