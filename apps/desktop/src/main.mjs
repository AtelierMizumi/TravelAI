import { app, BrowserWindow, Menu, net, protocol, session, shell } from "electron";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolveAppPath } from "./protocol.mjs";
import { buildCsp, isAllowedNavigation, rewriteRequestHeaders, rewriteResponseHeaders } from "./security.mjs";
import { smokeScript, smokeVerdict } from "./smoke.mjs";

const APP_ORIGIN = "app://travelai";
const API_ORIGIN = process.env.TRAVELAI_API_ORIGIN ?? "https://travelai.minhthuan.dev";
const here = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = process.env.TRAVELAI_WEB_ROOT
  ?? (app.isPackaged ? path.join(process.resourcesPath, "web") : path.join(here, "../../mobile/dist"));
const SMOKE = process.env.TRAVELAI_SMOKE === "1";

const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".ttf": "font/ttf",
  ".otf": "font/otf", ".woff": "font/woff", ".woff2": "font/woff2", ".mp4": "video/mp4", ".webm": "video/webm",
};

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

function openExternal(url) {
  if (/^https?:\/\//i.test(url)) shell.openExternal(url);
}

function installApiHeaderRewrite() {
  const wsOrigin = API_ORIGIN.replace(/^http/, "ws");
  const filter = { urls: [`${API_ORIGIN}/*`, `${wsOrigin}/*`] };
  const web = session.defaultSession.webRequest;
  web.onBeforeSendHeaders(filter, (details, callback) =>
    callback({ requestHeaders: rewriteRequestHeaders(details.requestHeaders, API_ORIGIN) }));
  web.onHeadersReceived(filter, (details, callback) =>
    callback({ responseHeaders: rewriteResponseHeaders(details.responseHeaders ?? {}, APP_ORIGIN) }));
}

function installAppProtocol() {
  protocol.handle("app", async (request) => {
    const file = resolveAppPath(WEB_ROOT, request.url);
    if (!file) return new Response("Not found", { status: 404 });
    let upstream;
    try {
      upstream = await net.fetch(pathToFileURL(file).toString(), { bypassCustomProtocolHandlers: true });
    } catch {
      return new Response("Not found", { status: 404 });
    }
    if (!upstream.ok) return new Response("Not found", { status: 404 });
    const headers = new Headers();
    headers.set("Content-Type", MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream");
    headers.set("Content-Security-Policy", buildCsp(API_ORIGIN));
    return new Response(upstream.body, { status: 200, headers });
  });
}

function runSmoke(win) {
  const finish = (info, { ok, reason }) => {
    process.stdout.write(`SMOKE ${JSON.stringify({ ok, reason, ...info })}\n`, () => app.exit(ok ? 0 : 1));
  };
  setTimeout(() => finish({}, { ok: false, reason: "no page finished loading in 45 s" }), 45_000);
  win.webContents.on("render-process-gone", (_e, details) => finish({}, { ok: false, reason: `the page crashed (${details.reason})` }));
  win.webContents.on("did-finish-load", async () => {
    await new Promise((r) => setTimeout(r, 4000));
    const info = await win.webContents.executeJavaScript(smokeScript(API_ORIGIN));
    finish(info, smokeVerdict(info));
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 840, minWidth: 420, minHeight: 600, title: "TravelAI", backgroundColor: "#F4F9FD",
    show: !SMOKE,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (!isAllowedNavigation(url, APP_ORIGIN)) { event.preventDefault(); openExternal(url); }
  });
  win.webContents.setWindowOpenHandler(({ url }) => { openExternal(url); return { action: "deny" }; });
  // The bundle is local, so only a missing or broken bundle lands here (a lost network does not blank the window).
  win.webContents.on("did-fail-load", (_e, code, _desc, _url, isMainFrame) => {
    if (isMainFrame && code !== -3) win.loadFile(path.join(here, "offline.html"));
  });
  if (SMOKE) runSmoke(win);
  win.loadURL(`${APP_ORIGIN}/`);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    installApiHeaderRewrite();
    installAppProtocol();
    createWindow();
    app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on("window-all-closed", () => app.quit());
}
