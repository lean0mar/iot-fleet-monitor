import { ALERT_KINDS } from '@fleet/contracts';
import { ALERT_KIND_DISPLAY_MAP, getAlertKindDisplay } from './alert-kind-display';

describe('getAlertKindDisplay', () => {
  it('returns the mapped entry for a known kind', () => {
    expect(getAlertKindDisplay(ALERT_KINDS.High)).toBe(ALERT_KIND_DISPLAY_MAP[ALERT_KINDS.High]);
  });

  it('shows the raw value for a kind the panel does not know yet', () => {
    expect(getAlertKindDisplay('rate_of_change')).toEqual({
      direction: 'rate_of_change',
      kind: 'rate_of_change',
    });
  });
});
