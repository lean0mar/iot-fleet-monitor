import type { CommandAckPayload } from '@fleet/contracts';

export interface ICommandOutcome {
  status: CommandAckPayload['status'];
  reason?: string;
}

export interface ICommandTarget {
  readonly id: string;
  changeInterval(intervalMs: number): void;
  reboot(): void;
}

export interface ICommandAck {
  name: string;
  payload: CommandAckPayload;
}
