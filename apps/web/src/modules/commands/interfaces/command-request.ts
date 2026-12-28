import type { COMMAND_NAMES } from '@fleet/contracts';

export type CommandRequest =
  { name: typeof COMMAND_NAMES.SetInterval; intervalMs: number } | { name: typeof COMMAND_NAMES.Reboot };

export interface ISendCommandVariables {
  deviceId: string;
  command: CommandRequest;
}
