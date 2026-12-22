import { nativeImageHeaders, toNativeImageUri } from "@/hero-journey/native-image-uri";
import { apiBaseUrl } from "@/services/api";

// Single gate for images rendered by expo-image on native. Site-relative paths
// are resolved against the web origin; unresolvable values yield null.
export function nativeImageSource(raw: string | null | undefined): { uri: string; headers?: Record<string, string> } | null {
  let origin = "";
  try {
    origin = apiBaseUrl().replace(/\/api\/?$/, "");
  } catch {
    origin = "";
  }
  const uri = toNativeImageUri(raw, origin);
  if (!uri) return null;
  const headers = nativeImageHeaders(uri, origin);
  return headers ? { uri, headers } : { uri };
}
