import type { IDeviceResponse } from '@fleet/contracts';
import { DEVICE_AREA_LIST_CLASSES } from '../constants';
import { groupByArea } from '../utils';
import { DeviceAreaSection } from './DeviceAreaSection';

interface IDeviceGridProps {
  devices: IDeviceResponse[];
  onOpen: (deviceId: string) => void;
}

export const DeviceGrid = ({ devices, onOpen }: IDeviceGridProps) => (
  <div className={DEVICE_AREA_LIST_CLASSES}>
    {groupByArea(devices).map((area) => (
      <DeviceAreaSection key={area.name} area={area} onOpen={onOpen} />
    ))}
  </div>
);
