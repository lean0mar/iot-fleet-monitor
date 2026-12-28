import type { COMMAND_STATUS, CommandName, CommandStatus } from '@fleet/contracts';

export type CommandRequest = {
  name: CommandName;
  intervalMs?: number;
};

export type CommandCreateData = {
  deviceId: string;
  name: CommandName;
  intervalMs: number | null;
  sentBy: string;
  issuedAt: Date;
};

export type CommandAddress = {
  id: string;
  tenant: string;
  deviceId: string;
  name: CommandName;
};

export type CommandResolution = {
  status: Exclude<CommandStatus, typeof COMMAND_STATUS.Pending>;
  reason: string | null;
  resolvedAt: Date;
};

export type CommandRecord = {
  id: string;
  deviceId: string;
  name: CommandName;
  intervalMs: number | null;
  status: CommandStatus;
  reason: string | null;
  sentBy: string | null;
  issuedAt: Date;
  resolvedAt: Date | null;
};
