import type { IDeviceStateDisplay, DeviceState } from '../interfaces';

const IDLE_CARD_CLASS = 'border-ink-700 bg-ink-850 hover:border-ink-500 hover:bg-ink-800';

export const DEVICE_STATE_DISPLAY_MAP: Readonly<Record<DeviceState, IDeviceStateDisplay>> = {
  ok: {
    label: 'Online',
    pillClass: 'bg-ink-750 text-ink-300',
    cardClass: IDLE_CARD_CLASS,
    stroke: 'var(--color-signal)',
    isDashed: false,
    hasLastPoint: true,
  },
  alert: {
    label: 'Alert',
    pillClass: 'bg-alert text-ink-950',
    cardClass: 'border-alert bg-alert/8 hover:bg-alert/12',
    stroke: 'var(--color-alert)',
    isDashed: false,
    hasLastPoint: true,
  },
  offline: {
    label: 'Offline',
    pillClass: 'border border-dashed border-ink-500 text-ink-500',
    cardClass: IDLE_CARD_CLASS,
    stroke: 'var(--color-ink-500)',
    isDashed: true,
    hasLastPoint: false,
  },
};
