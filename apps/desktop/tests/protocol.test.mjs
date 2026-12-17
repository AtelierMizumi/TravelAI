import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveAppPath } from "../src/protocol.mjs";

test("a static asset resolves inside the web root", () => {
  assert.equal(resolveAppPath("/r", "app://travelai/_expo/static/a.js"), "/r/_expo/static/a.js");
});

test("a client-side route falls back to index.html", () => {
  assert.equal(resolveAppPath("/r", "app://travelai/destination/3"), "/r/index.html");
  assert.equal(resolveAppPath("/r", "app://travelai/"), "/r/index.html");
});

test("encoded traversal outside the root is rejected", () => {
  assert.equal(resolveAppPath("/r", "app://travelai/..%2f..%2fetc/passwd"), null);
  assert.equal(resolveAppPath("/r", "app://travelai/%2e%2e%2f%2e%2e%2fetc%2fpasswd"), null);
});

test("plain dot segments are normalised by the URL parser and stay inside the root", () => {
  const p = resolveAppPath("/r", "app://travelai/../etc/passwd");
  assert.ok(p === null || p.startsWith("/r/"), String(p));
});

test("a malformed URL is rejected instead of throwing", () => {
  assert.equal(resolveAppPath("/r", "not a url"), null);
  assert.equal(resolveAppPath("/r", "app://travelai/%E0%A4%A"), null);
});
