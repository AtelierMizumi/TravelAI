#!/usr/bin/env bash
# Static checks for the edge overlay (no containers started).
set -euo pipefail
cd "$(dirname "$0")/.."
fail=0
ok()  { printf 'PASS  %s\n' "$1"; }
bad() { printf 'FAIL  %s\n' "$1"; fail=1; }

export POSTGRES_PASSWORD=x HOST_GCP_KEY=/dev/null HOST_MESSAGE_KEY=/dev/null \
       AI_INTERNAL_TOKEN=synthetic-server-only CLOUDFLARE_TUNNEL_TOKEN=x PUBLIC_ORIGIN=https://travelai.example
rendered=$(docker compose -f docker-compose.yml -f docker-compose.edge.yml config 2>&1) \
  && ok "compose config renders" || { bad "compose config renders"; echo "$rendered" | head -5; }

grep -q 'reverse_proxy backend-v2:8080' deploy/Caddyfile && ok "caddy -> backend-v2:8080" || bad "caddy -> backend-v2:8080"
grep -q 'reverse_proxy ai-v2:8000'      deploy/Caddyfile && ok "caddy -> ai-v2:8000"      || bad "caddy -> ai-v2:8000"
grep -q 'handle @internal' deploy/Caddyfile && ok "actuator/swagger blocked by handle" || bad "actuator/swagger blocked by handle"

for svc in caddy cloudflared postgres-v2 ai-v2 backend-v2; do
  section=$(echo "$rendered" | awk -v s="  $svc:" '$0==s{f=1;next} f&&/^  [a-z]/{f=0} f')
  if echo "$section" | grep -q 'published:'; then bad "$svc publishes a host port"; else ok "$svc publishes no host port"; fi
done
echo "$rendered" | grep -q 'CORS_ALLOWED_ORIGINS: https://travelai.example' && ok "backend CORS = PUBLIC_ORIGIN" || bad "backend CORS = PUBLIC_ORIGIN"
echo "$rendered" | grep -q 'TRAVELAI_MESSAGE_KEY_REQUIRED: "true"' && ok "message key required in prod" || bad "message key required in prod"
release=$(TRAVELAI_TAG=sha-test docker compose -f docker-compose.yml -f docker-compose.edge.yml -f docker-compose.release.yml config --format json 2>&1) \
  && ok "release overlay renders" || { bad "release overlay renders"; echo "$release" | head -3; }
echo "$release" | python3 -c 'import sys,json; d=json.load(sys.stdin)["services"]; assert d["caddy"].get("volumes") in (None, []) and all(d[s]["image"].endswith(":sha-test") for s in ("backend-v2","ai-v2","caddy"))' 2>/dev/null \
  && ok "release images pinned to TRAVELAI_TAG, caddy has no bind mounts" || bad "release images pinned to TRAVELAI_TAG, caddy has no bind mounts"

grep -q 'X-Frame-Options SAMEORIGIN' deploy/Caddyfile && ok "caddy sets X-Frame-Options" || bad "caddy sets X-Frame-Options"
grep -q 'handle /_expo/static/\*' deploy/Caddyfile && grep -q 'immutable' deploy/Caddyfile && ok "caddy caches /_expo/static/* immutably" || bad "caddy caches /_expo/static/* immutably"
grep -q 'no-cache, must-revalidate' deploy/Caddyfile && ok "caddy prevents stale SPA index.html cache" || bad "caddy prevents stale SPA index.html cache"
grep -q 'MaxRAMPercentage=75.0' backend/Dockerfile && grep -q 'ExitOnOutOfMemoryError' backend/Dockerfile && ok "backend JVM honors container RAM limits" || bad "backend JVM honors container RAM limits"
echo "$rendered" | python3 -c '
import sys, json
raw = __import__("subprocess").check_output(["docker","compose","-f","docker-compose.yml","-f","docker-compose.edge.yml","config","--format","json"], text=True)
svcs = json.loads(raw)["services"]
for s in ("postgres-v2","backend-v2","ai-v2","caddy","cloudflared"):
    assert svcs[s].get("mem_limit"), f"{s} missing mem_limit"
    assert svcs[s].get("logging",{}).get("driver") == "json-file", f"{s} missing json-file logging"
' 2>/dev/null && ok "all prod services enforce mem_limit and json-file log rotation" || bad "all prod services enforce mem_limit and json-file log rotation"
exit $fail
