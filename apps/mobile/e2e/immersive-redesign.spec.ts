import { test, expect, type Page } from "@playwright/test";
import { syntheticApi } from "./fixtures/ux";

// Since d95fc88 the home page is the hero journey (Hội An -> Huế -> Hà Giang) followed by the service cards.
const REQUIRED_VIEWPORTS = [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "laptop-1366", width: 1366, height: 768 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "android-360", width: 360, height: 800 },
];

const title = (page: Page) => page.locator(".hj-title-base");
const goTo = (page: Page, name: string) =>
  page.getByRole("button", { name: `Đi tới ${name}`, exact: true });

test.beforeEach(async ({ page }) => {
  await syntheticApi(page);
});

test("all 5 required viewports render the home page cleanly without overflow or broken images", async ({
  page,
}) => {
  const runtimeErrors: string[] = [];
  page.on("pageerror", (err) => runtimeErrors.push(err.message));

  for (const vp of REQUIRED_VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    // The app reopens on the last destination of the session, so ask for the first one.
    await page.goto("/?dest=hoi-an");
    await expect(page.locator(".hj-stage")).toBeVisible();
    await expect(title(page)).toContainText("HỘI AN");

    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflowPx, `Horizontal overflow at ${vp.name}`).toBeLessThanOrEqual(1);

    // The background and every frame shown at this size must decode.
    const frames = vp.width < 768 ? ".hj-mrails" : ".hj-bgwrap";
    await expect
      .poll(
        () =>
          page.evaluate((selector) => {
            const loaded = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;
            const shown = [...document.querySelectorAll<HTMLImageElement>(`${selector} img`)].filter((img) => {
              const r = img.getBoundingClientRect();
              return img.getAttribute("src") && r.width > 0 && r.left < innerWidth && r.top < innerHeight;
            });
            return loaded(document.querySelector<HTMLImageElement>(".hj-bg-main")!) && shown.length > 0 && shown.every(loaded);
          }, frames),
        { message: `Hero images at ${vp.name}` },
      )
      .toBe(true);

    const services = page.locator("#hj-main-content");
    await services.scrollIntoViewIfNeeded();
    for (const name of ["Khám phá tour", "Tìm khách sạn", "Trợ lý du lịch AI", "Nhận diện qua ảnh"]) {
      const card = services.getByText(name, { exact: true });
      await card.scrollIntoViewIfNeeded();
      await expect(card).toBeInViewport();
    }
  }

  expect(runtimeErrors).toEqual([]);
});

test("desktop hero advances by keyboard and opens a landmark card without leaving the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?skipIntro=1");
  await expect(title(page)).toContainText("HỘI AN");
  await expect(goTo(page, "Hội An")).toHaveAttribute("aria-pressed", "true");

  await page.keyboard.press("ArrowRight");
  await expect(title(page)).toContainText("HUẾ");
  await expect(goTo(page, "Cố Đô Huế")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ArrowLeft");
  await expect(title(page)).toContainText("HỘI AN");

  await page.getByRole("button", { name: /^Thắng cảnh: Chùa Cầu/ }).press("Enter");
  const card = page.locator(".hj-icard");
  await expect(card).toBeVisible();
  await expect(card).toContainText("Chùa Cầu");
  await expect(page).toHaveURL(/\/\?skipIntro=1$/);
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
});

test("selecting destinations synchronizes Hoi An, Hue, and Ha Giang landmarks and cuisine", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?skipIntro=1");
  const landmarks = page.locator(".hj-left-a11y");
  const dishes = page.locator(".hj-right-a11y");

  await expect(title(page)).toContainText("HỘI AN");
  await expect(landmarks).toContainText("Chùa Cầu");
  await expect(dishes).toContainText("Cao Lầu");

  await goTo(page, "Cố Đô Huế").click();
  await expect(title(page)).toContainText("HUẾ");
  await expect(landmarks).toContainText("Lăng Khải Định");
  await expect(dishes).toContainText("Bún Bò Huế");
  await expect(dishes).toContainText("Cơm Hến");
  await expect(dishes).not.toContainText("Cao Lầu");

  await goTo(page, "Hà Giang").click();
  await expect(title(page)).toContainText("HÀ GIANG");
  await expect(landmarks).toContainText("Dinh Thự Họ Vương");
  await expect(dishes).toContainText("Thắng Cố");
  await expect(dishes).not.toContainText("Bún Bò Huế");
});

test("a finger on the photo rails scrolls the page up and down and the rail sideways", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await syntheticApi(page);
  await page.goto("/?skipIntro=1");
  await expect(title(page)).toContainText("HỘI AN");
  const rail = page.locator(".hj-left-mobile");
  await expect(rail).toBeVisible();

  const cdp = await context.newCDPSession(page);
  const swipe = async (dx: number, dy: number) => {
    const box = (await rail.boundingBox())!;
    const x = 195, y = box.y + box.height / 2;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let i = 1; i <= 10; i++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (dx * i) / 10, y: y + (dy * i) / 10 }] });
      await page.waitForTimeout(16);
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  await swipe(-120, 0);
  await expect.poll(() => rail.evaluate((el) => el.scrollLeft)).toBeGreaterThan(20);
  await swipe(0, -150);
  await expect
    .poll(() => page.locator('[data-hj-scroller="true"]').evaluate((el) => el.scrollTop))
    .toBeGreaterThan(20);
  await context.close();
});

test("key TravelAI functional routes render cleanly on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of ["/ai-chat", "/booking/tours", "/booking/hotels", "/login"]) {
    await page.goto(route);
    await expect(page.getByRole("button", { name: "Quay lại", exact: true })).toBeVisible();
    await expect(page.getByText("Unmatched Route", { exact: true })).toHaveCount(0);
  }
});
