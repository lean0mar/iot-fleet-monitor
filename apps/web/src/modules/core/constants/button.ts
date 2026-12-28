import type { ButtonTone } from '../interfaces';

export const BUTTON_TONE_MAP: Readonly<Record<ButtonTone, string>> = {
  neutral:
    'border-ink-700 text-ink-100 hover:bg-ink-750 disabled:hover:bg-transparent aria-disabled:hover:bg-transparent',
  danger: 'border-alert bg-alert font-medium text-ink-950 hover:bg-alert/90',
};
