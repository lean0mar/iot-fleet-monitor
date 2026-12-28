import {
  COMMAND_NAMES,
  COMMAND_STATUS,
  type CommandName,
  type CommandStatus,
  type DeviceCommandPayload,
  type ICommandResponse,
} from '@fleet/contracts';
import type {
  CommandName as DbCommandName,
  CommandStatus as DbCommandStatus,
  DeviceCommand,
  Prisma,
} from '@api/generated/prisma/client.js';
import type { CommandRecord, CommandResolution } from '../types/commands.types.js';

export class CommandsMapper {
  private static readonly NAME_FROM_DB: Readonly<Record<DbCommandName, CommandName>> = {
    SET_INTERVAL: COMMAND_NAMES.SetInterval,
    REBOOT: COMMAND_NAMES.Reboot,
  };

  private static readonly NAME_TO_DB: Readonly<Record<CommandName, DbCommandName>> = {
    [COMMAND_NAMES.SetInterval]: 'SET_INTERVAL',
    [COMMAND_NAMES.Reboot]: 'REBOOT',
  };

  private static readonly STATUS_FROM_DB: Readonly<Record<DbCommandStatus, CommandStatus>> = {
    PENDING: COMMAND_STATUS.Pending,
    DONE: COMMAND_STATUS.Done,
    FAILED: COMMAND_STATUS.Failed,
    EXPIRED: COMMAND_STATUS.Expired,
  };

  private static readonly STATUS_TO_DB: Readonly<Record<CommandStatus, DbCommandStatus>> = {
    [COMMAND_STATUS.Pending]: 'PENDING',
    [COMMAND_STATUS.Done]: 'DONE',
    [COMMAND_STATUS.Failed]: 'FAILED',
    [COMMAND_STATUS.Expired]: 'EXPIRED',
  };

  static toDbName(name: CommandName): DbCommandName {
    return CommandsMapper.NAME_TO_DB[name];
  }

  static toDbStatus(status: CommandStatus): DbCommandStatus {
    return CommandsMapper.STATUS_TO_DB[status];
  }

  static toResolutionData({
    status,
    reason,
    resolvedAt,
  }: CommandResolution): Prisma.DeviceCommandUpdateManyMutationInput {
    return { status: CommandsMapper.toDbStatus(status), reason, resolvedAt };
  }

  static toRecord(command: DeviceCommand): CommandRecord {
    return {
      id: command.id,
      deviceId: command.deviceId,
      name: CommandsMapper.NAME_FROM_DB[command.name],
      intervalMs: command.intervalMs,
      status: CommandsMapper.STATUS_FROM_DB[command.status],
      reason: command.reason,
      sentBy: command.sentBy,
      issuedAt: command.issuedAt,
      resolvedAt: command.resolvedAt,
    };
  }

  static toDevicePayload(record: CommandRecord): DeviceCommandPayload {
    return {
      commandId: record.id,
      issuedAt: record.issuedAt.getTime(),
      params: record.intervalMs === null ? {} : { intervalMs: record.intervalMs },
    };
  }

  static toResponse(record: CommandRecord): ICommandResponse {
    return {
      id: record.id,
      deviceId: record.deviceId,
      name: record.name,
      intervalMs: record.intervalMs,
      status: record.status,
      reason: record.reason,
      sentBy: record.sentBy,
      issuedAt: record.issuedAt.toISOString(),
      resolvedAt: record.resolvedAt?.toISOString() ?? null,
    };
  }
}
