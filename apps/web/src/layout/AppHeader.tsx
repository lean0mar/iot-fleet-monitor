import type { ReactNode } from 'react';

const APP_LOGO_SRC = '/favicon.svg';

interface IAppHeaderProps {
  actions?: ReactNode;
}

export const AppHeader = ({ actions }: IAppHeaderProps) => (
  <header className="flex flex-wrap items-center justify-between gap-4">
    <div className="flex items-center gap-4">
      <img src={APP_LOGO_SRC} alt="" className="size-11" />
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold leading-tight">Fleet Monitor</h1>
        <p className="text-base font-medium text-ink-300">Cold rooms, freezers and sensors · live over MQTT</p>
      </div>
    </div>
    <div className="flex items-center gap-4">{actions}</div>
  </header>
);
