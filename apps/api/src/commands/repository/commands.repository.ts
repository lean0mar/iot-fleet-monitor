import { Injectable } from '@nestjs/common';
import { COMMAND_STATUS } from '@fleet/contracts';
import { PrismaService } from '@api/prisma/prisma.service.js';
import { CommandsMapper } from '../mappers/commands.mapper.js';
import type { CommandCreateData, CommandRecord, CommandResolution } from '../types/commands.types.js';

@Injectable()
export class CommandsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CommandCreateData): Promise<CommandRecord> {
    const command = await this.prisma.deviceCommand.create({
      data: {
        deviceId: data.deviceId,
        name: CommandsMapper.toDbName(data.name),
        intervalMs: data.intervalMs,
        issuedAt: data.issuedAt,
      },
    });
    return CommandsMapper.toRecord(command);
  }

  async resolvePending(id: string, resolution: CommandResolution): Promise<CommandRecord | null> {
    const [command] = await this.prisma.deviceCommand.updateManyAndReturn({
      where: { id, status: CommandsMapper.toDbStatus(COMMAND_STATUS.Pending) },
      data: {
        status: CommandsMapper.toDbStatus(resolution.status),
        reason: resolution.reason,
        resolvedAt: resolution.resolvedAt,
      },
    });
    return command ? CommandsMapper.toRecord(command) : null;
  }
}
