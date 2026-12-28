import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  COMMAND_ACK_STATUS,
  COMMAND_MAX_AGE_MS,
  COMMAND_STATUS,
  type CommandAckPayload,
  CommandAckSchema,
  isCommandName,
  parseDeviceTopic,
} from '@fleet/contracts';
import { isUUID } from 'class-validator';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import { retryWithBackoff } from '@api/common/utils/index.js';
import { DevicesService } from '@api/devices/devices.service.js';
import { COMMAND_ACK_RETRY, COMMAND_FAILURE_REASONS, COMMANDS_MESSAGES } from '../constants/commands.constants.js';
import { CommandsMapper } from '../mappers/commands.mapper.js';
import { CommandsRepository } from '../repository/commands.repository.js';
import type { CommandAddress, CommandRecord, CommandResolution } from '../types/commands.types.js';

@Injectable()
export class CommandResultsService {
  private readonly logger = new Logger(CommandResultsService.name);

  constructor(
    private readonly commandsRepository: CommandsRepository,
    private readonly devicesService: DevicesService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async acknowledge(topic: string, payload: unknown, receivedAt = new Date()): Promise<void> {
    const topicAddress = parseDeviceTopic(topic);
    const ack = CommandAckSchema.safeParse(payload);
    if (
      !topicAddress?.isAck ||
      !topicAddress.name ||
      !isCommandName(topicAddress.name) ||
      !ack.success ||
      !isUUID(ack.data.commandId)
    ) {
      this.logger.warn(COMMANDS_MESSAGES.INVALID_ACK(topic));
      return;
    }

    const { tenant, deviceId, name } = topicAddress;
    const command: CommandAddress = { id: ack.data.commandId, tenant, deviceId, name };
    try {
      await this.store(command, this.toResolution(ack.data, receivedAt));
    } catch (error) {
      this.logger.error(COMMANDS_MESSAGES.ACK_FAILED(command.id, COMMAND_ACK_RETRY.attempts), error);
    }
  }

  async expireOverdue(now = new Date()): Promise<void> {
    const expired = await this.commandsRepository.resolveOverdue(new Date(now.getTime() - COMMAND_MAX_AGE_MS), {
      status: COMMAND_STATUS.Expired,
      reason: COMMAND_FAILURE_REASONS.NoAnswer,
      resolvedAt: now,
    });
    for (const command of expired) this.announce(command);
  }

  private async store(address: CommandAddress, resolution: CommandResolution): Promise<void> {
    const command = await retryWithBackoff(
      () => this.commandsRepository.resolvePending(address, resolution),
      COMMAND_ACK_RETRY,
    );
    if (!command) {
      this.logger.debug(COMMANDS_MESSAGES.ACK_IGNORED(address.id));
      return;
    }

    const { intervalMs } = command;
    if (command.status === COMMAND_STATUS.Done && intervalMs !== null) {
      await retryWithBackoff(
        () => this.devicesService.setTelemetryInterval(command.deviceId, intervalMs),
        COMMAND_ACK_RETRY,
      );
    }
    this.announce(command);
  }

  private toResolution({ status, reason }: CommandAckPayload, resolvedAt: Date): CommandResolution {
    return status === COMMAND_ACK_STATUS.Done
      ? { status: COMMAND_STATUS.Done, reason: null, resolvedAt }
      : { status: COMMAND_STATUS.Failed, reason: reason ?? null, resolvedAt };
  }

  private announce(command: CommandRecord): void {
    this.logger.log(COMMANDS_MESSAGES.RESOLVED(command.name, command.deviceId, command.status));
    this.eventEmitter.emit(DOMAIN_EVENTS.CommandChanged, CommandsMapper.toResponse(command));
  }
}
