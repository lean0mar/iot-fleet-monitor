import { Skeleton } from '@/modules/core/components';
import { DEVICE_AREA_CARDS_CLASSES, DEVICE_AREA_HEADER_CLASSES, DEVICE_AREA_SECTION_CLASSES } from '../../constants';
import { areaColumnSpan } from '../../utils';
import { LoadingDeviceCard } from './LoadingDeviceCard';

interface ILoadingDeviceAreaProps {
  cardKeys: string[];
}

export const LoadingDeviceArea = ({ cardKeys }: ILoadingDeviceAreaProps) => (
  <div className={DEVICE_AREA_SECTION_CLASSES} style={{ gridColumn: areaColumnSpan(cardKeys.length) }}>
    <div className={DEVICE_AREA_HEADER_CLASSES}>
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-3 w-16" />
    </div>
    <div className={DEVICE_AREA_CARDS_CLASSES}>
      {cardKeys.map((cardKey) => (
        <LoadingDeviceCard key={cardKey} />
      ))}
    </div>
  </div>
);
