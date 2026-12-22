import { expect, test, type Page } from '@playwright/test';
import { syntheticApi } from './fixtures/ux';

const unreadable = (page: Page, minimum = 3) => page.evaluate(minimum => {
  const parse = (c: string) => { const m = (c.match(/[\d.]+/g) || ['0', '0', '0', '0']).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; };
  const lum = (c: number[]) => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const bad: string[] = [];
  for (const el of document.querySelectorAll<HTMLElement>('body *')) {
    const box = el.getBoundingClientRect(), style = getComputedStyle(el);
    if (!box.width || !box.height || style.visibility === 'hidden' || !Number(style.opacity)) continue;
    if (![...el.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())) continue;
    let node: HTMLElement | null = el;
    while (node && parse(getComputedStyle(node).backgroundColor)[3] < 1) node = node.parentElement;
    const bg = lum(node ? parse(getComputedStyle(node).backgroundColor).slice(0, 3) : [255, 255, 255]);
    const fg = lum(parse(style.color).slice(0, 3));
    const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
    if (ratio < minimum) bad.push(`${ratio.toFixed(2)} "${el.textContent!.trim().slice(0, 50)}"`);
  }
  return bad;
}, minimum);

// Uses the seeded backend: the booking form needs a real offer with departures and a signed-in traveler.
for (const [route, ready] of [['/booking/tours/1', 'Lịch khởi hành có thể chọn'], ['/booking/hotels/1', 'Chọn lịch và chỗ'], ['/ai-chat', 'Bản ghi chỉ được gửi']]) {
  test(`text on ${route} stays readable in dark mode`, async ({ page, request }) => {
    const signup = await request.post('/api/auth/register', { data: { name: 'Dark mode', email: `dark-${crypto.randomUUID()}@example.test`, password: 'Password123!' } });
    expect(signup.ok()).toBe(true);
    const { token } = await signup.json();
    await page.addInitScript(value => {
      localStorage.setItem('travelai_theme_mode_v1', 'dark');
      localStorage.setItem('travelai_token', value);
    }, token);
    await page.goto(route);
    await expect(page.getByText(ready).first()).toBeVisible();
    // The header fades between themes, so judge the settled colors.
    await expect.poll(() => unreadable(page)).toEqual([]);
  });
}

for (const theme of ['light', 'dark']) {
  test(`photo recognition is readable in ${theme} mode`, async ({ page }) => {
    await page.addInitScript(value => localStorage.setItem('travelai_theme_mode_v1', value), theme);
    await page.goto('/detection');
    await expect(page.getByText('Khám phá qua hình ảnh')).toBeVisible();
    const card = page.getByText('Bắt đầu với một bức ảnh').locator('..');
    await expect.poll(() => card.evaluate(el => getComputedStyle(el).backgroundColor)).toBe(theme === 'dark' ? 'rgb(26, 34, 32)' : 'rgb(255, 253, 248)');
    // The analyse button is faded until a photo is chosen; its colors are the readable ones of the button above it.
    await expect.poll(() => unreadable(page, 4.5)).toEqual([]);
  });
}

test('admin lists stay readable in dark mode', async ({ page }) => {
  const admin = { id: 7001, name: 'Synthetic admin', email: 'admin@example.test', role: 'ADMIN', status: 'ACTIVE' };
  const json = (body: unknown) => ({ json: body, headers: { 'access-control-allow-origin': '*' } });
  await syntheticApi(page);
  await page.route('**/api/auth/me', route => route.fulfill(json(admin)));
  await page.route('**/api/users', route => route.fulfill(json([admin])));
  await page.addInitScript(() => {
    localStorage.setItem('travelai_theme_mode_v1', 'dark');
    localStorage.setItem('travelai_token', 'synthetic-admin');
  });
  await page.goto('/admin');
  for (const [section, ready] of [['Người dùng', 'admin@example.test'], ['Duyệt bài viết', 'Synthetic community post']]) {
    await page.getByRole('button').filter({ has: page.getByText(section, { exact: true }) }).first().click();
    await expect(page.getByText(ready).first()).toBeVisible();
    await expect.poll(() => unreadable(page), section).toEqual([]);
  }
});
