import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolveResponsiveAsset } from "../src/hero-journey/images.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOBILE_ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(MOBILE_ROOT, "public");

const CURATED_IMAGE_DIRS = [
  "images/hero-journey/HoiAn",
  "images/immersive/destinations",
  "images/immersive/monuments",
  "images/immersive/cuisine",
  "images/immersive/culture",
  "images/landmarks",
  "images/culture",
  "images/journey",
];

const CURATED_LANDMARK_FALLBACKS = [
  { id: "vinh-ha-long", url: "/images/immersive/destinations/ha-long-hero-desktop.webp" },
  { id: "ba-na-hills", url: "/images/journey/02-ba-na-clouds.jpg" },
  { id: "hoi-an", url: "/images/immersive/destinations/hoi-an-hero-desktop.webp" },
  { id: "phu-quoc", url: "/images/immersive/destinations/phu-quoc-hero-desktop.webp" },
  { id: "ho-guom", url: "/images/landmarks/ho_hoan_kiem.jpg" },
  { id: "ha-noi", url: "/images/immersive/destinations/ha-noi-hero-desktop.webp" },
  { id: "nha-tho-duc-ba", url: "/images/landmarks/nha_tho_duc_ba.jpg" },
  { id: "dinh-fansipan", url: "/images/journey/04-fansipan-clouds.jpg" },
  { id: "kinh-thanh-hue", url: "/images/immersive/destinations/hue-hero-desktop.webp" },
  { id: "cau-rong-da-nang", url: "/images/landmarks/cau_rong.jpg" },
];

export function parseDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 16) return null;

  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return {
      format: "PNG",
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  }

  // WEBP (RIFF....WEBP)
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    const chunk = buf.toString("ascii", 12, 16);
    if (chunk === "VP8X" && buf.length >= 30) {
      const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      return { format: "WEBP", width, height };
    }
    if (chunk === "VP8 " && buf.length >= 30) {
      const width = buf.readUInt16LE(26) & 0x3fff;
      const height = buf.readUInt16LE(28) & 0x3fff;
      return { format: "WEBP", width, height };
    }
    if (chunk === "VP8L" && buf.length >= 25) {
      const b0 = buf[21];
      const b1 = buf[22];
      const b2 = buf[23];
      const b3 = buf[24];
      const width = 1 + (b0 | ((b1 & 0x3f) << 8));
      const height = 1 + (((b1 & 0xc0) >> 6) | (b2 << 2) | ((b3 & 0x0f) << 10));
      return { format: "WEBP", width, height };
    }
  }

  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset++;
        continue;
      }
      const marker = buf[offset + 1];
      if (marker === 0xd8 || marker === 0xd9) {
        offset += 2;
        continue;
      }
      const len = buf.readUInt16BE(offset + 2);
      if (
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf)
      ) {
        const height = buf.readUInt16BE(offset + 5);
        const width = buf.readUInt16BE(offset + 7);
        return { format: "JPEG", width, height };
      }
      if (len < 2) break;
      offset += 2 + len;
    }
  }

  return null;
}

export async function validateImageRecords(records, { publicDir = PUBLIC_DIR, httpBase = "" } = {}) {
  const broken = [];
  const checked = [];

  for (const row of records) {
    const clean = String(row.url || "").trim();
    if (!clean) {
      broken.push({ ...row, reason: "EMPTY_URL", width: 0, http: "-" });
      continue;
    }
    if (/^https?:\/\//i.test(clean)) {
      broken.push({ ...row, reason: "EXTERNAL_HOTLINK_FORBIDDEN", width: 0, http: "-" });
      continue;
    }
    const diskPath = path.join(publicDir, clean.replace(/^\/+/, ""));
    if (!fs.existsSync(diskPath)) {
      broken.push({ ...row, reason: "FILE_MISSING", width: 0, http: "-" });
      continue;
    }
    const dims = parseDimensions(diskPath);
    if (!dims || dims.width < 640) {
      broken.push({
        ...row,
        reason: dims ? `WIDTH_LT_640 (${dims.width}px)` : "INVALID_IMAGE",
        width: dims?.width || 0,
        http: "-",
      });
      continue;
    }

    const asset = resolveResponsiveAsset(clean, row.id);
    const opt1280Path = path.join(publicDir, asset.src.replace(/^\/+/, ""));
    if (!fs.existsSync(opt1280Path)) {
      broken.push({
        ...row,
        reason: `OPT_WEBP_MISSING (${asset.src})`,
        width: dims.width,
        http: "-",
      });
      continue;
    }

    let httpStatus = httpBase ? "PENDING" : "local-only";
    if (httpBase) {
      try {
        const targetUrl = `${httpBase.replace(/\/$/, "")}${asset.src}`;
        const res = await fetch(targetUrl);
        httpStatus = String(res.status);
        if (res.status !== 200) {
          broken.push({
            ...row,
            reason: `HTTP_${res.status} (${targetUrl})`,
            width: dims.width,
            http: httpStatus,
          });
          continue;
        }
      } catch (err) {
        broken.push({
          ...row,
          reason: `HTTP_ERR: ${err instanceof Error ? err.message : String(err)}`,
          width: dims.width,
          http: "ERR",
        });
        continue;
      }
    }

    checked.push({ ...row, width: dims.width, format: dims.format, http: httpStatus });
  }

  return { checked, broken };
}

