import { PageWithAside } from '@/layout/PageWithAside';
import { AlertsPanel, DeviceAlertHistory } from '@/modules/alerts/components';
import { DeviceControls } from '@/modules/commands/components';
import { DeviceDrawer, DevicesSection } from '@/modules/devices/components';
import { FleetSummaryBar } from '@/modules/fleet/components/FleetSummaryBar';
import { LiveFeed } from '@/modules/live/components';

const ASIDE_SECTIONS = [
  { id: 'alerts', content: <AlertsPanel /> },
  { id: 'live', content: <LiveFeed /> },
];

export const Component = () => (
  <>
    <PageWithAside asideLabel="Alerts and live messages" asideSections={ASIDE_SECTIONS}>
      <FleetSummaryBar />
      <DevicesSection />
    </PageWithAside>
    <DeviceDrawer controlsSection={DeviceControls} historySection={DeviceAlertHistory} />
  </>
);
