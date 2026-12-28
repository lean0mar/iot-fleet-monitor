import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { ICommandResponse } from '@fleet/contracts';
import { API_TAGS } from '@api/api-docs/constants/index.js';
import { DeviceIdPipe } from '@api/common/pipes/device-id.pipe.js';
import { SessionUsername } from '@api/sessions/decorators/session-username.decorator.js';
import { SessionGuard } from '@api/sessions/guards/session.guard.js';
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
  @UseGuards(SessionGuard)
  @HttpCode(HttpStatus.ACCEPTED)
  @CommandsSwagger.send()
  send(
    @Param('deviceId', DeviceIdPipe) deviceId: string,
    @Body() command: SendCommandDto,
    @SessionUsername() sentBy: string,
  ): Promise<ICommandResponse> {
    return this.commandsService.send(deviceId, command, sentBy);
  }
}
