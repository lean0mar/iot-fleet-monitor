import { useRef } from 'react';
import { COMMAND_NAMES, type IDeviceResponse } from '@fleet/contracts';
import { isSessionRequiredError } from '@/modules/core/api';
import { SectionTitle, Skeleton } from '@/modules/core/components';
import { SessionStatus, SignInForm } from '@/modules/session/components';
import { useSession } from '@/modules/session/hooks';
import { getCommandErrorMessage } from '../constants';
import { useSendDeviceCommand } from '../hooks';
import type { CommandRequest } from '../interfaces';
import { CommandHistory } from './CommandHistory';
import { IntervalForm } from './IntervalForm';
import { RebootControl } from './RebootControl';

interface IDeviceControlsProps {
  device: IDeviceResponse;
}

export const DeviceControls = ({ device }: IDeviceControlsProps) => {
  const sectionRef = useRef<HTMLElement>(null);
  const { sessionUsername, isGettingSession } = useSession();
  const { sendDeviceCommand, isSendingDeviceCommand, sendDeviceCommandError, resetSendDeviceCommand } =
    useSendDeviceCommand();
  const isDisabled = !device.online;

  const send = (command: CommandRequest): void => {
    if (isSendingDeviceCommand) return;
    sendDeviceCommand(
      { deviceId: device.id, command },
      {
        onError: (error) => {
          if (isSessionRequiredError(error)) sectionRef.current?.focus();
        },
      },
    );
  };

  const handleSessionChange = (): void => {
    resetSendDeviceCommand();
    sectionRef.current?.focus();
  };

  return (
    <>
      <section
        ref={sectionRef}
        tabIndex={-1}
        aria-label="Controls"
        aria-busy={isSendingDeviceCommand}
        className="flex flex-col gap-3 outline-none"
      >
        <SectionTitle as="h3">Controls</SectionTitle>
        {sendDeviceCommandError && (
          <p role="alert" className="text-sm text-alert">
            {getCommandErrorMessage(sendDeviceCommandError)}
          </p>
        )}
        {isGettingSession && <Skeleton className="h-10 w-full" />}
        {!isGettingSession && sessionUsername === null && <SignInForm onSignedIn={handleSessionChange} />}
        {sessionUsername !== null && (
          <>
            {isDisabled && (
              <p className="text-sm text-ink-300">The device is offline. You can control it once it is back.</p>
            )}
            <div className="flex flex-wrap justify-between gap-3">
              <IntervalForm
                intervalMs={device.telemetryIntervalMs}
                isDisabled={isDisabled}
                onSubmit={(intervalMs) => send({ name: COMMAND_NAMES.SetInterval, intervalMs })}
              />
              <RebootControl
                deviceName={device.name}
                isDisabled={isDisabled}
                onReboot={() => send({ name: COMMAND_NAMES.Reboot })}
              />
            </div>
            <SessionStatus username={sessionUsername} onSignedOut={handleSessionChange} />
          </>
        )}
      </section>
      <CommandHistory deviceId={device.id} />
    </>
  );
};
