// Browser check of the crop editor on the recognition page (no image is sent to the AI API).
// Decodes the prepared JPEG, which is exactly the file "Phân tích hình ảnh" uploads.
// Env: E2E_WEB_URL (static web export), CHROMIUM_PATH (optional), SHOT_DIR (optional screenshots).
import { chromium } from 'playwright';
import { strict as assert } from 'node:assert';

const base = process.env.E2E_WEB_URL;
if (!base) throw new Error('E2E_WEB_URL is required');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] });
const PREVIEW = 'img[alt="Ảnh đã chọn để nhận diện"]';
const COLOURS = { red: [220, 40, 40], green: [40, 160, 70], blue: [40, 80, 220], yellow: [240, 200, 40] };

/** Red, green / blue, yellow quarters; EXIF orientation 6 means "rotate 90 degrees clockwise". */
async function quarters(page, width, height, orientation) {
  const bytes = Buffer.from(await page.evaluate(async ([w, h, colours]) => {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const c = canvas.getContext('2d');
    Object.values(colours).forEach((rgb, i) => {
      c.fillStyle = `rgb(${rgb})`;
      c.fillRect((i % 2) * w / 2, Math.floor(i / 2) * h / 2, w / 2, h / 2);
    });
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.9));
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  }, [width, height, COLOURS]));
  if (!orientation) return bytes;
  const tiff = Buffer.from([0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0]);
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'binary'), tiff]);
  const head = Buffer.from([0xff, 0xe1, 0, body.length + 2]);
  return Buffer.concat([bytes.subarray(0, 2), head, body, bytes.subarray(2)]);
}

async function newPreview(page, action) {
  const before = await page.locator(PREVIEW).evaluateAll((all) => all.map((i) => i.src));
  await action();
  await page.waitForFunction(([selector, known]) => {
    const image = [...document.querySelectorAll(selector)].at(-1);
    return image && !known.includes(image.src);
  }, [PREVIEW, before], { timeout: 15000 });
  return page.evaluate(async (selector) => {
    const image = [...document.querySelectorAll(selector)].at(-1);
    const bitmap = await createImageBitmap(await (await fetch(image.src)).blob());
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    const c = canvas.getContext('2d'); c.drawImage(bitmap, 0, 0);
    const at = (x, y) => [...c.getImageData(Math.floor(x * bitmap.width), Math.floor(y * bitmap.height), 1, 1).data].slice(0, 3);
    return { width: bitmap.width, height: bitmap.height, corners: [at(0.05, 0.05), at(0.95, 0.05), at(0.05, 0.95), at(0.95, 0.95)] };
  }, PREVIEW);
}

const nameOf = (rgb) => Object.entries(COLOURS).find(([, c]) => c.every((v, i) => Math.abs(v - rgb[i]) < 25))?.[0] ?? String(rgb);
const names = (out) => out.corners.map(nameOf);

for (const [label, viewport] of [['desktop', { width: 1280, height: 800 }], ['mobile', { width: 375, height: 812 }]]) {
  const page = await (await browser.newContext({ viewport, hasTouch: label === 'mobile' })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/ai-detection`, { waitUntil: 'load' });
  await page.getByText('Chọn ảnh từ thiết bị').first().waitFor();
  await page.waitForTimeout(1500);
  const button = (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true }).first();
  // The icon glyph is part of this button's accessible name, so match by text.
  const openEditor = page.getByText('Cắt và phóng to ảnh', { exact: true }).filter({ visible: true }).last();
  const shot = (step) => process.env.SHOT_DIR && page.screenshot({ path: `${process.env.SHOT_DIR}/${label}-${step}.png` });
  const pick = (buffer) => newPreview(page, async () => {
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByText('Chọn ảnh từ thiết bị').filter({ visible: true }).first().click({ noWaitAfter: true }),
    ]);
    await chooser.setFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer });
  });
  const stage = page.getByTestId('crop-stage');
  async function drag(dx, dy) {
    const box = await stage.boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await page.mouse.move(x, y); await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 12 }); await page.mouse.up();
  }

  // 1. Without touching the editor the whole photo is used.
  let out = await pick(await quarters(page, 2400, 1600));
  assert.deepEqual([out.width, out.height, ...names(out)], [1600, 1067, 'red', 'green', 'blue', 'yellow']);
  await openEditor.scrollIntoViewIfNeeded();
  await shot('1-preview');

  // 2. Zoom in and drag to the bottom-right quarter; the crop keeps original pixels.
  await openEditor.click();
  await stage.waitFor(); await page.waitForTimeout(500);
  await shot('2-editor');
  for (let i = 0; i < 4; i++) await button('Phóng to').click();
  await drag(-3000, -3000);
  await shot('3-zoomed');
  out = await newPreview(page, () => button('Dùng vùng này').click());
  assert.deepEqual([out.width, out.height], [983, 655]);
  assert.deepEqual(names(out), ['yellow', 'yellow', 'yellow', 'yellow']);
  await page.getByText('Đang dùng vùng ảnh bạn đã chọn.').waitFor();
  await page.waitForTimeout(400);
  await shot('4-applied');

  // 3. Reopening starts from the saved area and can still reach the whole original photo.
  await openEditor.click();
  await page.getByText('244%').waitFor();
  await button('Đặt lại').click();
  out = await newPreview(page, () => button('Dùng vùng này').click());
  assert.deepEqual([out.width, out.height, ...names(out)], [1600, 1067, 'red', 'green', 'blue', 'yellow']);

  // 4. Wheel and keyboard: zoom, then arrow keys move to the top-left quarter.
  await openEditor.click();
  await stage.waitFor(); await page.waitForTimeout(400);
  const box = await stage.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -500);
  await stage.focus();
  for (let i = 0; i < 60; i++) { await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowUp'); }
  out = await newPreview(page, () => button('Dùng vùng này').click());
  assert.deepEqual(names(out), ['red', 'red', 'red', 'red']);

  // 5. A phone photo stored sideways is cropped the way it is displayed.
  out = await pick(await quarters(page, 1600, 1200, 6));
  assert.deepEqual([out.width, out.height, ...names(out)], [1200, 1600, 'blue', 'red', 'yellow', 'green']);
  await openEditor.click();
  await stage.waitFor(); await page.waitForTimeout(400);
  await button('Khung Vuông').click();
  for (let i = 0; i < 4; i++) await button('Phóng to').click();
  await drag(-3000, 3000);
  out = await newPreview(page, () => button('Dùng vùng này').click());
  assert.deepEqual(names(out), ['red', 'red', 'red', 'red']);
  assert.equal(out.width, out.height);

  // 6. Pinch with two fingers.
  if (label === 'mobile') {
    await openEditor.click();
    await stage.waitFor(); await page.waitForTimeout(400);
    await button('Đặt lại').click();
    const area = await stage.boundingBox();
    const cx = area.x + area.width / 2, cy = area.y + area.height / 2;
    const cdp = await page.context().newCDPSession(page);
    const fingers = (d) => [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(40).slice(0, 1) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(40) });
    for (let d = 48; d <= 80; d += 8) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(d) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.getByText('200%').waitFor({ timeout: 3000 });
    await button('Hủy').click();
  }
  assert.deepEqual(errors, []);
  console.log(`PASS ${label}`);
  await page.close();
}
await browser.close();
