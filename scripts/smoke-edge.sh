#!/usr/bin/env bash
# Smoke test for the production edge. Usage: [SEEDED=0] scripts/smoke-edge.sh <base-url>
# SEEDED=0 skips the demo-data checks (empty database, e.g. in CI).
# Exits non-zero if any check fails.
set -u
BASE="${1:?usage: smoke-edge.sh <base-url>}"; BASE="${BASE%/}"
EVIL="https://evil.example"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
fail=0
code() { curl -sS -m 25 -o /dev/null -w '%{http_code}' "$@" 2>/dev/null || echo 000; }
check() { # description expected actual
  if [ "$2" = "$3" ]; then printf 'PASS  %s\n' "$1"; else printf 'FAIL  %s (expected %s, got %s)\n' "$1" "$2" "$3"; fail=1; fi
}

check "GET / (web)"                         200 "$(code "$BASE/")"
check "GET /api/places"                     200 "$(code "$BASE/api/places")"
check "GET /ai/ is private"                404 "$(code "$BASE/ai/")"
check "GET /actuator/health hidden"         404 "$(code "$BASE/actuator/health")"
check "GET /swagger-ui/index.html hidden"   404 "$(code "$BASE/swagger-ui/index.html")"
check "GET /v3/api-docs hidden"             404 "$(code "$BASE/v3/api-docs")"

# The landmark catalog must be inside both images: resolve a landmark and read its same-province services.
resolved=$(curl -sS -m 25 "$BASE/api/places/resolve?landmarkCode=chua_cau_hoi_an" 2>/dev/null)
place_id=$(printf '%s' "$resolved" | python3 -c 'import sys,json; print(json.load(sys.stdin)["id"])' 2>/dev/null || echo 0)
match=$(curl -sS -m 25 "$BASE/api/places/$place_id/services" 2>/dev/null \
  | python3 -c 'import sys,json; d=json.load(sys.stdin); print(d["province"]+"/"+d["matchType"])' 2>/dev/null || echo none)
check "catalog resolves Chùa Cầu to its province" "Đà Nẵng/SAME_PROVINCE" "$match"

if [ "${SEEDED:-1}" = 1 ]; then
  count() { curl -sS -m 25 "$BASE/api/$1" 2>/dev/null | python3 -c 'import sys,json; print(len(json.load(sys.stdin)))' 2>/dev/null || echo 0; }
  [ "$(count places)" -ge 12 ] && check "demo places >= 12" ok ok || check "demo places >= 12" ">=12" "$(count places)"
  [ "$(count tours)" -ge 8 ] && check "demo tours >= 8" ok ok || check "demo tours >= 8" ">=8" "$(count tours)"
  [ "$(count hotels)" -ge 8 ] && check "demo hotels >= 8" ok ok || check "demo hotels >= 8" ">=8" "$(count hotels)"
  ctype=$(curl -sSI -m 25 "$BASE/media/ho-hoan-kiem.jpg" 2>/dev/null | tr -d '\r' | awk -F': ' 'tolower($1)=="content-type"{print $2}')
  check "GET /media/ho-hoan-kiem.jpg is image/jpeg" "image/jpeg" "$ctype"
  acao=$(curl -sSI -m 25 -H "Origin: app://travelai" "$BASE/media/ho-hoan-kiem.jpg" 2>/dev/null | tr -d '\r' | awk -F': ' 'tolower($1)=="access-control-allow-origin"{print $2}')
  check "photos may be drawn by the desktop app" "*" "$acao"
fi

hdr=$(curl -sSI -m 25 "$BASE/" 2>/dev/null)
echo "$hdr" | grep -qi '^x-content-type-options: nosniff' && check "nosniff header" ok ok || check "nosniff header" ok missing

acao=$(curl -sSI -m 25 -X OPTIONS "$BASE/api/places" -H "Origin: $EVIL" -H 'Access-Control-Request-Method: GET' 2>/dev/null \
  | grep -i '^access-control-allow-origin' || true)
[ -z "$acao" ] && check "CORS rejects $EVIL" ok ok || check "CORS rejects $EVIL" "no ACAO" "$acao"

head -c $((11*1024*1024)) /dev/zero > "$tmp/big.jpg"
check "public /ai/detect is closed" 404 "$(code -X POST "$BASE/ai/detect" -F "file=@$tmp/big.jpg;type=image/jpeg" -F consent=true)"

head -c 3 "$tmp/big.jpg" > "$tmp/small.jpg"
check "anonymous backend recognition is blocked" 401 "$(code -X POST "$BASE/api/vision/recognize" -F "file=@$tmp/small.jpg;type=image/jpeg" -F consent=true -H "Idempotency-Key: smoke")"

exit $fail
