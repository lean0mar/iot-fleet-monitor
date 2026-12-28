import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { COMMAND_EXPIRY_CHECK_INTERVAL_MS, COMMANDS_MESSAGES } from '../constants/commands.constants.js';
import { CommandResultsService } from '../services/index.js';

@Injectable()
export class CommandExpiryScheduler {
  private readonly logger = new Logger(CommandExpiryScheduler.name);

  constructor(private readonly commandResultsService: CommandResultsService) {}

  @Interval(COMMAND_EXPIRY_CHECK_INTERVAL_MS)
  async expireOverdue(): Promise<void> {
    try {
      await this.commandResultsService.expireOverdue();
    } catch (error) {
      this.logger.error(COMMANDS_MESSAGES.EXPIRY_FAILED, error);
    }
  }
}
