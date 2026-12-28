import type { ComponentType } from 'react';
import type { IDeviceResponse } from '@fleet/contracts';

export interface IDeviceSectionProps {
  deviceId: string;
}

export type DeviceSection = ComponentType<IDeviceSectionProps>;

export interface IDeviceControlsSectionProps {
  device: IDeviceResponse;
}

export type DeviceControlsSection = ComponentType<IDeviceControlsSectionProps>;
