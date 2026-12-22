/** Self-check of a packaged build, started with TRAVELAI_SMOKE=1 (see scripts/smoke-packaged.mjs). */

/** Decide from what the window shows whether this build is fit to publish. */
export function smokeVerdict({ title, url = "app://travelai/", text, api, errorPage = false }) {
  if (!url.startsWith("app://travelai/")) return { ok: false, reason: `the web bundle did not load (${url})` };
  if (!title) return { ok: false, reason: "the page has no title" };
  if (errorPage) return { ok: false, reason: "the app shows its error page" };
  if (!(text > 0)) return { ok: false, reason: "the page is blank" };
  if (!/^200 [1-9]/.test(api)) return { ok: false, reason: `the API call failed (${api})` };
  return { ok: true, reason: "" };
}

/** Runs in the page. "Trang này gặp sự cố" is the heading of the app's error page (apps/mobile route-error). */
export function smokeScript(apiOrigin) {
  return `(async () => {
    let api = "error";
    try { const r = await fetch(${JSON.stringify(`${apiOrigin}/api/places`)}); api = r.status + " " + (await r.json()).length; }
    catch (e) { api = "blocked: " + e.message; }
    const text = document.body.innerText;
    return { title: document.title, url: location.href, text: text.trim().length, api, errorPage: text.includes("Trang này gặp sự cố") };
  })()`;
}
