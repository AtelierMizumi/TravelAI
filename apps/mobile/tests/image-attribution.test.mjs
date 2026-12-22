import test from "node:test";
import assert from "node:assert/strict";
import { parseImageAttribution } from "../src/services/image-attribution.ts";

test("a catalogue attribution becomes a short credit with its source link", () => {
  assert.deepEqual(parseImageAttribution("https://commons.wikimedia.org/wiki/File:A.jpg | CC BY 2.0 | thalling55"), {
    text: "thalling55 · CC BY 2.0 · Wikimedia", url: "https://commons.wikimedia.org/wiki/File:A.jpg",
  });
  assert.equal(
    parseImageAttribution("https://commons.wikimedia.org/wiki/File:B.jpg | CC BY 4.0 | This Photo was taken by Supanut Arunoprayote. Feel free to use any of my images, but please mention me.").text,
    "Supanut Arunoprayote · CC BY 4.0 · Wikimedia",
  );
  assert.equal(parseImageAttribution("https://commons.wikimedia.org/wiki/File:C.jpg | CC BY 2.0 | . Ray in Manila").text, ". Ray in Manila · CC BY 2.0 · Wikimedia");
});

test("other attributions are shown as they are, and only https links open", () => {
  assert.deepEqual(parseImageAttribution("Ảnh của nhóm"), { text: "Ảnh của nhóm", url: null });
  assert.deepEqual(parseImageAttribution("javascript:alert(1) | CC BY | x"), { text: "javascript:alert(1) | CC BY | x", url: null });
  assert.deepEqual(parseImageAttribution("https://example.test/a.jpg | CC0 | Lan"), { text: "Lan · CC0", url: "https://example.test/a.jpg" });
});
