import { CloseIcon } from '@/assets/icons/CloseIcon';

interface IDeviceDrawerHeaderProps {
  titleId: string;
  title: string;
  subtitle: string;
  onClose: () => void;
}

export const DeviceDrawerHeader = ({ titleId, title, subtitle, onClose }: IDeviceDrawerHeaderProps) => (
  <div className="flex items-start justify-between gap-4 border-b border-ink-700 p-4 sm:p-6">
    <div className="flex min-w-0 flex-col gap-1.5">
      <h2 id={titleId} className="text-2xl font-semibold">
        {title}
      </h2>
      <p className="truncate font-mono text-sm text-ink-300">{subtitle}</p>
    </div>
    <button
      type="button"
      onClick={onClose}
      aria-label="Close details"
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-ink-300 hover:bg-ink-750 hover:text-ink-100"
    >
      <CloseIcon className="size-5" />
    </button>
  </div>
);
