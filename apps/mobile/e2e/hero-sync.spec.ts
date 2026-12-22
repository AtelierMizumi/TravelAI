import { expect, test } from "@playwright/test";

test.describe("Synced Hoi An Hero Journey E2E", () => {
  test("desktop hero loads synced API data, transitions navbar, handles deep links, navigation & Back cleanly", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 800 });

    // 1. Deep link directly to stage + spot: should skip intro & open Chùa Cầu card
    await page.goto("/?dest=hoi-an&spot=chua-cau");

    const hero = page.locator('[data-hj-hero="true"] .hj-stage');
    await expect(hero).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".hj-intro")).toHaveCount(0);

    // Design tokens: warm sunset ink-on-photo + destination accent
    const tokens = await hero.evaluate((el) => {
      const st = getComputedStyle(el);
      return {
        ink: st.getPropertyValue("--hj-ink").trim(),
        accent: st.getPropertyValue("--hj-accent").trim(),
      };
    });
    expect(tokens.ink.toUpperCase()).toBe("#FFF6E6");
    expect(tokens.accent).toBeTruthy();

    // Navbar transparent + light over hero
    await expect(page.locator('[data-hero-nav="true"]')).toBeVisible();

    // Selected card for Chùa Cầu should open automatically
    const infoCard = page.locator(".hj-icard");
    await expect(infoCard).toBeVisible({ timeout: 10000 });
    await expect(infoCard).toContainText("Chùa Cầu");
    await expect(infoCard).toContainText("Xem trên bản đồ");
    await expect(infoCard).toContainText("Xem tour");
    await expect(infoCard).toContainText("Xem khách sạn");
    await expect(infoCard).toContainText("Hỏi AI về di sản này");

    // Open detail drawer and check full action suite & pricing box
    await infoCard.getByRole("button", { name: "Chi tiết" }).click();
    const drawer = page.locator(".hj-detail.is-on");
    await expect(drawer).toBeVisible();
    await expect(drawer.locator(".hj-dt-member-box")).toBeVisible();

    // Navigate via "Xem tour" inside drawer -> /booking/tours?dest=hoi-an
    await drawer.locator('[data-hj-dt="tours"]').click();
    await page.waitForURL(/\/booking\/tours/, { timeout: 10000 });
    expect(page.url()).toContain("dest=hoi-an");

    // Browser Back returns to homepage hero with zero intro replay & zero duplicate cursors/petals/scroll lock
    await page.goBack();
    await page.waitForURL(/\/\?dest=hoi-an|\/$/);
    await expect(hero).toBeVisible({ timeout: 10000 });
    await expect(page.locator(".hj-intro")).toHaveCount(0);
    await expect(page.locator(".hj-cursor")).toHaveCount(1);
    await expect(page.locator(".hj-petals")).toHaveCount(1);

    const scrollerLocked = await page
      .locator('[data-hj-scroller="true"]')
      .evaluate((el) => el.classList.contains("hj-lenis-stopped"));
    expect(scrollerLocked).toBe(false);

    // Scroll down into #hj-main-content -> navbar releases hero transparent mode
    await page.locator("#hj-main-content").scrollIntoViewIfNeeded();
    await expect(page.locator('[data-hero-nav="false"]')).toBeVisible({ timeout: 5000 });

    expect(pageErrors).toEqual([]);
  });

  test("dish deep link omits unsupported Ăn ở đâu button and routes to tours", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/?dest=hue&spot=bun-bo-hue");

    const infoCard = page.locator(".hj-icard");
    await expect(infoCard).toBeVisible({ timeout: 15000 });
    await expect(infoCard).toContainText("Bún Bò Huế");
    await expect(infoCard.getByRole("button", { name: "Ăn ở đâu" })).toHaveCount(0);

    await infoCard.getByRole("button", { name: "Xem tour" }).click();
    await page.waitForURL(/\/booking\/tours/, { timeout: 10000 });
    expect(page.url()).toContain("dest=hue");
  });

  test("offline places API cleanly falls back to data.js and sponsored frame + quota work end-to-end", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // 1. Offline API fallback test
    await page.route("**/api/places/**", (route) => route.abort());
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/?skipIntro=1");
    await expect(page.locator(".hj-stage")).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".hj-title-base")).toContainText(/HỘI AN/i);
    await page.unroute("**/api/places/**");

    // 2. Sponsored frame + VIP/Free state + Quota check via deterministic test routes
    await page.addInitScript(() => {
      window.sessionStorage.removeItem("travelai_hj_api_cache_v1");
      window.sessionStorage.setItem("travelai_hj_intro_seen_v1", "1");
    });

    let impressionFired = false;
    let clickFired = false;
    await page.route("**/api/monetization/sponsored*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            id: "sp-hero-1",
            packageCode: "FEATURED_HERO",
            packageName: "Featured Hero",
            targetKind: "TOUR",
            targetId: 1,
            targetName: "Du thuyền Sông Hoài Đêm",
            targetLocation: "Hội An",
            targetProvince: "Đà Nẵng",
            targetPrice: 900000,
            targetImage: "/images/hero-journey/HoiAn/mainHoiAn.jpg",
            headline: "Trải nghiệm thả đèn lồng đặc quyền",
            sponsoredLabel: "Tài trợ",
          },
        ]),
      }),
    );
    await page.route("**/api/monetization/sponsored/sp-hero-1/impression", (route) => {
      impressionFired = true;
      return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    });
    await page.route("**/api/monetization/sponsored/sp-hero-1/click", (route) => {
      clickFired = true;
      return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    });

    await page.goto("/?dest=hoi-an&spot=sponsored-sp-hero-1&flat=1");
    await expect(page.locator(".hj-pframe--sponsored")).toHaveCount(1, { timeout: 15000 });
    await expect(page.locator(".hj-icard")).toBeVisible({ timeout: 10000 });
    await expect(page.locator(".hj-icard")).toContainText("Tài trợ");
    expect(impressionFired).toBe(true);

    await page.locator('[data-hj-card="sponsored"]').click();
    await page.waitForURL(/\/booking\/tours\/1/, { timeout: 10000 });
    expect(clickFired).toBe(true);
    expect(pageErrors).toEqual([]);
  });

  test("mobile viewport 390x844 renders responsive horizontal polaroid rails without overflow", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/?skipIntro=1");
    await expect(page.locator(".hj-mrails")).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".hj-mframe").first()).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    await page.locator(".hj-mframe").first().click();
    await expect(page.locator(".hj-icard")).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("logged-in user state syncs greeting, membership badge in both navbar modes, VIP pricing, and AI quota guard", async ({
    page,
    request,
    baseURL,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const uniqueEmail = `hero-e2e-${Date.now()}@example.com`;
    const reg = await request.post(`${baseURL}/api/auth/register`, {
      data: {
        name: "Ngoc Tester",
        email: uniqueEmail,
        password: "Password123!",
      },
    });
    expect(reg.ok()).toBe(true);
    const authPayload = (await reg.json()) as { token: string };
    expect(authPayload.token).toBeTruthy();

    await page.addInitScript((token) => {
      window.localStorage.setItem("travelai_token", token);
      window.sessionStorage.setItem("travelai_hj_intro_seen_v1", "1");
    }, authPayload.token);

    let mode = "VIP";
    await page.route("**/api/monetization/me", (route) => {
      const vip = mode === "VIP";
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          currentSubscription: vip
            ? {
                id: "sub-vip",
                planCode: "VIP",
                planName: "Explorer VIP",
                badge: "💎 Explorer",
                discountPercent: 10,
                waiveFirstRescheduleFee: true,
                unlimitedAi: true,
                status: "ACTIVE",
              }
            : {
                id: "sub-free",
                planCode: "FREE",
                planName: "Cơ Bản (Free)",
                badge: null,
                discountPercent: 0,
                waiveFirstRescheduleFee: false,
                unlimitedAi: false,
                status: "ACTIVE",
              },
          totalBookingSavedVnd: vip ? 500000 : 0,
          aiQuota: vip
            ? {
                tier: "VIP",
                planName: "Explorer VIP",
                badge: "💎 Explorer",
                unlimited: true,
                usedToday: 3,
                dailyLimit: null,
                remaining: null,
              }
            : {
                tier: "FREE",
                planName: "Cơ Bản (Free)",
                badge: null,
                unlimited: false,
                usedToday: 10,
                dailyLimit: 10,
                remaining: 0,
              },
          subscriptionHistory: [],
          campaigns: [],
        }),
      });
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/?dest=hoi-an&spot=chua-cau&flat=1");

    // VIP state: navbar badge + hero greeting + Lịch trình của bạn + Mở VIP Concierge + -10% discount
    const heroHeader = page.locator('[data-hero-nav="true"]');
    await expect(heroHeader).toBeVisible({ timeout: 15000 });
    await expect(heroHeader).toContainText("💎 Explorer");
    await expect(page.locator(".hj-userbar")).toContainText("Ngoc Tester");
    await expect(page.locator(".hj-userbar")).toContainText("Lịch trình của bạn");

    const infoCard = page.locator(".hj-icard");
    await expect(infoCard).toBeVisible({ timeout: 10000 });
    await expect(infoCard).toContainText("Mở VIP Concierge");
    await expect(infoCard).toContainText("-10%");

    // Scroll out of hero -> navbar retains VIP badge in normal light mode
    await page.locator("#hj-main-content").scrollIntoViewIfNeeded();
    const normalHeader = page.locator('[data-hero-nav="false"]');
    await expect(normalHeader).toBeVisible({ timeout: 5000 });
    await expect(normalHeader).toContainText("💎 Explorer");

    // Switch to Free with 10/10 quota exhausted -> clicking AI button shows quota message instead of navigating
    mode = "FREE";
    await page.goto("/?dest=hoi-an&spot=chua-cau&flat=1");
    await expect(page.locator(".hj-icard")).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".hj-icard")).toContainText("Lên lịch trình AI");
    await page.locator('[data-hj-card="itinerary"]').click();
    await expect(page.locator(".hj-ic-quota")).toContainText("10 lượt AI miễn phí hôm nay");
    expect(pageErrors).toEqual([]);
  });

  test("destination page shares DestinationFrames (mode=page), dark mode, quality=low, missing-data, 10x hero<->page loop, and screenshots", async ({
    page,
  }) => {
    test.setTimeout(90000);
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    // Screenshots go to HERO_SHOTS_DIR when set, otherwise to this test run's output folder.
    const ARTIFACTS = process.env.HERO_SHOTS_DIR || test.info().outputDir;

    // 1. Desktop 1440px hero screenshot
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/?skipIntro=1");
    await expect(page.locator('[data-hj-hero="true"] .hj-stage')).toBeVisible({ timeout: 15000 });
    await expect(page.locator("canvas.hj-stage-gl")).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(450);
    await page.screenshot({ path: `${ARTIFACTS}/pass-hero-1440.png` });

    // 2. Destination page with ?dest=hoi-an&spot=chua-cau: shared frames, no old culture/dish picker blocks
    await page.goto("/destination/hoi-an?dest=hoi-an&spot=chua-cau");
    const destFrames = page.locator('[data-hj-destination-frames="true"].hj-root--page');
    await expect(destFrames).toBeVisible({ timeout: 15000 });
    await expect(destFrames.locator(".hj-intro")).toHaveCount(0);
    await expect(page.locator("text=02 · VĂN HÓA & ẨM THỰC")).toHaveCount(0);
    await expect(page.locator(".hj-icard")).toBeVisible({ timeout: 10000 });
    await page.keyboard.press("Escape");
    await expect(page.locator(".hj-icard")).toBeHidden();
    await expect(page.getByText("Chỉ đường bằng Google Maps")).toBeVisible();
    await expect(page.getByText("Lên lịch trình AI").last()).toBeVisible();
    await expect(page.getByText("Hỏi AI về di sản này").last()).toBeVisible();
    await page.screenshot({ path: `${ARTIFACTS}/pass-dest-1440.png` });

    // 3. Dark/Light mode toggle updates root data-theme without crashing hero
    await page.getByRole("button", { name: /Chuyển sang giao diện tối/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("button", { name: /Chuyển sang giao diện sáng/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    // 4. ?quality=low forces flat-DOM mode & disables WebGL/petals/blur
    await page.goto("/?skipIntro=1&quality=low");
    await expect(page.locator(".hj-root.hj-q-low")).toBeVisible({ timeout: 15000 });
    await expect(page.locator("canvas.hj-petals")).toHaveCount(0);
    await expect(page.locator(".hj-rail-flat--left .hj-pframe").first()).toBeVisible();

    // 5. Missing-data destination renders "Đang cập nhật" with zero broken images
    await page.goto("/destination/unknown-place?dest=unknown-place");
    await expect(page.locator('[data-hj-destination-frames="true"]')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('[data-hj-destination-frames="true"]')).toContainText("Đang cập nhật");
    const brokenImgs = await page.evaluate(() =>
      Array.from(document.querySelectorAll("img"))
        .filter((im) => im.getAttribute("src") && im.complete && im.naturalWidth === 0)
        .length,
    );
    expect(brokenImgs).toBe(0);

    // 6. Hero <-> Page navigation 10 times without duplicate cursor/petals or scroll lock
    for (let cycle = 0; cycle < 10; cycle++) {
      await page.goto("/?skipIntro=1");
      await expect(page.locator('[data-hj-hero="true"] .hj-stage')).toBeVisible({ timeout: 15000 });
      await page.goto("/destination/hue?dest=hue");
      await expect(page.locator('[data-hj-destination-frames="true"] .hj-stage')).toBeVisible({ timeout: 15000 });
    }
    await page.goto("/?skipIntro=1");
    await expect(page.locator('[data-hj-hero="true"] .hj-stage')).toBeVisible({ timeout: 15000 });
    expect(await page.locator(".hj-cursor").count()).toBeLessThanOrEqual(1);
    expect(await page.locator(".hj-petals").count()).toBeLessThanOrEqual(1);
    const scrollLocked = await page
      .locator('[data-hj-scroller="true"]')
      .evaluate((el) => el.classList.contains("hj-lenis-stopped"));
    expect(scrollLocked).toBe(false);

    // 7. Mobile 390px screenshots for Hero and Destination Page
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/?skipIntro=1");
    await expect(page.locator(".hj-mrails")).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${ARTIFACTS}/pass-hero-390.png` });
    await page.goto("/destination/hoi-an?dest=hoi-an");
    await expect(page.locator('[data-hj-destination-frames="true"] .hj-mrails')).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${ARTIFACTS}/pass-dest-390.png` });

    expect(pageErrors).toEqual([]);
  });
});

test("a place name is shown as text, never run as markup", async ({ page }) => {
  const place = {
    id: 9077, name: `Hồ "Thử" <img src=x onerror="window.__ran=1">`, province: "Hà Nội", landmarkCode: null,
    description: `Mô tả <img src=x onerror="window.__ran=1">`, imageUrl: "/images/landmarks/ho_hoan_kiem.jpg", latitude: null, longitude: null,
  };
  const answer = (json: unknown) => ({ json, headers: { "access-control-allow-origin": "*" } });
  await page.route("**/api/places", (route) => route.fulfill(answer([place])));
  await page.route("**/api/places/9077", (route) => route.fulfill(answer(place)));
  await page.goto("/destination/9077");
  await expect(page.locator(".hj-rail-a11y__btn").first()).toBeAttached();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as { __ran?: number }).__ran)).toBeUndefined();
  expect(await page.locator(".hj-rail-a11y__btn").first().getAttribute("aria-label")).toContain(place.name);
});
