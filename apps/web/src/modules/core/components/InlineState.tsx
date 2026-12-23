import clsx from 'clsx';
import { INLINE_STATE_TONE_MAP } from '../constants';
import type { InlineStateTone } from '../interfaces';

interface IInlineStateProps {
  title: string;
  description?: string;
  tone?: InlineStateTone;
  isRetrying?: boolean;
  onRetry?: () => void;
}

export const InlineState = ({
  title,
  description,
  tone = 'neutral',
  isRetrying = false,
  onRetry,
}: IInlineStateProps) => {
  const { role, titleClass } = INLINE_STATE_TONE_MAP[tone];

  return (
    <div role={role} className="flex flex-col items-start gap-1 py-6">
      <p className={clsx('text-sm font-medium', titleClass)}>{title}</p>
      {description && <p className="text-sm text-ink-500">{description}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          aria-busy={isRetrying}
          className="mt-2 inline-flex h-10 items-center rounded-md border border-ink-700 px-4 text-sm text-ink-100 hover:bg-ink-750 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent"
        >
          Try again
        </button>
      )}
    </div>
  );
};
