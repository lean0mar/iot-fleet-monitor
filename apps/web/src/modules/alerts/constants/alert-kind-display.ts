import { ALERT_KINDS, type AlertKind } from '@fleet/contracts';
import { isKeyOf } from '@/modules/core/utils';
import type { IAlertKindDisplay } from '../interfaces';

export const ALERT_KIND_DISPLAY_MAP: Readonly<Record<AlertKind, IAlertKindDisplay>> = {
  [ALERT_KINDS.High]: { direction: 'above', kind: 'Above' },
  [ALERT_KINDS.Low]: { direction: 'below', kind: 'Below' },
};

export const getAlertKindDisplay = (value: string): IAlertKindDisplay =>
  isKeyOf(ALERT_KIND_DISPLAY_MAP, value) ? ALERT_KIND_DISPLAY_MAP[value] : { direction: value, kind: value };
