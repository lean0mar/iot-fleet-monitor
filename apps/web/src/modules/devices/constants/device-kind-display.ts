import { DEVICE_KINDS, type DeviceKind } from '@fleet/contracts';
import { isKeyOf } from '@/modules/core/utils';
import type { IDeviceKindDisplay } from '../interfaces';

export const DEVICE_KIND_DISPLAY_MAP: Readonly<Record<DeviceKind, IDeviceKindDisplay>> = {
  [DEVICE_KINDS.ColdRoom]: { kind: 'Cold room' },
  [DEVICE_KINDS.Freezer]: { kind: 'Freezer' },
  [DEVICE_KINDS.Ambient]: { kind: 'Ambient sensor' },
};

export const getDeviceKindDisplay = (value: string): IDeviceKindDisplay =>
  isKeyOf(DEVICE_KIND_DISPLAY_MAP, value) ? DEVICE_KIND_DISPLAY_MAP[value] : { kind: value };
