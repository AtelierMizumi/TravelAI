import { expect, test } from "@playwright/test";

// Review Focus 3: long Vietnamese destination names must wrap inside a 360 px screen, never overflow it.
test("hero text stays inside a 360 px viewport", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/?dest=hoi-an");

  const hero = page.locator('[data-hj-hero="true"]');
  await expect(hero).toBeVisible({ timeout: 15000 });

  const overflowing = await hero.evaluate((root) => {
    const vw = document.documentElement.clientWidth;
    const bad: string[] = [];
    for (const el of Array.from(root.querySelectorAll<HTMLElement>("h1, h2, h3, p, span, button, a"))) {
      const r = el.getBoundingClientRect();
      if (r.width === 0) continue;
      // Rail items inside a horizontal scroller (.hj-mrails, overflow-x:auto) sit off-screen by design.
      let scroller = el.parentElement;
      let inRail = false;
      while (scroller && scroller !== root.parentElement) {
        const ox = getComputedStyle(scroller).overflowX;
        if (ox === "auto" || ox === "scroll") { inRail = true; break; }
        scroller = scroller.parentElement;
      }
      if (inRail) continue;
      if (r.right > vw + 1 || r.left < -1) bad.push(`${el.tagName} "${(el.textContent || "").trim().slice(0, 40)}" ${Math.round(r.left)}-${Math.round(r.right)}`);
    }
    return bad;
  });
  expect(overflowing, overflowing.join("\n")).toEqual([]);
});
