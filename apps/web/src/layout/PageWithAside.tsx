import type { ReactNode } from 'react';

interface IAsideSection {
  id: string;
  content: ReactNode;
}

interface IPageWithAsideProps {
  children: ReactNode;
  asideSections: IAsideSection[];
  asideLabel: string;
}

export const PageWithAside = ({ children, asideSections, asideLabel }: IPageWithAsideProps) => (
  <div className="grid flex-1 grid-cols-1 gap-8 xl:grid-cols-page-aside xl:items-start">
    <main className="flex min-w-0 flex-col gap-6">{children}</main>
    <aside
      aria-label={asideLabel}
      className="flex flex-col gap-6 rounded-2xl border border-ink-700 bg-ink-800 p-4 sm:p-6 xl:sticky xl:top-8"
    >
      {asideSections.map(({ id, content }, index) => (
        <div key={id} className={index > 0 ? 'border-t border-ink-700 pt-6' : undefined}>
          {content}
        </div>
      ))}
    </aside>
  </div>
);
