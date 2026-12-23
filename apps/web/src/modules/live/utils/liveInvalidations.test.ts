import { $QueryKeys } from '@/modules/core/api';
import { openAlert } from '@/test/fixtures';
import { invalidationsFor } from './liveInvalidations';

describe('invalidationsFor', () => {
  it('asks for the devices, the alerts and the summary only when an alert or a presence change arrives', () => {
    const reading = { deviceId: 'cold-room-03', metric: 'temperature' as const, value: 7.1, recordedAt: '' };
    expect(invalidationsFor([{ type: 'reading', data: reading }])).toEqual([]);
    expect(
      invalidationsFor([{ type: 'presence', data: { deviceId: 'dock-01', online: true, changedAt: '' } }]),
    ).toEqual([$QueryKeys.devices, $QueryKeys.fleetSummary]);
    expect(invalidationsFor([{ type: 'alert-opened', data: openAlert }])).toEqual([
      $QueryKeys.alertsAll,
      $QueryKeys.devices,
      $QueryKeys.fleetSummary,
    ]);
    expect(
      invalidationsFor([{ type: 'alert-closed', data: { ...openAlert, status: 'closed', closedAt: '' } }]),
    ).toEqual([$QueryKeys.alertsAll, $QueryKeys.devices, $QueryKeys.fleetSummary]);
  });
});
