/* Opt-in acceptance runner: all API traffic goes to the isolated test backend. */
const { chromium, expect } = require('@playwright/test');
const fs = require('node:fs');
(async () => {
  const api = new URL(process.env.TRAVELAI_AUDIT_API || '');
  if (api.hostname !== '127.0.0.1' || !api.port || api.port === '8080') throw new Error('An isolated backend port is required');
  const web = process.env.TRAVELAI_AUDIT_WEB_URL || 'http://localhost:8084';
  if (!['localhost', '127.0.0.1'].includes(new URL(web).hostname)) throw new Error('Local demo only');
  const evidence = process.env.TRAVELAI_BUSINESS_EVIDENCE_DIR || '/tmp/travelai-business-audit';
  fs.mkdirSync(evidence, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  let page; const apiResults = [], blocked = [];
  try {
    page = await browser.newPage({ viewport: { width: 1100, height: 850 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.routeWebSocket('**/ws-native', socket => socket.close());
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.pathname.startsWith('/api/')) {
        const response = await route.fetch({ url: api.origin + url.pathname + url.search });
        apiResults.push({ path: url.pathname, status: response.status() });
        return route.fulfill({ response });
      }
      if (['localhost', '127.0.0.1'].includes(url.hostname) && url.port === new URL(web).port) return route.continue();
      blocked.push({ origin: url.origin, path: url.pathname });
      return route.abort();
    });
    await page.addInitScript(token => localStorage.setItem('travelai_token', token), process.env.TRAVELAI_AUDIT_TOKEN);
    await page.goto(web + '/notifications', { timeout: 60000 });
    const message = page.getByText('Hoàn SIMULATED 65 VND, phí SIMULATED 35 VND.', { exact: true });
    await expect(message).toBeVisible({ timeout: 30000 });
    const card = message.locator('..');
    await expect(card.getByText('Chưa đọc', { exact: true })).toBeVisible();
    const read = page.waitForResponse(response => /\/api\/notifications\/read\/\d+$/.test(new URL(response.url()).pathname) && response.request().method() === 'PUT');
    await card.getByRole('button', { name: 'Đã đọc', exact: true }).click();
    expect((await read).status()).toBe(200);
    await expect(card.getByRole('button', { name: 'Đã đọc', exact: true })).toHaveCount(0);
    await expect(card.getByText('Đã đọc', { exact: true })).toBeVisible();
    await expect(page.getByText('Chưa đọc (1)', { exact: true })).toBeVisible();
    await page.screenshot({ path: evidence + '/refund-notification.png' });
    await card.getByRole('link', { name: 'Mở đặt chỗ', exact: true }).click();
    await expect(page).toHaveURL(new RegExp('/bookings/' + process.env.TRAVELAI_AUDIT_BOOKING + '/?$'));
    await expect(page.getByText('Synthetic audit tour · CANCELLED', { exact: true })).toBeVisible();
    await expect(page.getByText(/SIMULATED.*"refund": 65/s)).toBeVisible();
    const result = { source: 'actual-isolated-backend', notificationDisplayed: true, markedReadHttp: 200, bookingBacklink: true, pageErrors: errors };
    fs.writeFileSync(evidence + '/notification-browser.json', JSON.stringify(result, null, 2));
    console.log('BUSINESS_BROWSER_RESULT', JSON.stringify(result));
  } catch (error) {
    fs.writeFileSync(evidence + '/browser-failure.json', JSON.stringify({ error: error.message, apiResults, blocked, body: page ? (await page.locator('body').innerText()).slice(0,4000) : null }, null, 2));
    throw error;
  } finally { await browser.close(); }
})().catch(error => { console.error('BUSINESS_BROWSER_FAILURE', error.message); process.exitCode = 1; });
