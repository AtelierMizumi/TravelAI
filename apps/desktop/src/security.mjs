const hasKey = (obj, lower) => Object.keys(obj).filter((k) => k.toLowerCase() === lower);

/** Content-Security-Policy for the app window: self plus the API origin over https and its websocket twin. */
export function buildCsp(apiOrigin) {
  const ws = apiOrigin.replace(/^https:/, "wss:").replace(/^http:/, "ws:");
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' ${apiOrigin} ${ws}`,
    "media-src 'self' blob: https:",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

/** The server only accepts its own browser origin, so requests to the API host present that origin. */
export function rewriteRequestHeaders(headers, apiOrigin) {
  const out = { ...headers };
  for (const key of hasKey(out, "origin")) out[key] = apiOrigin;
  return out;
}

/** Let Chromium accept the answer for the app:// page: one Access-Control-Allow-Origin, equal to the page origin. */
export function rewriteResponseHeaders(headers, appOrigin) {
  const keys = hasKey(headers, "access-control-allow-origin");
  if (keys.length === 0) return { ...headers };
  const out = { ...headers };
  for (const key of keys) delete out[key];
  out["Access-Control-Allow-Origin"] = [appOrigin];
  return out;
}

export function isAllowedNavigation(url, appOrigin) {
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.host}` === appOrigin;
  } catch {
    return false;
  }
}
