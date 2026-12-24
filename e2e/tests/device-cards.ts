import type { Locator, Page } from '@playwright/test';

export const deviceCards = (page: Page): Locator =>
  page.getByRole('region', { name: 'Devices', exact: true }).getByRole('article');

export const deviceCardButton = (page: Page, name: string): Locator =>
  page.getByRole('article', { name, exact: true }).getByRole('button', { name, exact: true });
