import clsx from 'clsx';

interface ISkeletonProps {
  className?: string;
}

export const Skeleton = ({ className }: ISkeletonProps) => (
  <div aria-hidden className={clsx('animate-pulse rounded-md bg-ink-750', className)} />
);
