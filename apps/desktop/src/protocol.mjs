import path from "node:path";

/**
 * Map an app:// request to a file under the exported web root.
 * Returns null when the URL is malformed or resolves outside `root`; routes without a file extension
 * fall back to index.html so the Expo router can handle them on the client.
 */
export function resolveAppPath(root, requestUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(requestUrl).pathname);
  } catch {
    return null;
  }
  if (pathname.includes("\0")) return null;
  const base = path.resolve(root);
  const full = path.resolve(base, "." + pathname);
  if (full !== base && !full.startsWith(base + path.sep)) return null;
  return path.extname(pathname) ? full : path.join(base, "index.html");
}
