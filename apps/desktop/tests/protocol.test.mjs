import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { resolveAppPath } from "../src/protocol.mjs";

const root = path.resolve("/r");

test("a static asset resolves inside the web root", () => {
  assert.equal(resolveAppPath(root, "app://travelai/_expo/static/a.js"), path.join(root, "_expo", "static", "a.js"));
});

test("a client-side route falls back to index.html", () => {
  assert.equal(resolveAppPath(root, "app://travelai/destination/3"), path.join(root, "index.html"));
  assert.equal(resolveAppPath(root, "app://travelai/"), path.join(root, "index.html"));
});

test("encoded traversal outside the root is rejected", () => {
  assert.equal(resolveAppPath(root, "app://travelai/..%2f..%2fetc/passwd"), null);
  assert.equal(resolveAppPath(root, "app://travelai/%2e%2e%2f%2e%2e%2fetc%2fpasswd"), null);
});

test("plain dot segments are normalised by the URL parser and stay inside the root", () => {
  const p = resolveAppPath(root, "app://travelai/../etc/passwd");
  assert.ok(p === null || p.startsWith(root + path.sep), String(p));
});

test("a malformed URL is rejected instead of throwing", () => {
  assert.equal(resolveAppPath(root, "not a url"), null);
  assert.equal(resolveAppPath(root, "app://travelai/%E0%A4%A"), null);
});
