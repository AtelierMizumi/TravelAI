import { test, expect } from "@playwright/test";
import { syntheticApi } from "./fixtures/ux";

const REQUIRED_VIEWPORTS = [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "laptop-1366", width: 1366, height: 768 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "android-360", width: 360, height: 800 },
];

test.beforeEach(async ({ page }) => {
  await syntheticApi(page);
});

test("all 5 required viewports render immersive homepage cleanly without overflow or broken images", async ({
  page,
}) => {
  const runtimeErrors: string[] = [];
  page.on("pageerror", (err) => runtimeErrors.push(err.message));

  for (const vp of REQUIRED_VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/");
    const banner = page.locator('[data-immersive-banner="true"]');
    await expect(banner).toBeVisible();
    await expect(page.locator('[data-motion-kind="hero"]')).toHaveAttribute(
      "data-motion-state",
      "complete",
    );
    await expect(page.getByText("Điểm thử nghiệm 1", { exact: true }).first()).toBeAttached();

    // Verify zero horizontal overflow across the viewport
    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflowPx, `Horizontal overflow at ${vp.name}`).toBeLessThanOrEqual(1);

    // Verify above-the-fold immersive 2.5D banner images decode cleanly without distortion
    await expect
      .poll(async () => {
        return page.evaluate(() => {
          const imgs = Array.from(
            document.querySelectorAll<HTMLImageElement>('[data-immersive-banner="true"] img'),
          );
          return (
            imgs.length >= 2 &&
            imgs.every((img) => img.complete && img.naturalWidth > 0)
          );
        });
      })
      .toBe(true);

    await page.screenshot({ path: `/tmp/travelai-redesign-${vp.name}.png` });

    // Scroll synchronized cuisine and culture panels into view so lazy images decode, then verify
    const cuisinePanel = page.locator("[data-cuisine-panel]");
    await cuisinePanel.scrollIntoViewIfNeeded();
    await expect
      .poll(async () => {
        return cuisinePanel.evaluate((el) => {
          const img = el.querySelector<HTMLImageElement>("img");
          return Boolean(img && img.complete && img.naturalWidth > 0);
        });
      })
      .toBe(true);

    const culturePanel = page.locator("[data-culture-panel]");
    await culturePanel.scrollIntoViewIfNeeded();
    await expect
      .poll(async () => {
        return culturePanel.evaluate((el) => {
          const img = el.querySelector<HTMLImageElement>("img");
          return Boolean(img && img.complete && img.naturalWidth > 0);
        });
      })
      .toBe(true);
  }

  expect(runtimeErrors).toEqual([]);
});

test("desktop 2.5D destination banner supports pointer depth, drag-to-explore, and click-suppression", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const banner = page.locator('[data-immersive-banner="true"]');
  await expect(banner).toBeVisible();
  await expect(banner).toHaveAttribute("data-active-destination", "hoi-an");

  const bgLayer = banner.locator('[data-depth-layer="background"]');
  const midLayer = banner.locator('[data-depth-layer="midground"]');
  await expect(bgLayer).toBeAttached();
  await expect(midLayer).toBeAttached();

  const box = await banner.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;

  // Pointer depth movement updates multi-plane transforms
  const initialBgTransform = await bgLayer.evaluate((el) => getComputedStyle(el).transform);
  await page.mouse.move(box.x + box.width * 0.82, box.y + box.height * 0.28);
  await expect
    .poll(() => bgLayer.evaluate((el) => getComputedStyle(el).transform))
    .not.toBe(initialBgTransform);

  // Horizontal mouse drag advances destination without triggering accidental link navigation
  const startX = box.x + box.width * 0.65;
  const startY = box.y + box.height * 0.45;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX - 130, startY, { steps: 8 });
  await page.mouse.up();

  await expect(page).toHaveURL(/\/$/);
  await expect(banner).toHaveAttribute("data-active-destination", "hue");
});

test("selecting destinations synchronizes Hoi An, Hue, and Ha Giang cuisine & cultural heritage", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const banner = page.locator('[data-immersive-banner="true"]');
  const cuisinePanel = page.locator("[data-cuisine-panel]");
  const culturePanel = page.locator("[data-culture-panel]");

  // Default: Hoi An
  await expect(banner).toHaveAttribute("data-active-destination", "hoi-an");
  await expect(cuisinePanel).toContainText("Cao lầu");
  await expect(culturePanel).toContainText("Chùa Cầu");

  // Switch dish inside Hoi An -> updates active dish details inline without reload
  const secondHoiAnDish = page.locator("[data-dish-option]").nth(1);
  await secondHoiAnDish.scrollIntoViewIfNeeded();
  await secondHoiAnDish.click();
  await expect(cuisinePanel).toContainText("Bánh mì Hội An");

  // Switch destination to Hue -> synchronizes banner + royal cuisine + Ao dai / Imperial heritage
  const huePill = page.locator('[data-sync-dest-pill="hue"]');
  await huePill.scrollIntoViewIfNeeded();
  await huePill.click();
  await expect(banner).toHaveAttribute("data-active-destination", "hue");
  await expect(cuisinePanel).toContainText("Bún bò Huế");
  await expect(culturePanel).toContainText("Áo dài");

  // Switch dish inside Hue to Com hen
  const comHenBtn = page.locator('[data-dish-option="com-hen-hue"]');
  if ((await comHenBtn.count()) > 0) {
    await comHenBtn.click();
    await expect(cuisinePanel).toContainText("Cơm hến");
  }

  // Switch destination to Ha Giang -> synchronizes banner + highland cuisine + Hmong clothing / Vuong Palace
  const haGiangPill = page.locator('[data-sync-dest-pill="ha-giang"]');
  await haGiangPill.scrollIntoViewIfNeeded();
  await haGiangPill.click();
  await expect(banner).toHaveAttribute("data-active-destination", "ha-giang");
  await expect(cuisinePanel).toContainText("Thắng cố");
  await expect(culturePanel).toHaveAttribute("data-culture-panel", "ha-giang");

  // Switch cultural item inside Ha Giang
  const secondCultureOption = page.locator("[data-culture-option]").nth(1);
  await secondCultureOption.scrollIntoViewIfNeeded();
  await secondCultureOption.click();
  await expect(culturePanel).toContainText("Dinh");
});

test("mobile touch stage preserves vertical scroll and key TravelAI functional routes render cleanly", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const banner = page.locator('[data-immersive-banner="true"]');
  await expect(banner).toBeVisible();
  const touchAction = await banner.evaluate((el) => getComputedStyle(el).touchAction);
  expect(touchAction).toContain("pan-y");

  await page.mouse.move(195, 420);
  await page.mouse.wheel(0, 520);
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.querySelectorAll("div")].some((el) => el.scrollTop > 0),
      ),
    )
    .toBe(true);

  for (const route of ["/ai-chat", "/booking/tours", "/booking/hotels", "/login"]) {
    await page.goto(route);
    await expect(page.getByText("Unmatched Route", { exact: true })).toHaveCount(0);
  }
});
