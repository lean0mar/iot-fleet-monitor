import clsx from 'clsx';
import { INLINE_STATE_TONE_MAP } from '../constants';
import type { InlineStateTone } from '../interfaces';
import { Button } from './Button';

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
        <Button onClick={onRetry} disabled={isRetrying} aria-busy={isRetrying} className="mt-2">
          Try again
        </Button>
      )}
    </div>
  );
};
