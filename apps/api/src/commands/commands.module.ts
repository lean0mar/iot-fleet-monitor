import { Module } from '@nestjs/common';
import { DevicesModule } from '@api/devices/devices.module.js';
import { SessionsModule } from '@api/sessions/sessions.module.js';
import { CommandsService } from './commands.service.js';
import { CommandsController, CommandsMqttController } from './controllers/index.js';
import { CommandsRepository } from './repository/commands.repository.js';
import { CommandExpiryScheduler } from './schedulers/command-expiry.scheduler.js';
import { CommandResultsService } from './services/index.js';

@Module({
  imports: [DevicesModule, SessionsModule],
  controllers: [CommandsController, CommandsMqttController],
  providers: [CommandsService, CommandsRepository, CommandResultsService, CommandExpiryScheduler],
})
export class CommandsModule {}
