import {
  COMMAND_NAMES,
  DeviceCommandPayloadSchema,
  SetIntervalParamsSchema,
  isCommandExpired,
  isCommandName,
  parseDeviceTopic,
  type CommandName,
  type DeviceCommandPayload,
} from '@fleet/contracts';
import { COMMAND_OUTCOMES, DEVICE_LOG_MESSAGES, PAYLOAD_ENCODING } from './constants/device.constants.js';
import type { ICommandAck, ICommandOutcome, ICommandTarget } from './interfaces/index.js';
import type { CommandLogger } from './types/device.types.js';

type CommandAction = (params: Record<string, unknown>) => ICommandOutcome;

export class CommandHandler {
  private readonly actions: Readonly<Record<CommandName, CommandAction>> = {
    [COMMAND_NAMES.SetInterval]: (params) => this.changeInterval(params),
    [COMMAND_NAMES.Reboot]: () => this.reboot(),
  };

  constructor(
    private readonly target: ICommandTarget,
    private readonly logger: CommandLogger,
  ) {}

  handle(topic: string, payload: Buffer, now = Date.now()): ICommandAck | null {
    const address = parseDeviceTopic(topic);
    if (!address?.name || address.isAck) return null;

    const parsed = DeviceCommandPayloadSchema.safeParse(this.parseJson(payload));
    if (!parsed.success) {
      this.logger.warn({ deviceId: this.target.id, topic }, DEVICE_LOG_MESSAGES.InvalidCommand);
      return null;
    }

    const outcome = this.execute(address.name, parsed.data, now);
    return { name: address.name, payload: { commandId: parsed.data.commandId, ts: now, ...outcome } };
  }

  private execute(name: string, command: DeviceCommandPayload, now: number): ICommandOutcome {
    if (isCommandExpired(command.issuedAt, now)) {
      this.logger.warn(
        { deviceId: this.target.id, commandId: command.commandId, issuedAt: command.issuedAt },
        DEVICE_LOG_MESSAGES.ExpiredCommand,
      );
      return COMMAND_OUTCOMES.Expired;
    }
    const action = this.findAction(name);
    return action ? action(command.params) : COMMAND_OUTCOMES.UnknownCommand;
  }

  private findAction(name: string): CommandAction | null {
    return isCommandName(name) ? this.actions[name] : null;
  }

  private changeInterval(params: Record<string, unknown>): ICommandOutcome {
    const interval = SetIntervalParamsSchema.safeParse(params);
    if (!interval.success) return COMMAND_OUTCOMES.IntervalOutOfRange;
    this.target.changeInterval(interval.data.intervalMs);
    return COMMAND_OUTCOMES.Done;
  }

  private reboot(): ICommandOutcome {
    this.target.reboot();
    return COMMAND_OUTCOMES.Done;
  }

  private parseJson(payload: Buffer): unknown {
    try {
      return JSON.parse(payload.toString(PAYLOAD_ENCODING));
    } catch {
      return null;
    }
  }
}
