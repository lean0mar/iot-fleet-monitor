import { Skeleton } from '@/modules/core/components';

export const LoadingDeviceCard = () => (
  <div className="flex flex-col gap-3 rounded-xl border border-ink-700 bg-ink-850 p-4">
    <Skeleton className="h-5 w-28" />
    <Skeleton className="h-10 w-24" />
    <Skeleton className="h-13 w-full" />
    <Skeleton className="h-3 w-20" />
  </div>
);
