#!/usr/bin/env bash
# Behaviour tests for scripts/check-uptime.sh against a throwaway local server.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; check="$here/check-uptime.sh"
[ -f "$check" ] || { echo "FAIL  scripts/check-uptime.sh is missing"; exit 1; }
fail=0
ok()  { printf 'PASS  %s\n' "$1"; }
bad() { printf 'FAIL  %s\n' "$1"; fail=1; }

d=$(mktemp -d); mkdir -p "$d/api"
echo '<html>ok</html>' > "$d/index.html"
echo '[{"id":1}]' > "$d/api/places"
port=$((20000 + RANDOM % 20000))
(cd "$d" && exec python3 -m http.server "$port" --bind 127.0.0.1 >/dev/null 2>&1) & srv=$!
trap 'kill $srv 2>/dev/null' EXIT
for _ in $(seq 1 30); do curl -s -o /dev/null "http://127.0.0.1:$port/" && break; sleep 0.2; done

bash "$check" "http://127.0.0.1:$port" >/dev/null 2>&1 && ok "healthy site passes" || bad "healthy site passes"

echo '[]' > "$d/api/places"
bash "$check" "http://127.0.0.1:$port" >/dev/null 2>&1 && bad "empty places list must fail" || ok "empty places list fails"

rm "$d/api/places"   # python's server lists the directory for a missing index, so the 404 case is the API
bash "$check" "http://127.0.0.1:$port" >/dev/null 2>&1 && bad "missing places endpoint must fail" || ok "missing places endpoint fails"

bash "$check" "http://127.0.0.1:1" >/dev/null 2>&1 && bad "closed port must fail" || ok "closed port fails"
exit $fail
