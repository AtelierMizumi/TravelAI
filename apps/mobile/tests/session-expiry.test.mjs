import assert from "node:assert/strict";
import test from "node:test";
import { requestJson } from "../src/services/transport.ts";

function respond(status, body) {
  return async () => ({ ok: status >= 200 && status < 300, status, json: async () => body });
}

test("a 401 response reports the expired session once and throws ApiError with status 401", async () => {
  const original = globalThis.fetch;
  let expiredCalls = 0;
  try {
    globalThis.fetch = respond(401, { message: "expired" });
    await assert.rejects(
      requestJson("http://127.0.0.1:8080/api/booking", {}, () => { expiredCalls += 1; }),
      (error) => error.status === 401 && error.message === "expired",
    );
    assert.equal(expiredCalls, 1);
  } finally {
    globalThis.fetch = original;
  }
});

test("a successful response does not report session expiry", async () => {
  const original = globalThis.fetch;
  let expiredCalls = 0;
  try {
    globalThis.fetch = respond(200, { ok: true });
    const data = await requestJson("http://127.0.0.1:8080/api/booking", {}, () => { expiredCalls += 1; });
    assert.deepEqual(data, { ok: true });
    assert.equal(expiredCalls, 0);
  } finally {
    globalThis.fetch = original;
  }
});
