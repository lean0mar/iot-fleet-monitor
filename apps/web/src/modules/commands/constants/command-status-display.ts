import { COMMAND_STATUS, type CommandStatus } from '@fleet/contracts';
import { isKeyOf } from '@/modules/core/utils';
import type { ICommandStatusDisplay } from '../interfaces';

export const COMMAND_STATUS_DISPLAY_MAP: Readonly<Record<CommandStatus, ICommandStatusDisplay>> = {
  [COMMAND_STATUS.Pending]: { label: 'Pending', textClass: 'text-warn' },
  [COMMAND_STATUS.Done]: { label: 'Done', textClass: 'text-ok' },
  [COMMAND_STATUS.Failed]: { label: 'Failed', textClass: 'text-alert' },
  [COMMAND_STATUS.Expired]: { label: 'Expired', textClass: 'text-ink-300' },
};

export const getCommandStatusDisplay = (value: string): ICommandStatusDisplay =>
  isKeyOf(COMMAND_STATUS_DISPLAY_MAP, value)
    ? COMMAND_STATUS_DISPLAY_MAP[value]
    : { label: value, textClass: 'text-ink-300' };
