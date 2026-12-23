import clsx from 'clsx';
import { SectionTitle } from '@/modules/core/components';
import {
  AREA_STATUS_TONE_MAP,
  DEVICE_AREA_CARDS_CLASSES,
  DEVICE_AREA_HEADER_CLASSES,
  DEVICE_AREA_SECTION_CLASSES,
} from '../constants';
import type { IDeviceArea } from '../interfaces';
import { areaColumnSpan, describeArea } from '../utils';
import { DeviceCard } from './DeviceCard';

interface IDeviceAreaSectionProps {
  area: IDeviceArea;
  onOpen: (deviceId: string) => void;
}

export const DeviceAreaSection = ({ area, onOpen }: IDeviceAreaSectionProps) => (
  <section
    aria-label={area.name}
    className={DEVICE_AREA_SECTION_CLASSES}
    style={{ gridColumn: areaColumnSpan(area.devices.length) }}
  >
    <header className={DEVICE_AREA_HEADER_CLASSES}>
      <SectionTitle>{area.name}</SectionTitle>
      {describeArea(area.devices).map((status) => (
        <span key={status.label} className={clsx('text-xs', AREA_STATUS_TONE_MAP[status.tone])}>
          {status.label}
        </span>
      ))}
    </header>
    <div className={DEVICE_AREA_CARDS_CLASSES}>
      {area.devices.map((device) => (
        <DeviceCard key={device.id} device={device} onOpen={onOpen} />
      ))}
    </div>
  </section>
);
