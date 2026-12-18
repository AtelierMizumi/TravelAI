import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHomeBannerSlides,
  compute3DTilt,
  DEFAULT_HOME_SLIDES,
  stepSlideIndex,
} from "../src/services/banner-3d.ts";

test("3D tilt clamps normalized cursor coordinates and computes inverse pitch", () => {
  const center = compute3DTilt(0, 0);
  assert.deepEqual(center, { rotateX: 0, rotateY: 0, parallaxX: 0, parallaxY: 0 });

  const corner = compute3DTilt(2, -2, 7, 10);
  assert.equal(corner.rotateX, 7);
  assert.equal(corner.rotateY, 10);
  assert.equal(corner.parallaxX, 14);
  assert.equal(corner.parallaxY, -10);
});

test("slide index wraps cleanly forward and backward", () => {
  assert.equal(stepSlideIndex(0, -1, 4), 3);
  assert.equal(stepSlideIndex(3, 1, 4), 0);
  assert.equal(stepSlideIndex(1, 1, 4), 2);
});

test("home 3D carousel includes sponsored ad slides for Free users and hides them for Premium", () => {
  const freeSlides = buildHomeBannerSlides({
    premium: false,
    adsDisabled: false,
    banners: [
      {
        id: 2001,
        campaignId: 1001,
        advertiser: "VietTravel Partner",
        title: "Bay thẳng Đà Nẵng",
        imageUrl: "https://example.test/dn.jpg",
        targetUrl: "/booking/tours",
        placement: "HOME_TOP",
        label: "Quảng cáo",
      },
    ],
  });
  assert.equal(freeSlides.length, DEFAULT_HOME_SLIDES.length + 1);
  assert.equal(freeSlides[0].isAd, true);
  assert.equal(freeSlides[0].adLabel, "Quảng cáo");

  const premiumSlides = buildHomeBannerSlides({
    premium: true,
    adsDisabled: true,
    banners: [
      {
        id: 2001,
        campaignId: 1001,
        advertiser: "VietTravel Partner",
        title: "Should Be Hidden",
        imageUrl: "https://example.test/dn.jpg",
        targetUrl: "/booking/tours",
        placement: "HOME_TOP",
        label: "Quảng cáo",
      },
    ],
  });
  assert.equal(premiumSlides.length, DEFAULT_HOME_SLIDES.length);
  assert.equal(premiumSlides.some((s) => s.isAd), false);
});

test("default home slides never link to unimplemented /marketplace routes", () => {
  for (const slide of DEFAULT_HOME_SLIDES) {
    assert.equal(
      slide.targetUrl.startsWith("/marketplace/"),
      false,
      `Slide ${slide.id} points to unimplemented route ${slide.targetUrl}`,
    );
  }
});
