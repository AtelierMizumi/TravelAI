import test from "node:test";
import assert from "node:assert/strict";
import {
  bookingStatusLabel,
  formatAdLabel,
  isTerminalOrderStatus,
  MAX_POLL_ATTEMPTS,
  POLL_INTERVAL_MS,
  shouldRenderAdPlacement,
} from "../src/services/marketplace.ts";

test("free users with active banners see ad placement", () => {
  assert.equal(
    shouldRenderAdPlacement({
      premium: false,
      adsDisabled: false,
      banners: [
        {
          id: 1,
          campaignId: 10,
          advertiser: "Partner",
          title: "Da Nang Summer",
          imageUrl: "https://example.test/a.jpg",
          targetUrl: "/booking/tours",
          placement: "HOME_TOP",
          label: "Quảng cáo",
        },
      ],
    }),
    true,
  );
});

test("premium users never render ad placements", () => {
  assert.equal(
    shouldRenderAdPlacement({
      premium: true,
      adsDisabled: true,
      banners: [
        {
          id: 1,
          campaignId: 10,
          advertiser: "Partner",
          title: "Should Stay Hidden",
          imageUrl: "https://example.test/a.jpg",
          targetUrl: "/booking/tours",
          placement: "HOME_TOP",
          label: "Quảng cáo",
        },
      ],
    }),
    false,
  );
});

test("ad labels default clearly to Quảng cáo", () => {
  assert.equal(formatAdLabel(""), "Quảng cáo");
  assert.equal(formatAdLabel("Được tài trợ"), "Được tài trợ");
});

test("polling bounds and terminal status detection behave safely", () => {
  assert.ok(POLL_INTERVAL_MS >= 3000 && POLL_INTERVAL_MS <= 5000);
  assert.ok(MAX_POLL_ATTEMPTS > 0 && MAX_POLL_ATTEMPTS <= 30);
  assert.equal(isTerminalOrderStatus("PENDING_PAYMENT"), false);
  assert.equal(isTerminalOrderStatus("CONFIRMED"), true);
  assert.equal(isTerminalOrderStatus("PAYMENT_FAILED"), true);
  assert.match(bookingStatusLabel("PENDING_PAYMENT"), /IPN/);
});
