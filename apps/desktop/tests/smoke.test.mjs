import { test } from "node:test";
import assert from "node:assert/strict";
import { smokeVerdict } from "../src/smoke.mjs";

const good = { title: "TravelAI", url: "app://travelai/", text: 1604, api: "200 1" };

test("a rendered page that reaches the API passes", () => {
  assert.equal(smokeVerdict(good).ok, true);
});

for (const [name, change] of [
  ["an empty page", { text: 0 }],
  ["a blocked API call", { api: "blocked: Failed to fetch" }],
  ["an API error", { api: "500 0" }],
  ["the in-app error page", { errorPage: true }],
  ["the missing-bundle page", { url: "file:///opt/TravelAI/resources/app.asar/src/offline.html" }],
  ["a page without its title", { title: "" }],
]) {
  test(`${name} fails with a reason`, () => {
    const verdict = smokeVerdict({ ...good, ...change });
    assert.equal(verdict.ok, false);
    assert.ok(verdict.reason.length > 0);
  });
}
