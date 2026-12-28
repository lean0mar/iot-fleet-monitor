import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import {
  ALERT_CYCLE_TIMEOUT_MS,
  $ApiPaths,
  DEMO_CREDENTIALS,
  $DeviceCardState,
  FLEET_DEVICE_COUNT,
  OFFLINE_TIMEOUT_MS,
  SCRIPTED_ALERT_TEST_TIMEOUT_MS,
  WCAG_TAGS,
} from './constants';
import { deviceCardButton, deviceCards } from './device-cards';

test.describe('fleet dashboard', () => {
  test('shows the whole fleet live', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('status').filter({ hasText: 'Live' })).toBeVisible();
    await expect(deviceCards(page)).toHaveCount(FLEET_DEVICE_COUNT);
    await expect(deviceCardButton(page, 'Cold room 1')).toHaveAccessibleDescription($DeviceCardState.online);
    await expect(page.getByText('Readings per minute')).toBeVisible();
  });

  test('raises the scripted cold room alert and shows the device going offline', async ({ page }) => {
    await page.goto('/');

    const alerts = page.getByRole('region', { name: 'Active alerts' });
    test.setTimeout(SCRIPTED_ALERT_TEST_TIMEOUT_MS);
    await expect(alerts.getByText('Cold room 3')).toBeVisible({ timeout: ALERT_CYCLE_TIMEOUT_MS });
    await expect(deviceCardButton(page, 'Cold room 3')).toHaveAccessibleDescription($DeviceCardState.alert);
    await expect(deviceCardButton(page, 'Loading dock')).toHaveAccessibleDescription($DeviceCardState.offline, {
      timeout: OFFLINE_TIMEOUT_MS,
    });
  });

  test('opens the device details with its chart and safe range', async ({ page }) => {
    await page.goto('/?device=freezer-01');

    const dialog = page.getByRole('dialog', { name: 'Freezer 1' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Safe below -15 °C/)).toBeVisible();
    const hourWindow = dialog.getByRole('radio', { name: '1 hour' });
    await dialog.getByText('1 hour', { exact: true }).click();
    await expect(hourWindow).toBeChecked();
    await dialog.getByRole('button', { name: 'Close details' }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
  });

  test('signs in, changes the interval of a device and reboots it from its details', async ({ page }) => {
    await page.goto('/?device=freezer-02');

    const dialog = page.getByRole('dialog', { name: 'Freezer 2' });
    const latestCommand = dialog.getByRole('region', { name: 'Latest commands' }).getByRole('listitem').first();
    await dialog.getByLabel('User').fill(DEMO_CREDENTIALS.username);
    await dialog.getByLabel('Password').fill(DEMO_CREDENTIALS.password);
    await dialog.getByRole('button', { name: 'Sign in' }).click();
    await dialog.getByRole('spinbutton', { name: 'Report every (seconds)' }).fill('5');
    await dialog.getByRole('button', { name: 'Apply' }).click();
    await expect(latestCommand).toContainText(/Report every 5 s.*by demo.*Done/);

    await dialog.getByRole('button', { name: 'Reboot' }).click();
    await dialog.getByRole('button', { name: 'Reboot now' }).click();
    await expect(latestCommand).toContainText(/Reboot.*Done/);
    await expect(dialog.getByText('Offline', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Online', { exact: true })).toBeVisible();
  });

  test('has no WCAG A or AA violations on the dashboard', async ({ page }) => {
    await page.goto('/');
    await expect(deviceCards(page)).toHaveCount(FLEET_DEVICE_COUNT);

    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
  });

  test('serves the API health check and docs through the same origin', async ({ request }) => {
    const health = await request.get($ApiPaths.health);
    expect(health.ok()).toBe(true);
    expect(await health.json()).toMatchObject({ status: 'ok' });

    const docs = await request.get($ApiPaths.docs);
    expect(docs.ok()).toBe(true);
    expect(docs.headers()['content-type']).toContain('text/html');
  });
});
