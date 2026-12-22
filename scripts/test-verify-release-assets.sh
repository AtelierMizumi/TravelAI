#!/usr/bin/env bash
# Tests for scripts/verify-release-assets.sh: a release with a missing file must not be published.
set -uo pipefail
verify="$(cd "$(dirname "$0")" && pwd)/verify-release-assets.sh"
[ -f "$verify" ] || { echo "FAIL  scripts/verify-release-assets.sh is missing"; exit 1; }
fail=0
ok()  { printf 'PASS  %s\n' "$1"; }
bad() { printf 'FAIL  %s\n' "$1"; fail=1; }
d=$(mktemp -d); trap 'rm -rf "$d"' EXIT
names() { # $1 = version
  printf '%s\n' "TravelAI-v$1-android.apk" "TravelAI-v$1-android.aab" SHA256SUMS.txt \
    "TravelAI-$1-linux-x86_64.AppImage" "TravelAI-$1-linux-amd64.deb" "TravelAI-$1-win-x64.exe" "TravelAI-$1-win-x64.zip" \
    SHA256SUMS-desktop.txt "TravelAI-v$1-web.tar.gz" SHA256SUMS-web.txt
}
names 2.3.0 > "$d/all"
bash "$verify" v2.3.0 "$d/all" >/dev/null 2>&1 && ok "a complete release passes" || bad "a complete release passes"
names 2.3.0-rc.1 > "$d/rc"
bash "$verify" v2.3.0-rc.1 "$d/rc" >/dev/null 2>&1 && ok "a complete release candidate passes" || bad "a complete release candidate passes"
while read -r gone; do
  grep -vxF "$gone" "$d/all" > "$d/some"
  if out=$(bash "$verify" v2.3.0 "$d/some" 2>&1); then bad "missing $gone must fail"
  elif grep -qF "$gone" <<<"$out"; then ok "names missing $gone"
  else bad "does not name $gone: $out"; fi
done < "$d/all"
bash "$verify" v2.4.0 "$d/all" >/dev/null 2>&1 && bad "files of another version must fail" || ok "files of another version fail"
: > "$d/none"
bash "$verify" v2.3.0 "$d/none" >/dev/null 2>&1 && bad "an empty release must fail" || ok "an empty release fails"
exit $fail
