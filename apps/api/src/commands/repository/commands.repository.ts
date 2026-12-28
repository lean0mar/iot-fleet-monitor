import { Injectable } from '@nestjs/common';
import { COMMAND_STATUS } from '@fleet/contracts';
import { PrismaService } from '@api/prisma/prisma.service.js';
import { CommandsMapper } from '../mappers/commands.mapper.js';
import type { CommandAddress, CommandCreateData, CommandRecord, CommandResolution } from '../types/commands.types.js';

@Injectable()
export class CommandsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CommandCreateData): Promise<CommandRecord> {
    const command = await this.prisma.deviceCommand.create({
      data: {
        deviceId: data.deviceId,
        name: CommandsMapper.toDbName(data.name),
        intervalMs: data.intervalMs,
        sentBy: data.sentBy,
        issuedAt: data.issuedAt,
      },
    });
    return CommandsMapper.toRecord(command);
  }

  async findRecent(deviceId: string, limit: number): Promise<CommandRecord[]> {
    const commands = await this.prisma.deviceCommand.findMany({
      where: { deviceId },
      orderBy: [{ issuedAt: 'desc' }, { id: 'desc' }],
      take: limit,
    });
    return commands.map((command) => CommandsMapper.toRecord(command));
  }

  async resolvePending(
    { id, tenant, deviceId, name }: CommandAddress,
    resolution: CommandResolution,
  ): Promise<CommandRecord | null> {
    const [command] = await this.prisma.deviceCommand.updateManyAndReturn({
      where: {
        id,
        deviceId,
        name: CommandsMapper.toDbName(name),
        status: CommandsMapper.toDbStatus(COMMAND_STATUS.Pending),
        device: { tenant },
      },
      data: CommandsMapper.toResolutionData(resolution),
    });
    return command ? CommandsMapper.toRecord(command) : null;
  }

  async resolveOverdue(issuedUntil: Date, resolution: CommandResolution): Promise<CommandRecord[]> {
    const commands = await this.prisma.deviceCommand.updateManyAndReturn({
      where: { status: CommandsMapper.toDbStatus(COMMAND_STATUS.Pending), issuedAt: { lte: issuedUntil } },
      data: CommandsMapper.toResolutionData(resolution),
    });
    return commands.map((command) => CommandsMapper.toRecord(command));
  }
}
