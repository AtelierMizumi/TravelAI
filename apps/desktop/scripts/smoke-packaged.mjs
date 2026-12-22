#!/usr/bin/env node
// Launch a packaged build and check that it renders and reaches an API:
//   node scripts/smoke-packaged.mjs <executable> [arguments...]
// The API is a stub on this machine, so the check never depends on the live site.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";

const [exe, ...args] = process.argv.slice(2);
if (!exe) { console.error("usage: smoke-packaged.mjs <executable> [arguments...]"); process.exit(2); }

const origin = "http://127.0.0.1:18999";
const api = http.createServer((req, res) => {
  // The shell replaces this header with its own origin, but only when the server sends one.
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Headers", "Authorization,Content-Type");
  if (req.method === "OPTIONS") { res.writeHead(204).end(); return; }
  res.setHeader("Content-Type", "application/json");
  res.end(req.url === "/api/places" ? JSON.stringify([{ id: 1, name: "Hội An", province: "Đà Nẵng" }]) : "[]");
});
await new Promise((resolve, reject) => api.once("error", reject).listen(18999, "127.0.0.1", resolve));

// A fresh profile: with a second instance running, the app would quit with code 0 and check nothing.
const profile = mkdtempSync(path.join(tmpdir(), "travelai-smoke-"));
const child = spawn(exe, [...args, `--user-data-dir=${profile}`], {
  env: { ...process.env, TRAVELAI_SMOKE: "1", TRAVELAI_API_ORIGIN: origin },
  stdio: ["ignore", "pipe", "pipe"],
});
let output = "";
for (const stream of [child.stdout, child.stderr]) stream.on("data", (d) => { output += d; process.stdout.write(d); });
const timer = setTimeout(() => child.kill("SIGKILL"), 90_000);
const code = await new Promise((resolve) => {
  child.on("error", (e) => { console.error(e.message); resolve(-1); });
  child.on("close", resolve);
});
clearTimeout(timer);
api.close();
rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });

const ok = code === 0 && /SMOKE \{"ok":true/.test(output);
console.log(ok ? `PASS ${exe}` : `FAIL ${exe} (exit code ${code})`);
process.exit(ok ? 0 : 1);
