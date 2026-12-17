import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCsp, rewriteRequestHeaders, rewriteResponseHeaders, isAllowedNavigation } from "../src/security.mjs";

const API = "https://travelai.minhthuan.dev";
const APP = "app://travelai";

test("CSP allows only self and the API origin over https and wss", () => {
  const csp = buildCsp(API);
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /connect-src 'self' https:\/\/travelai\.minhthuan\.dev wss:\/\/travelai\.minhthuan\.dev/);
  assert.doesNotMatch(csp, /unsafe-eval/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe-inline/);
});

test("Origin is rewritten to the API origin and other headers are kept", () => {
  const out = rewriteRequestHeaders({ origin: APP, Accept: "x", Authorization: "Bearer t" }, API);
  assert.equal(out.Origin ?? out.origin, API);
  assert.equal(out.Accept, "x");
  assert.equal(out.Authorization, "Bearer t");
  assert.equal(Object.keys(out).filter((k) => k.toLowerCase() === "origin").length, 1);
});

test("a request without Origin is left alone", () => {
  assert.deepEqual(rewriteRequestHeaders({ Accept: "x" }, API), { Accept: "x" });
});

test("Access-Control-Allow-Origin is rewritten to the app origin, once", () => {
  const out = rewriteResponseHeaders({ "access-control-allow-origin": [API], Vary: ["Origin"], "Content-Type": ["json"] }, APP);
  const keys = Object.keys(out).filter((k) => k.toLowerCase() === "access-control-allow-origin");
  assert.equal(keys.length, 1);
  assert.deepEqual(out[keys[0]], [APP]);
  assert.deepEqual(out.Vary, ["Origin"]);
});

test("a response without CORS headers is untouched", () => {
  assert.deepEqual(rewriteResponseHeaders({ "Content-Type": ["x"] }, APP), { "Content-Type": ["x"] });
});

test("only the app origin may be navigated to inside the window", () => {
  assert.equal(isAllowedNavigation("app://travelai/destination/1", APP), true);
  assert.equal(isAllowedNavigation("https://evil.example/", APP), false);
  assert.equal(isAllowedNavigation("https://travelai.minhthuan.dev/", APP), false);
  assert.equal(isAllowedNavigation("javascript:alert(1)", APP), false);
});
