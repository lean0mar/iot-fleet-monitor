import { InlineState } from '@/modules/core/components';
import { useSelectedDevice } from '@/modules/core/hooks';
import { FLEET_LOAD_ERROR_DESCRIPTION, FLEET_LOAD_ERROR_TITLE } from '../constants';
import { useDevices } from '../hooks';
import { DeviceGrid } from './DeviceGrid';
import { LoadingDeviceGrid } from './loaders';

const DevicesBody = () => {
  const { devices, isGettingDevices, isRetryingDevices, isDevicesError, refetchDevices } = useDevices();
  const { openDevice } = useSelectedDevice();

  if (isGettingDevices && !isRetryingDevices) return <LoadingDeviceGrid />;
  if (isDevicesError || isRetryingDevices)
    return (
      <InlineState
        tone="error"
        title={FLEET_LOAD_ERROR_TITLE}
        description={FLEET_LOAD_ERROR_DESCRIPTION}
        isRetrying={isRetryingDevices}
        onRetry={() => void refetchDevices()}
      />
    );
  if (!devices) return null;
  if (devices.length === 0)
    return <InlineState title="No devices yet" description="Run the seed to provision the demo fleet." />;

  return <DeviceGrid devices={devices} onOpen={openDevice} />;
};

export const DevicesSection = () => (
  <section aria-label="Devices">
    <DevicesBody />
  </section>
);
