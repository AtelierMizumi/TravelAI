#!/usr/bin/env bash
# Write <dir>/<name> (default SHA256SUMS.txt) covering every release artifact in <dir> (AppImage, deb, exe, zip, apk, aab, tar.gz), sorted by name.
# Exits 1 when the directory holds no artifacts, so an empty release can never look verified.
set -euo pipefail
dir="${1:?usage: merge-checksums.sh <dir> [output name]}"; out="${2:-SHA256SUMS.txt}"
cd "$dir"
mapfile -t files < <(find . -maxdepth 1 -type f \( -name '*.AppImage' -o -name '*.deb' -o -name '*.exe' -o -name '*.zip' -o -name '*.apk' -o -name '*.aab' -o -name '*.tar.gz' \) -printf '%f\n' | LC_ALL=C sort)
[ "${#files[@]}" -gt 0 ] || { echo "no release artifacts in $dir" >&2; exit 1; }
sha256sum -- "${files[@]}" > "$out"
echo "$out: ${#files[@]} artifacts"
