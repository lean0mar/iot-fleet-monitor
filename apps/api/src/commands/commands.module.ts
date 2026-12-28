import { Module } from '@nestjs/common';
import { DevicesModule } from '@api/devices/devices.module.js';
import { CommandsController } from './commands.controller.js';
import { CommandsService } from './commands.service.js';
import { CommandsRepository } from './repository/commands.repository.js';

@Module({
  imports: [DevicesModule],
  controllers: [CommandsController],
  providers: [CommandsService, CommandsRepository],
})
export class CommandsModule {}
