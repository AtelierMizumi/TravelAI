#!/usr/bin/env bash
# Behaviour tests for scripts/merge-checksums.sh.
set -uo pipefail
merge="$(cd "$(dirname "$0")" && pwd)/merge-checksums.sh"
[ -f "$merge" ] || { echo "FAIL  scripts/merge-checksums.sh is missing"; exit 1; }
fail=0
ok()  { printf 'PASS  %s\n' "$1"; }
bad() { printf 'FAIL  %s\n' "$1"; fail=1; }

d=$(mktemp -d)
printf 'a' > "$d/TravelAI-1.0.0-linux-x86_64.AppImage"; printf 'b' > "$d/TravelAI-1.0.0-win-x64.exe"
printf 'c' > "$d/TravelAI-1.0.0-linux-amd64.deb";       printf 'd' > "$d/TravelAI-v1.0.0-android.apk"
printf 'e' > "$d/notes.txt"
bash "$merge" "$d" >/dev/null 2>&1 && ok "exits 0 when artifacts exist" || bad "exits 0 when artifacts exist"
want=$(cd "$d" && sha256sum TravelAI-1.0.0-linux-amd64.deb TravelAI-1.0.0-linux-x86_64.AppImage TravelAI-1.0.0-win-x64.exe TravelAI-v1.0.0-android.apk)
[ "$(cat "$d/SHA256SUMS.txt")" = "$want" ] && ok "lists exactly the release artifacts, sorted by name" || bad "content: $(cat "$d/SHA256SUMS.txt")"
grep -q notes.txt "$d/SHA256SUMS.txt" && bad "ignores unrelated files" || ok "ignores unrelated files"
first=$(cat "$d/SHA256SUMS.txt"); bash "$merge" "$d" >/dev/null 2>&1
[ "$(cat "$d/SHA256SUMS.txt")" = "$first" ] && ok "idempotent: a second run does not checksum SHA256SUMS.txt itself" || bad "idempotent"
(cd "$d" && sha256sum -c SHA256SUMS.txt >/dev/null 2>&1) && ok "sha256sum -c verifies the file" || bad "sha256sum -c"
e=$(mktemp -d); bash "$merge" "$e" >/dev/null 2>&1 && bad "empty directory must fail" || ok "fails loudly when there is nothing to checksum"
bash "$merge" "$d" SHA256SUMS-desktop.txt >/dev/null 2>&1 && [ -f "$d/SHA256SUMS-desktop.txt" ] && ! grep -q SHA256SUMS "$d/SHA256SUMS-desktop.txt" \
  && ok "an alternative output name is honoured" || bad "alternative output name"
exit $fail
