import type { ComponentType } from 'react';

export interface IDeviceSectionProps {
  deviceId: string;
}

export type DeviceSection = ComponentType<IDeviceSectionProps>;
