import clsx from 'clsx';
import type { ComponentProps } from 'react';
import { BUTTON_TONE_MAP } from '../constants';
import type { ButtonTone } from '../interfaces';

interface IButtonProps extends ComponentProps<'button'> {
  tone?: ButtonTone;
}

export const Button = ({ tone = 'neutral', type = 'button', className, ...props }: IButtonProps) => (
  <button
    type={type}
    className={clsx(
      'inline-flex h-10 shrink-0 items-center rounded-md border px-4 text-sm disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60',
      BUTTON_TONE_MAP[tone],
      className,
    )}
    {...props}
  />
);
