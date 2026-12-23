export type InlineStateTone = 'neutral' | 'ok' | 'error';

export interface IInlineStateToneDisplay {
  role: 'alert' | 'status';
  titleClass: string;
}
