import { test, expect } from '@playwright/test';
import { syntheticApi } from './fixtures/ux';
test.beforeEach(async ({ page }) => { await syntheticApi(page); });
test('wheel scrolling keeps page/title/card transforms neutral and navigation usable', async ({ page }) => {
  await page.goto('/?skipIntro=1');
  await expect(page.locator('.hj-stage')).toBeVisible();
  const camera = page.getByTestId('depth-camera');
  await page.mouse.move(600, 500);
  await page.mouse.wheel(0, 650);
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('div')].some(el => el.scrollTop > 0))).toBe(true);
  await expect.poll(() => camera.evaluate(el => getComputedStyle(el).transform)).toBe('none');
  const tours = page.getByText('Khám phá tour', { exact: true }).first();
  await tours.scrollIntoViewIfNeeded();
  await expect(page.getByText('Bắt đầu chuyến đi của riêng bạn', { exact: true })).toBeVisible();
  await tours.click();
  await expect(page).toHaveURL(/\/booking\/tours/);
});
test('AI screen scroll is stable and camera capture stays opt-in', async ({ page }) => {
  await page.goto('/detection');
  await expect(page.getByText('Khám phá qua hình ảnh', { exact: true })).toBeVisible();
  const heading = page.getByText('Khám phá qua hình ảnh', { exact: true });
  await page.mouse.move(600, 500); await page.mouse.wheel(0, 400);
  await expect.poll(() => heading.evaluate(el => getComputedStyle(el).transform)).toBe('none');
  expect(await page.locator('video').count()).toBe(0);
});

test('explicit destination controls and reduced-motion preserve static page interaction', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?skipIntro=1');
  await page.getByRole('button', { name: 'Đi tới Hà Giang', exact: true }).click();
  await expect(page.locator('.hj-title-base')).toContainText('HÀ GIANG');
  await expect.poll(() => page.getByTestId('depth-camera').evaluate(el => getComputedStyle(el).transform)).toBe('none');
});
