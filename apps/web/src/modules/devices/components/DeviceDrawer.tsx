import { type ReactNode, useEffect, useRef } from 'react';
import type { IDeviceResponse } from '@fleet/contracts';
import { InlineState } from '@/modules/core/components';
import { useSelectedDevice } from '@/modules/core/hooks';
import { DEVICE_DRAWER_TITLE_ID, FLEET_LOAD_ERROR_DESCRIPTION, FLEET_LOAD_ERROR_TITLE } from '../constants';
import { useDevices } from '../hooks';
import type { DeviceControlsSection, DeviceSection } from '../interfaces';
import { DeviceDetails } from './DeviceDetails';
import { DeviceDrawerHeader } from './DeviceDrawerHeader';

interface IDeviceDrawerProps {
  controlsSection?: DeviceControlsSection;
  historySection?: DeviceSection;
}

interface IDrawerContentProps {
  deviceId: string;
  device: IDeviceResponse | null;
  isLoadFailed: boolean;
  isRetrying: boolean;
  controlsSection?: DeviceControlsSection;
  historySection?: DeviceSection;
  onClose: () => void;
  onRetry: () => void;
}

interface IDrawerFrameProps {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: ReactNode;
}

const DrawerFrame = ({ title, subtitle, onClose, children }: IDrawerFrameProps) => (
  <div className="flex h-full flex-col">
    <DeviceDrawerHeader titleId={DEVICE_DRAWER_TITLE_ID} title={title} subtitle={subtitle} onClose={onClose} />
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</div>
  </div>
);

const DrawerContent = ({
  deviceId,
  device,
  isLoadFailed,
  isRetrying,
  controlsSection: ControlsSection,
  historySection: HistorySection,
  onClose,
  onRetry,
}: IDrawerContentProps) => {
  if (isLoadFailed)
    return (
      <DrawerFrame title="Device unavailable" subtitle={deviceId} onClose={onClose}>
        <InlineState
          tone="error"
          title={FLEET_LOAD_ERROR_TITLE}
          description={FLEET_LOAD_ERROR_DESCRIPTION}
          isRetrying={isRetrying}
          onRetry={onRetry}
        />
      </DrawerFrame>
    );

  if (!device)
    return (
      <DrawerFrame title="Device not found" subtitle={deviceId} onClose={onClose}>
        <InlineState
          title="This device is not part of the fleet"
          description="The link may be outdated or the device was removed."
        />
      </DrawerFrame>
    );

  return (
    <DrawerFrame title={device.name} subtitle={device.id} onClose={onClose}>
      <DeviceDetails
        key={device.id}
        device={device}
        controls={ControlsSection && <ControlsSection device={device} />}
        history={HistorySection && <HistorySection deviceId={device.id} />}
      />
    </DrawerFrame>
  );
};

export const DeviceDrawer = ({ controlsSection, historySection }: IDeviceDrawerProps) => {
  const { deviceId, closeDevice } = useSelectedDevice();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { devices, isGettingDevices, isRetryingDevices, isDevicesError, refetchDevices } = useDevices();
  const device = devices?.find((candidate) => candidate.id === deviceId) ?? null;
  const isOpen = deviceId !== null && (!isGettingDevices || isRetryingDevices);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      onClose={closeDevice}
      aria-labelledby={DEVICE_DRAWER_TITLE_ID}
      className="fixed inset-y-0 right-0 left-auto m-0 h-full max-h-none w-full max-w-xl border-l border-ink-700 bg-ink-900 p-0 text-ink-100 backdrop:bg-ink-950/70"
    >
      {isOpen && (
        <DrawerContent
          deviceId={deviceId}
          device={device}
          isLoadFailed={isDevicesError || isRetryingDevices}
          isRetrying={isRetryingDevices}
          controlsSection={controlsSection}
          historySection={historySection}
          onClose={closeDevice}
          onRetry={() => void refetchDevices()}
        />
      )}
    </dialog>
  );
};
