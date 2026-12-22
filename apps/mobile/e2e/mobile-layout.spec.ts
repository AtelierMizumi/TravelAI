import { DARK_TOKENS } from '../src/services/theme-tokens';
import { expect, test } from '@playwright/test';
import { syntheticApi } from './fixtures/ux';

test.beforeEach(async ({ page }) => { await syntheticApi(page); });

for (const [width, height] of [[360, 640], [375, 667], [360, 800], [390, 844], [412, 915]]) {
  for (const user of ['guest', 'signed in']) {
    test(`home hero text never touches the photo rails at ${width}x${height} (${user})`, async ({ page }) => {
      if (user !== 'guest') await page.addInitScript(() => localStorage.setItem('travelai_token', 'synthetic-layout'));
      await page.setViewportSize({ width, height });
      await page.goto('/?skipIntro=1');
      if (user !== 'guest') await expect(page.locator('.hj-userbar')).toContainText('Synthetic traveler');
      for (const name of ['Hội An', 'Cố Đô Huế', 'Hà Giang']) {
        await page.getByRole('button', { name: `Đi tới ${name}`, exact: true }).click();
        await expect(page.locator('.hj-title-base')).toContainText(name.toUpperCase());
        await page.waitForTimeout(1200); // the text settles after its entrance
        const gap = await page.evaluate(() => {
          const bottom = Math.max(...['.hj-line', '.hj-userbar'].map(s => document.querySelector(s)!.getBoundingClientRect()).filter(r => r.height > 0).map(r => r.bottom));
          return document.querySelector('.hj-mrail-group__lbl')!.getBoundingClientRect().top - bottom;
        });
        expect(gap, name).toBeGreaterThanOrEqual(8);
        // The frames must stay usable, not be squeezed to make room.
        for (const frame of [page.locator('.hj-left-mobile .hj-mframe').first(), page.locator('.hj-right-mobile .hj-mframe').first()]) {
          expect((await frame.boundingBox())!.height, name).toBeGreaterThanOrEqual(110);
        }
        // Captions are shown whole, inside their frame.
        expect(await page.locator('.hj-mrail .hj-mframe').evaluateAll(frames => frames.filter(frame => {
          const caption = frame.querySelector<HTMLElement>('.hj-mframe__cap')!;
          return caption.clientHeight < 13 || caption.offsetTop + caption.offsetHeight > frame.clientHeight;
        }).map(frame => frame.textContent)), name).toEqual([]);
        // Photos stay above the caption of the next rail and above the end of the hero.
        expect(await page.evaluate(() => {
          const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
          return box('.hj-left-mobile .hj-mframe img').bottom <= box('.hj-right-mobile').top && box('.hj-right-mobile .hj-mframe').bottom <= box('.hj-journey').bottom;
        }), name).toBe(true);
      }
    });
  }

  test(`tab labels are not clipped at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/explore');
    const tabs = page.getByRole('tab');
    await expect(tabs).toHaveCount(5);
    // System fonts differ between phones: stand in for one about 10% wider than usual.
    await tabs.evaluateAll(nodes => nodes.forEach(tab => tab.querySelectorAll<HTMLElement>('*').forEach(el => { if (!el.childElementCount && el.textContent!.trim().length > 1) el.style.letterSpacing = '0.8px'; })));
    const clipped = await tabs.evaluateAll(nodes => nodes.flatMap(tab => {
      const label = [...tab.querySelectorAll<HTMLElement>('*')].filter(el => el.childElementCount === 0 && el.textContent?.trim()).pop();
      if (!label) return ['no label'];
      const box = label.getBoundingClientRect(), item = tab.getBoundingClientRect();
      const ok = label.scrollHeight <= label.clientHeight && label.scrollWidth <= label.clientWidth && box.bottom <= Math.min(item.bottom, innerHeight);
      return ok ? [] : [`${label.textContent}: text ${label.scrollWidth}x${label.scrollHeight}, box ${label.clientWidth}x${label.clientHeight}, bottom ${box.bottom}/${item.bottom}`];
    }));
    expect(clipped).toEqual([]);
  });
}

test('a long destination name pushes the photo rails down instead of covering them', async ({ page }) => {
  await page.route('**/api/places/101', route => route.fulfill({ json: { id: 101, name: 'Khu di tích lịch sử và danh thắng quốc gia đặc biệt Tràng An', description: 'Dữ liệu tổng hợp', province: 'Hà Nội' }, headers: { 'access-control-allow-origin': '*' } }));
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/destination/101');
  await expect(page.locator('.hj-title-base')).toContainText('TRÀNG AN');
  await page.waitForTimeout(1200);
  const gap = await page.evaluate(() => document.querySelector('.hj-mrail-group__lbl')!.getBoundingClientRect().top - document.querySelector('.hj-line')!.getBoundingClientRect().bottom);
  expect(gap).toBeGreaterThanOrEqual(8);
  expect(await page.evaluate(() => document.querySelector('.hj-journey')!.getBoundingClientRect().bottom - document.querySelector('.hj-right-mobile')!.getBoundingClientRect().bottom)).toBeGreaterThanOrEqual(0);
});

const accentHover = `rgb(${[1, 3, 5].map(at => parseInt(DARK_TOKENS.accentHover.slice(at, at + 2), 16)).join(', ')})`;

test('hovered cards and links stay readable in dark mode', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('travelai_theme_mode_v1', 'dark'));
  await page.goto('/explore');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const card = page.locator('[data-hover-surface="card"]').first();
  await card.hover();
  await page.waitForTimeout(300);
  const ratio = await card.evaluate(el => {
    const rgb = (c: string) => c.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const lum = (c: string) => { const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const bg = lum(getComputedStyle(el).backgroundColor);
    const texts = [...el.querySelectorAll<HTMLElement>('*')].filter(n => n.childElementCount === 0 && n.textContent?.trim());
    return Math.min(...texts.map(n => { const fg = lum(getComputedStyle(n).color); return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05); }));
  });
  expect(ratio).toBeGreaterThanOrEqual(4.5);

  const link = page.getByRole('link', { name: 'Khám phá', exact: true }).first();
  const hoverColor = () => link.evaluate(el => getComputedStyle(el).color);
  await link.hover();
  await expect.poll(hoverColor).toBe(accentHover);
});
