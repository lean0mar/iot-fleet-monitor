import { DEVICE_AREA_LIST_CLASSES, DEVICE_GRID_SKELETON_AREAS } from '../../constants';
import { LoadingDeviceArea } from './LoadingDeviceArea';

export const LoadingDeviceGrid = () => (
  <div role="status" aria-busy="true" aria-label="Loading devices" className={DEVICE_AREA_LIST_CLASSES}>
    {DEVICE_GRID_SKELETON_AREAS.map(({ key, cardKeys }) => (
      <LoadingDeviceArea key={key} cardKeys={cardKeys} />
    ))}
  </div>
);
