import { test, expect } from '@playwright/test';
import { syntheticApi } from './fixtures/ux';

test.beforeEach(async ({ page }) => {
  await syntheticApi(page);
  await page.addInitScript(() => localStorage.setItem('travelai_token', 'synthetic-resilience'));
});

test('profile survives a membership response without aiQuota', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/monetization/me', route => route.fulfill({ json: {}, headers: { 'access-control-allow-origin': '*' } }));
  const loaded = page.waitForResponse('**/api/monetization/me');
  await page.goto('/profile');
  await loaded;
  await expect(page.getByText(/Chưa có dữ liệu hạn mức/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cài đặt', exact: true }).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('a page that crashes while rendering offers a way back instead of a blank app', async ({ page }) => {
  // One malformed row is enough to throw during render.
  let broken = true;
  await page.route('**/api/tours', route => route.fulfill({ json: broken ? [null] : [], headers: { 'access-control-allow-origin': '*' } }));
  await page.goto('/booking/tours');
  await expect(page.getByText('Trang này gặp sự cố', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Về trang chủ', exact: true })).toBeVisible();
  broken = false;
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await expect(page.getByText('Khám phá tour', { exact: true }).first()).toBeVisible();
});
