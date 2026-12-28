import clsx from 'clsx';
import type { ICommandResponse } from '@fleet/contracts';
import { InlineState, SectionTitle } from '@/modules/core/components';
import { formatClock } from '@/modules/core/utils';
import { COMMAND_LIST_CLASSES, COMMAND_ROW_CLASSES, getCommandStatusDisplay } from '../constants';
import { useDeviceCommands } from '../hooks';
import { describeCommand } from '../utils';
import { LoadingCommandHistory } from './loaders';

interface ICommandHistoryProps {
  deviceId: string;
}

interface ICommandEntryProps {
  command: ICommandResponse;
}

const CommandEntry = ({ command }: ICommandEntryProps) => {
  const { label, textClass } = getCommandStatusDisplay(command.status);
  const details = [command.sentBy && `by ${command.sentBy}`, command.reason].filter(Boolean).join(' · ');

  return (
    <li className={COMMAND_ROW_CLASSES}>
      <span className="flex min-w-0 flex-col">
        <span className="text-ink-100">{describeCommand(command)}</span>
        {details && <span className="text-xs text-ink-500">{details}</span>}
      </span>
      <span className="flex shrink-0 items-center gap-2 text-xs">
        <span className={clsx('font-medium', textClass)}>{label}</span>
        <span className="text-ink-500 tabular">{formatClock(command.issuedAt)}</span>
      </span>
    </li>
  );
};

const HistoryBody = ({ deviceId }: ICommandHistoryProps) => {
  const {
    deviceCommands,
    isGettingDeviceCommands,
    isRetryingDeviceCommands,
    isDeviceCommandsError,
    refetchDeviceCommands,
  } = useDeviceCommands(deviceId);

  if (isGettingDeviceCommands && !isRetryingDeviceCommands) return <LoadingCommandHistory />;
  if (isDeviceCommandsError || isRetryingDeviceCommands)
    return (
      <InlineState
        tone="error"
        title="Commands could not be loaded"
        isRetrying={isRetryingDeviceCommands}
        onRetry={() => void refetchDeviceCommands()}
      />
    );
  if (!deviceCommands) return null;
  if (deviceCommands.length === 0) return <InlineState title="No commands sent to this device yet." />;

  return (
    <ul className={COMMAND_LIST_CLASSES}>
      {deviceCommands.map((command) => (
        <CommandEntry key={command.id} command={command} />
      ))}
    </ul>
  );
};

export const CommandHistory = ({ deviceId }: ICommandHistoryProps) => (
  <section aria-label="Latest commands" className="flex flex-col gap-3">
    <SectionTitle as="h3">Latest commands</SectionTitle>
    <div aria-live="polite">
      <HistoryBody deviceId={deviceId} />
    </div>
  </section>
);
