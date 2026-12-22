/** Catalogue attributions are stored as "source link | license | author"; anything else is shown unchanged. */
export function parseImageAttribution(raw: string): { text: string; url: string | null } {
  const [url, license, ...rest] = raw.split(" | ").map((part) => part.trim());
  const author = rest.join(" | ").replace(/^This photo was taken by /i, "").replace(/(\S{2})\. [A-Z][^]*$/, "$1");
  if (!/^https:\/\/\S+$/.test(url) || !license || !author) return { text: raw, url: null };
  const source = /^https:\/\/commons\.wikimedia\.org\//.test(url) ? ["Wikimedia"] : [];
  return { text: [author, license, ...source].join(" · "), url };
}
