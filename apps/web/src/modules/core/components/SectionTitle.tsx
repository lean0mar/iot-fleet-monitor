import type { ReactNode } from 'react';

interface ISectionTitleProps {
  as?: 'h2' | 'h3';
  id?: string;
  children: ReactNode;
}

export const SectionTitle = ({ as: Heading = 'h2', id, children }: ISectionTitleProps) => (
  <Heading id={id} className="text-xs font-semibold uppercase tracking-wider text-ink-300">
    {children}
  </Heading>
);
