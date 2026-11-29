import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  makePlaceholderSvgDataUri,
  resolveResponsiveAsset,
} from "../src/hero-journey/images.js";
import {
  collectImageRecords,
  parseDimensions,
  validateImageRecords,
} from "../scripts/check-images.mjs";

const PUBLIC_DIR = path.resolve(import.meta.dirname, "../public");

test("resolveResponsiveAsset produces 640w/1280w/1920w/blur WebP URLs for known local images and SVG placeholder for empty URL", () => {
  const asset = resolveResponsiveAsset("/images/journey/02-ba-na-clouds.jpg", "Bà Nà Hills");
  assert.equal(asset.isPlaceholder, false);
  assert.equal(asset.src, "/images/opt/images__journey__02-ba-na-clouds-1280w.webp");
  assert.equal(asset.blurSrc, "/images/opt/images__journey__02-ba-na-clouds-blur.webp");
  assert.ok(asset.srcset.includes("640w") && asset.srcset.includes("1280w") && asset.srcset.includes("1920w"));

  const empty = resolveResponsiveAsset("", "Hội An");
  assert.equal(empty.isPlaceholder, true);
  assert.ok(empty.src.startsWith("data:image/svg+xml"));

  const svg = makePlaceholderSvgDataUri("Chùa Cầu");
  assert.ok(svg.includes(encodeURIComponent("Chùa Cầu")));
});

test("check-images validates all curated local destination/landmark/cuisine assets with 0 broken entries", async () => {
  const records = await collectImageRecords(PUBLIC_DIR);
  assert.ok(records.length >= 50, `Expected >= 50 verified image entries, got ${records.length}`);

  const { checked, broken } = await validateImageRecords(records, { publicDir: PUBLIC_DIR });
  assert.equal(broken.length, 0, `Unexpected broken image entries: ${JSON.stringify(broken)}`);
  assert.equal(checked.length, records.length);

  // Confirm Bà Nà Hills Golden Bridge exists and meets minimum width
  const baNaDims = parseDimensions(path.join(PUBLIC_DIR, "images/journey/02-ba-na-clouds.jpg"));
  assert.ok(baNaDims && baNaDims.width >= 640);
});

test("validateImageRecords rejects empty URLs, external hotlinks, and missing files", async () => {
  const { broken } = await validateImageRecords(
    [
      { source: "test", dest: "a", kind: "asset", id: "empty", url: "" },
      { source: "test", dest: "b", kind: "asset", id: "hotlink", url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb" },
      { source: "test", dest: "c", kind: "asset", id: "missing", url: "/images/landmarks/does-not-exist.jpg" },
    ],
    { publicDir: PUBLIC_DIR },
  );
  assert.equal(broken.length, 3);
  assert.equal(broken[0].reason, "EMPTY_URL");
  assert.equal(broken[1].reason, "EXTERNAL_HOTLINK_FORBIDDEN");
  assert.equal(broken[2].reason, "FILE_MISSING");
});

test("landmark-media.ts maps mismatched Unsplash URLs to verified local files on disk", () => {
  const src = fs.readFileSync(
    path.resolve(import.meta.dirname, "../src/services/landmark-media.ts"),
    "utf8",
  );
  const matches = [...src.matchAll(/:\s*"(\/images\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(matches.length >= 10, "Expected curated local fallback mappings in landmark-media.ts");
  for (const relUrl of matches) {
    const absPath = path.join(PUBLIC_DIR, relUrl.replace(/^\/+/, ""));
    assert.ok(fs.existsSync(absPath), `Fallback asset missing on disk: ${relUrl}`);
  }
});
