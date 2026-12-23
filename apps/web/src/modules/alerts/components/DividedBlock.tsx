import type { ReactNode } from 'react';

interface IDividedBlockProps {
  children: ReactNode;
}

export const DividedBlock = ({ children }: IDividedBlockProps) => (
  <div className="border-t border-ink-700 pt-6">{children}</div>
);
