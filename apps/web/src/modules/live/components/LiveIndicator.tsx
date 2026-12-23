import clsx from 'clsx';
import { LIVE_STATUS_DISPLAY_MAP } from '../constants';
import { useLiveStatus } from '../hooks';

export const LiveIndicator = () => {
  const status = useLiveStatus();
  const { label, dotClass, textClass, isPulsing } = LIVE_STATUS_DISPLAY_MAP[status];

  return (
    <span
      role="status"
      className="inline-flex items-center gap-2 rounded-full border border-ink-700 px-3 py-1 text-xs font-medium"
    >
      <span className="relative flex size-2">
        {isPulsing && (
          <span
            key={status}
            aria-hidden
            className={clsx('absolute inline-flex size-full rounded-full animate-pulse-ring', dotClass)}
          />
        )}
        <span aria-hidden className={clsx('relative inline-flex size-2 rounded-full', dotClass)} />
      </span>
      <span className={textClass}>{label}</span>
    </span>
  );
};
