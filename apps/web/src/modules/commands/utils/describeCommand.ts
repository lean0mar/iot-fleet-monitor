import { COMMAND_NAMES, type ICommandResponse } from '@fleet/contracts';
import { MS_PER_SECOND } from '@/modules/core/constants';

export const describeCommand = ({ name, intervalMs }: Pick<ICommandResponse, 'name' | 'intervalMs'>): string => {
  switch (name) {
    case COMMAND_NAMES.SetInterval:
      return intervalMs === null ? 'Change the interval' : `Report every ${intervalMs / MS_PER_SECOND} s`;
    case COMMAND_NAMES.Reboot:
      return 'Reboot';
    default:
      return name;
  }
};
