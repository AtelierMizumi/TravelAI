#!/usr/bin/env bash
# Check that a release holds every file users are told to expect, before it is published.
# Usage: verify-release-assets.sh <tag> <file with one asset name per line>      Exit 1 lists what is missing.
set -euo pipefail
tag="${1:?usage: verify-release-assets.sh <tag> <asset list>}"; list="${2:?usage: verify-release-assets.sh <tag> <asset list>}"
version="${tag#v}"
expected=(
  "TravelAI-$tag-android.apk"
  "TravelAI-$tag-android.aab"
  "SHA256SUMS.txt"
  "TravelAI-$version-linux-x86_64.AppImage"
  "TravelAI-$version-linux-amd64.deb"
  "TravelAI-$version-win-x64.exe"
  "TravelAI-$version-win-x64.zip"
  "SHA256SUMS-desktop.txt"
  "TravelAI-$tag-web.tar.gz"
  "SHA256SUMS-web.txt"
)
missing=0
for name in "${expected[@]}"; do
  grep -qxF -- "$name" "$list" || { echo "missing from $tag: $name" >&2; missing=1; }
done
[ "$missing" -eq 0 ] || exit 1
echo "$tag: all ${#expected[@]} files present"
