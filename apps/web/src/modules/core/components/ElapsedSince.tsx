import { useNow } from '../hooks';
import { formatAgo } from '../utils';

interface IElapsedSinceProps {
  since: string | null;
  format?: (since: string, now: number) => string;
  fallback?: string;
}

export const ElapsedSince = ({ since, format = formatAgo, fallback = 'never' }: IElapsedSinceProps) => {
  const now = useNow();
  return <>{since === null ? fallback : format(since, now)}</>;
};
