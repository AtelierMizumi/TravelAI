import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  clampCameraToWalkableBounds,
  detectQualityTier,
  HOI_AN_LANDMARKS,
  resolveRenderMode,
} from "../src/components/intro-3d/hybrid-immersive.ts";

test("quality tier adapts DPR and mesh resolution across low/medium/high devices", () => {
  const low = detectQualityTier({ width: 360, deviceMemory: 2, hardwareConcurrency: 4 });
  assert.equal(low.tier, "low");
  assert.equal(low.maxDpr, 1.0);

  const med = detectQualityTier({ width: 768, deviceMemory: 4, hardwareConcurrency: 6 });
  assert.equal(med.tier, "medium");
  assert.equal(med.maxDpr, 1.5);

  const high = detectQualityTier({ width: 1920, deviceMemory: 16, hardwareConcurrency: 12 });
  assert.equal(high.tier, "high");
  assert.equal(high.maxDpr, 2.0);
});

test("walkable bounds collision clamping prevents camera from exiting verified space", () => {
  const bounds = { min: [-0.85, -0.35, -1.05], max: [0.85, 0.45, 0.65] };
  assert.deepEqual(clampCameraToWalkableBounds([5.0, -3.0, -9.0], bounds), [0.85, -0.35, -1.05]);
  assert.deepEqual(clampCameraToWalkableBounds([0.1, 0.1, -0.2], bounds), [0.1, 0.1, -0.2]);
});

test("hybrid render mode selects Gaussian Splat -> Mesh -> Panorama+Depth fallback honestly", () => {
  assert.equal(resolveRenderMode({ splatUrl: "/assets/immersive/hoi-an/splat/scene.html", meshUrl: null }), "gaussian_splat");
  assert.equal(resolveRenderMode({ splatUrl: null, meshUrl: "/assets/immersive/hoi-an/mesh/hoi-an.glb" }), "photogrammetry_mesh");
  assert.equal(resolveRenderMode({ splatUrl: null, meshUrl: null }), "panorama_depth_fallback");
});

test("all 5 immersive metadata.json manifests exist and report honest pending splat/mesh status", () => {
  assert.ok(HOI_AN_LANDMARKS.length >= 3);
  const slugs = ["hoi-an", "golden-bridge", "ha-long", "fansipan", "trang-an"];
  for (const slug of slugs) {
    const file = path.resolve(process.cwd(), "public/assets/immersive", slug, "metadata.json");
    assert.ok(fs.existsSync(file), `missing metadata.json for ${slug}`);
    const parsed = JSON.parse(fs.readFileSync(file, "utf-8"));
    assert.equal(parsed.id, slug);
    assert.equal(parsed.splatUrl, null);
    assert.equal(parsed.meshUrl, null);
    assert.equal(parsed.assetStatus, "pending_splat_and_mesh");
    assert.ok(parsed.walkableBounds?.min?.length === 3);
    assert.ok(parsed.sourceAttribution.length > 0);
  }
});
