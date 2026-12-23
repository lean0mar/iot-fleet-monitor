import clsx from 'clsx';
import { DEVICE_STATE_DISPLAY_MAP } from '../constants';
import type { DeviceState } from '../interfaces';

interface IStatusPillProps {
  state: DeviceState;
}

export const StatusPill = ({ state }: IStatusPillProps) => {
  const { label, pillClass } = DEVICE_STATE_DISPLAY_MAP[state];

  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium', pillClass)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
};
