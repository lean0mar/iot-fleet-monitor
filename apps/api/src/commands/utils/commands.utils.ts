import { COMMAND_NAMES } from '@fleet/contracts';
import type { CommandCreateData, CommandRequest } from '../types/commands.types.js';

export const buildCommandCreateData = (
  deviceId: string,
  { name, intervalMs }: CommandRequest,
  sentBy: string,
  issuedAt: Date,
): CommandCreateData => ({
  deviceId,
  name,
  intervalMs: name === COMMAND_NAMES.SetInterval ? (intervalMs ?? null) : null,
  sentBy,
  issuedAt,
});
