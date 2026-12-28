import { Injectable, Logger } from '@nestjs/common';
import {
  COMMAND_MAX_AGE_MS,
  COMMAND_STATUS,
  DEVICE_TOPICS,
  type ICommandResponse,
  MS_PER_SECOND,
} from '@fleet/contracts';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import { AppException } from '@api/common/exceptions/app.exception.js';
import { withTimeout } from '@api/common/utils/index.js';
import { DevicesService } from '@api/devices/devices.service.js';
import { MqttPublisherService } from '@api/mqtt/services/mqtt-publisher.service.js';
import {
  COMMAND_FAILURE_REASONS,
  COMMAND_PUBLISH_TIMEOUT_MS,
  COMMANDS_ERRORS,
  COMMANDS_MESSAGES,
  RECENT_COMMANDS_LIMIT,
} from './constants/commands.constants.js';
import { CommandsMapper } from './mappers/commands.mapper.js';
import { CommandsRepository } from './repository/commands.repository.js';
import type { CommandRecord, CommandRequest } from './types/commands.types.js';
import { buildCommandCreateData } from './utils/commands.utils.js';

@Injectable()
export class CommandsService {
  private readonly logger = new Logger(CommandsService.name);

  constructor(
    private readonly commandsRepository: CommandsRepository,
    private readonly devicesService: DevicesService,
    private readonly mqttPublisherService: MqttPublisherService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async findRecent(deviceId: string): Promise<ICommandResponse[]> {
    await this.devicesService.assertExists(deviceId);
    const commands = await this.commandsRepository.findRecent(deviceId, RECENT_COMMANDS_LIMIT);
    return commands.map((command) => CommandsMapper.toResponse(command));
  }

  async send(
    deviceId: string,
    request: CommandRequest,
    sentBy: string,
    issuedAt = new Date(),
  ): Promise<ICommandResponse> {
    const device = await this.devicesService.findOne(deviceId);
    if (!device.online) throw new AppException(COMMANDS_ERRORS.DEVICE_OFFLINE);

    const command = await this.commandsRepository.create(buildCommandCreateData(deviceId, request, sentBy, issuedAt));
    const response = CommandsMapper.toResponse(command);
    this.eventEmitter.emit(DOMAIN_EVENTS.CommandChanged, response);
    await this.publish(device.tenant, command);
    return response;
  }

  private async publish(tenant: string, command: CommandRecord): Promise<void> {
    const { id, deviceId, name } = command;
    const delivery = this.mqttPublisherService.publish(
      DEVICE_TOPICS.command(tenant, deviceId, name),
      CommandsMapper.toDevicePayload(command),
      COMMAND_MAX_AGE_MS / MS_PER_SECOND,
    );
    try {
      const confirmed = await withTimeout(
        delivery.then(() => true),
        COMMAND_PUBLISH_TIMEOUT_MS,
        false,
      );
      if (confirmed) this.logger.log(COMMANDS_MESSAGES.SENT(name, deviceId, id));
      else this.logger.warn(COMMANDS_MESSAGES.UNCONFIRMED(name, deviceId, id));
    } catch (error) {
      this.logger.error(COMMANDS_MESSAGES.NOT_SENT(name, deviceId, id), error);
      const failed = await this.commandsRepository.resolvePending(
        { id, tenant, deviceId, name },
        { status: COMMAND_STATUS.Failed, reason: COMMAND_FAILURE_REASONS.NotSent, resolvedAt: new Date() },
      );
      if (failed) this.eventEmitter.emit(DOMAIN_EVENTS.CommandChanged, CommandsMapper.toResponse(failed));
      throw new AppException(COMMANDS_ERRORS.NOT_SENT);
    }
  }
}
