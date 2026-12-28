import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import {
  ALERT_CYCLE_TIMEOUT_MS,
  $ApiPaths,
  $DeviceCardState,
  DEMO_CREDENTIALS,
  FLEET_DEVICE_COUNT,
  LIVE_FEED_SIZE,
  MEDIA_TEST_TIMEOUT_MS,
  MS_PER_SECOND,
  OFFLINE_TIMEOUT_MS,
} from './constants';
import { deviceCardButton, deviceCards } from './device-cards';

const MEDIA_DIR = './.artifacts/media';

test('record demo media', async ({ page }) => {
  test.setTimeout(MEDIA_TEST_TIMEOUT_MS);
  mkdirSync(MEDIA_DIR, { recursive: true });
  await page.request.post($ApiPaths.session, { data: DEMO_CREDENTIALS });
  const startedAt = Date.now();
  await page.goto('/');
  await expect(deviceCards(page)).toHaveCount(FLEET_DEVICE_COUNT);
  const liveMessages = page.getByRole('region', { name: 'Live MQTT messages' }).getByRole('listitem');
  await expect(liveMessages).toHaveCount(LIVE_FEED_SIZE);
  await expect(deviceCardButton(page, 'Cold room 3')).toHaveAccessibleDescription($DeviceCardState.online, {
    timeout: ALERT_CYCLE_TIMEOUT_MS,
  });
  const readyAtSeconds = (Date.now() - startedAt) / MS_PER_SECOND;

  const activeAlerts = page.getByRole('region', { name: 'Active alerts' });
  await expect(deviceCardButton(page, 'Cold room 3')).toHaveAccessibleDescription($DeviceCardState.alert, {
    timeout: ALERT_CYCLE_TIMEOUT_MS,
  });
  const alertAtSeconds = (Date.now() - startedAt) / MS_PER_SECOND;
  await expect(deviceCardButton(page, 'Loading dock')).toHaveAccessibleDescription($DeviceCardState.offline, {
    timeout: OFFLINE_TIMEOUT_MS,
  });
  await expect(activeAlerts.getByText('Cold room 3')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Live' })).toBeVisible();
  await expect(page.getByText(`${FLEET_DEVICE_COUNT - 1} / ${FLEET_DEVICE_COUNT}`)).toBeVisible();
  await expect(page.getByText('Readings per minute')).toBeVisible();
  await page.screenshot({ path: `${MEDIA_DIR}/dashboard.png` });

  await deviceCardButton(page, 'Cold room 3').click();
  const dialog = page.getByRole('dialog', { name: 'Cold room 3' });
  const readings = dialog.getByRole('figure', { name: 'Temperature readings' });
  await expect(readings.getByRole('application', { name: 'Temperature chart' })).toBeVisible();
  await expect(readings).toHaveAttribute('aria-busy', 'false');
  await expect(dialog.getByRole('region', { name: 'Alert history' }).getByRole('listitem').first()).toBeVisible();
  await page.screenshot({ path: `${MEDIA_DIR}/device-details.png` });
  await dialog.getByRole('button', { name: 'Close details' }).click();
  await expect(dialog).toBeHidden();

  await expect(activeAlerts.getByText('Cold room 3')).toBeHidden({ timeout: ALERT_CYCLE_TIMEOUT_MS });
  await expect(page.getByRole('region', { name: 'Recently resolved' }).getByText('Cold room 3').first()).toBeVisible();
  await expect(deviceCardButton(page, 'Cold room 3')).toHaveAccessibleDescription($DeviceCardState.online);
  await page.screenshot({ path: `${MEDIA_DIR}/alert-resolved.png` });

  writeFileSync(`${MEDIA_DIR}/timeline.json`, JSON.stringify({ readyAtSeconds, alertAtSeconds }));
  const video = page.video();
  await page.close();
  await video?.saveAs(`${MEDIA_DIR}/session.webm`);
});
