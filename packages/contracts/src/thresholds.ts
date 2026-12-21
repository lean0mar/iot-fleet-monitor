import type { IThresholdRule } from './fleet.js';

export const ALERT_KINDS = { High: 'high', Low: 'low' } as const;
export type AlertKind = (typeof ALERT_KINDS)[keyof typeof ALERT_KINDS];

export interface IOpenAlertState {
  id: string;
  kind: AlertKind;
  threshold: number;
  peakValue: number;
}

export const THRESHOLD_ACTIONS = { None: 'none', Open: 'open', Update: 'update', Close: 'close' } as const;
export type ThresholdAction = (typeof THRESHOLD_ACTIONS)[keyof typeof THRESHOLD_ACTIONS];

export type ThresholdDecision =
  | { action: typeof THRESHOLD_ACTIONS.None }
  | { action: typeof THRESHOLD_ACTIONS.Open; kind: AlertKind; threshold: number }
  | { action: typeof THRESHOLD_ACTIONS.Update; peakValue: number }
  | { action: typeof THRESHOLD_ACTIONS.Close };

export type ThresholdRule = Pick<IThresholdRule, 'min' | 'max' | 'hysteresis'>;

export const evaluateThreshold = (
  rule: ThresholdRule,
  openAlert: IOpenAlertState | null,
  value: number,
): ThresholdDecision => {
  if (openAlert) {
    if (openAlert.kind === ALERT_KINDS.High) {
      if (rule.max === null || value <= rule.max - rule.hysteresis) return { action: THRESHOLD_ACTIONS.Close };
      return { action: THRESHOLD_ACTIONS.Update, peakValue: Math.max(openAlert.peakValue, value) };
    }
    if (rule.min === null || value >= rule.min + rule.hysteresis) return { action: THRESHOLD_ACTIONS.Close };
    return { action: THRESHOLD_ACTIONS.Update, peakValue: Math.min(openAlert.peakValue, value) };
  }

  if (rule.max !== null && value > rule.max)
    return { action: THRESHOLD_ACTIONS.Open, kind: ALERT_KINDS.High, threshold: rule.max };
  if (rule.min !== null && value < rule.min)
    return { action: THRESHOLD_ACTIONS.Open, kind: ALERT_KINDS.Low, threshold: rule.min };
  return { action: THRESHOLD_ACTIONS.None };
};
