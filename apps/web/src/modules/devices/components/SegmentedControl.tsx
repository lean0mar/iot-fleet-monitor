import clsx from 'clsx';
import { useId } from 'react';
import type { ISegmentedOption } from '../interfaces';

interface ISegmentedControlProps<T extends string> {
  label: string;
  value: T;
  options: readonly ISegmentedOption<T>[];
  onChange: (value: T) => void;
}

export const SegmentedControl = <T extends string>({ label, value, options, onChange }: ISegmentedControlProps<T>) => {
  const name = useId();

  return (
    <fieldset className="inline-flex h-9 items-stretch rounded-md border border-ink-700 bg-ink-900 p-0.5">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className={clsx(
            'inline-flex cursor-pointer items-center rounded-sm px-2.5 text-xs font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-signal',
            option.value === value ? 'bg-ink-750 text-ink-100' : 'text-ink-500 hover:text-ink-300',
          )}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
};
