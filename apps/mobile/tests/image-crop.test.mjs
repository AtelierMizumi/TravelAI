import test from "node:test";
import assert from "node:assert/strict";
import { cropRect, exportRect, fitFrame, initialView, maxZoom, panBy, zoomBy } from "../src/services/imageCrop.ts";

const photo = { width: 4000, height: 3000 };

test("the default view keeps the whole photo", () => {
  assert.deepEqual(exportRect(photo, initialView(photo)), { x: 0, y: 0, width: 4000, height: 3000 });
});

test("a fixed aspect takes the largest centred area", () => {
  assert.deepEqual(exportRect(photo, initialView(photo, 1)), { x: 500, y: 0, width: 3000, height: 3000 });
  assert.deepEqual(exportRect(photo, initialView(photo, 16 / 9)), { x: 0, y: 375, width: 4000, height: 2250 });
});

test("zooming narrows the area around the current centre", () => {
  assert.deepEqual(exportRect(photo, zoomBy(photo, initialView(photo), 2)), { x: 1000, y: 750, width: 2000, height: 1500 });
});

test("zoom stays between the whole photo and the usable limit", () => {
  assert.equal(zoomBy(photo, initialView(photo), 0.1).zoom, 1);
  assert.equal(zoomBy(photo, initialView(photo), 100).zoom, 6);
  assert.equal(maxZoom({ width: 400, height: 300 }, null), 3); // never below 100 px on the short side
  assert.equal(maxZoom({ width: 80, height: 60 }, null), 1);
});

test("dragging moves the photo with the finger and stops at its edges", () => {
  const zoomed = zoomBy(photo, initialView(photo), 2);
  // 400 px wide frame shows 2000 source px, so 100 px right reveals 500 px more on the left.
  assert.deepEqual(exportRect(photo, panBy(photo, zoomed, 100, 0, 400)), { x: 500, y: 750, width: 2000, height: 1500 });
  assert.deepEqual(exportRect(photo, panBy(photo, zoomed, 9999, 9999, 400)), { x: 0, y: 0, width: 2000, height: 1500 });
  assert.deepEqual(exportRect(photo, panBy(photo, zoomed, -9999, -9999, 400)), { x: 2000, y: 1500, width: 2000, height: 1500 });
});

test("zooming out next to an edge pulls the area back inside the photo", () => {
  const corner = panBy(photo, zoomBy(photo, initialView(photo), 4), -9999, -9999, 400);
  const rect = cropRect(photo, zoomBy(photo, corner, 0.5));
  assert.equal(rect.x + rect.width, 4000);
  assert.equal(rect.y + rect.height, 3000);
});

test("exported areas are whole pixels inside the photo, even for odd sizes", () => {
  const odd = { width: 1001, height: 333 };
  for (const aspect of [null, 1, 4 / 3, 3 / 4, 16 / 9]) {
    const rect = exportRect(odd, panBy(odd, zoomBy(odd, initialView(odd, aspect), 1.7), -9999, -9999, 317));
    for (const value of Object.values(rect)) assert.ok(Number.isInteger(value) && value >= 0);
    assert.ok(rect.width > 0 && rect.x + rect.width <= odd.width);
    assert.ok(rect.height > 0 && rect.y + rect.height <= odd.height);
  }
});

test("the frame fits the stage without changing the aspect", () => {
  assert.deepEqual(fitFrame(photo, null, { width: 400, height: 400 }), { width: 400, height: 300 });
  assert.deepEqual(fitFrame(photo, 3 / 4, { width: 400, height: 400 }), { width: 300, height: 400 });
});