export async function collectImageRecords(publicDir = PUBLIC_DIR) {
  const records = [];
  const seen = new Set();

  const pushUnique = (entry) => {
    const key = `${entry.source}:${entry.url}`;
    if (seen.has(key)) return;
    seen.add(key);
    records.push(entry);
  };

  for (const fallback of CURATED_LANDMARK_FALLBACKS) {
    pushUnique({
      source: "landmark-media",
      dest: fallback.id,
      kind: "fallback",
      id: fallback.id,
      url: fallback.url,
    });
  }

  for (const relDir of CURATED_IMAGE_DIRS) {
    const absDir = path.join(publicDir, relDir);
    if (!fs.existsSync(absDir)) continue;
    for (const file of fs.readdirSync(absDir).sort()) {
      if (!/\.(jpg|jpeg|png|webp)$/i.test(file)) continue;
      if (/-depth\.(png|webp)$/i.test(file)) continue;
      if (/-midground\.webp$/i.test(file)) continue;
      const url = `/${relDir}/${file}`;
      const asset = resolveResponsiveAsset(url, file);
      const opt1280Path = path.join(publicDir, asset.src.replace(/^\/+/, ""));
      // Only include images that belong to the responsive opt/ pipeline
      if (!fs.existsSync(opt1280Path)) continue;
      pushUnique({
        source: relDir,
        dest: path.basename(relDir),
        kind: "asset",
        id: path.parse(file).name,
        url,
      });
    }
  }

  // Also check Hero data.js if present on this branch
  const dataJsPath = path.join(MOBILE_ROOT, "src/hero-journey/data.js");
  if (fs.existsSync(dataJsPath)) {
    const { TRIP } = await import(pathToFileURL(dataJsPath).href);
    for (const dest of TRIP.destinations || []) {
      pushUnique({ source: "TRIP(data.js)", dest: dest.slug || dest.key, kind: "hero-bg", id: `${dest.slug}-bg`, url: dest.bg });
      for (const lm of dest.landmarks || []) {
        pushUnique({ source: "TRIP(data.js)", dest: dest.slug || dest.key, kind: "landmark", id: lm.id || lm.name, url: lm.img });
      }
      for (const ds of dest.dishes || []) {
        pushUnique({ source: "TRIP(data.js)", dest: dest.slug || dest.key, kind: "dish", id: ds.id || ds.name, url: ds.img });
      }
    }
  }

  return records;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const httpIdx = process.argv.indexOf("--http");
  const httpBase =
    (httpIdx >= 0 ? process.argv[httpIdx + 1] : "") ||
    process.env.CHECK_IMAGES_BASE_URL ||
    "";

  const records = await collectImageRecords(PUBLIC_DIR);
  const { checked, broken } = await validateImageRecords(records, { publicDir: PUBLIC_DIR, httpBase });

  console.log("=== TravelAI check:images ===");
  console.log(`Checked entries: ${records.length} | Passed: ${checked.length} | Broken/Missing: ${broken.length}`);

  if (broken.length > 0) {
    console.table(
      broken.map((b) => ({
        Source: b.source,
        Dest: b.dest,
        Kind: b.kind,
        Id: b.id,
        URL: b.url,
        Width: b.width,
        HTTP: b.http,
        Reason: b.reason,
      })),
    );
    process.exit(1);
  }
  console.log("All hero & destination image checks passed (0 broken items, all >= 640px, all local WebP).");
}
