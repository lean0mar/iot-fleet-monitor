import { ALERT_STATUS } from '@fleet/contracts';
import { AlertListSection } from './AlertListSection';
import { DividedBlock } from './DividedBlock';

export const AlertsPanel = () => (
  <div className="flex flex-col gap-6">
    <AlertListSection status={ALERT_STATUS.Open} />
    <DividedBlock>
      <AlertListSection status={ALERT_STATUS.Closed} />
    </DividedBlock>
  </div>
);
