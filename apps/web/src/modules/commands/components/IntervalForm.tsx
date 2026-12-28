import clsx from 'clsx';
import { type FormEvent, useId, useState } from 'react';
import { Button } from '@/modules/core/components';
import { MS_PER_SECOND } from '@/modules/core/constants';
import { INTERVAL_FIELD_ERROR, INTERVAL_LIMITS_SECONDS } from '../constants';
import { parseIntervalSeconds } from '../utils';

interface IIntervalFormProps {
  intervalMs: number;
  isDisabled: boolean;
  onSubmit: (intervalMs: number) => void;
}

export const IntervalForm = ({ intervalMs, isDisabled, onSubmit }: IIntervalFormProps) => {
  const [draft, setDraft] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);
  const fieldId = useId();
  const errorId = useId();

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (isDisabled) return;
    const nextIntervalMs = parseIntervalSeconds(draft ?? String(intervalMs / MS_PER_SECOND));
    setHasError(nextIntervalMs === null);
    if (nextIntervalMs !== null) onSubmit(nextIntervalMs);
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-2">
      <label htmlFor={fieldId} className="text-sm font-medium text-ink-300">
        Report every (seconds)
      </label>
      <div className="flex items-center gap-2">
        <input
          id={fieldId}
          type="number"
          inputMode="numeric"
          min={INTERVAL_LIMITS_SECONDS.min}
          max={INTERVAL_LIMITS_SECONDS.max}
          value={draft ?? String(intervalMs / MS_PER_SECOND)}
          readOnly={isDisabled}
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : undefined}
          onChange={(event) => {
            setDraft(event.target.value);
            setHasError(false);
          }}
          className={clsx(
            'h-10 w-24 rounded-md border bg-ink-900 px-3 text-sm text-ink-100 tabular read-only:opacity-60',
            hasError ? 'border-alert' : 'border-ink-500',
          )}
        />
        <Button type="submit" aria-disabled={isDisabled}>
          Apply
        </Button>
      </div>
      {hasError && (
        <p id={errorId} role="alert" className="text-sm text-alert">
          {INTERVAL_FIELD_ERROR}
        </p>
      )}
    </form>
  );
};
