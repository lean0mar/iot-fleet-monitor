import { DeviceDrawer, DevicesSection } from '@/modules/devices/components';

export const Component = () => (
  <>
    <main className="flex min-w-0 flex-1 flex-col gap-6">
      <DevicesSection />
    </main>
    <DeviceDrawer />
  </>
);
