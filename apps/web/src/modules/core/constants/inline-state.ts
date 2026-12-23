import type { IInlineStateToneDisplay, InlineStateTone } from '../interfaces';

export const INLINE_STATE_TONE_MAP: Readonly<Record<InlineStateTone, IInlineStateToneDisplay>> = {
  neutral: { role: 'status', titleClass: 'text-ink-300' },
  ok: { role: 'status', titleClass: 'text-ok' },
  error: { role: 'alert', titleClass: 'text-alert' },
};
