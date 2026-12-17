#!/usr/bin/env bash
# Local end-to-end stack, isolated from any prod or stage project: same services as the
# CI compose-smoke job, under its own compose project name, on 127.0.0.1:8088.
# Usage: scripts/e2e-up.sh   then   scripts/e2e-down.sh
set -euo pipefail
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$root"
export COMPOSE_PROJECT_NAME=${E2E_PROJECT:-travelai-e2e}

(cd apps/mobile && EXPO_PUBLIC_API_URL=http://127.0.0.1:8088/api EXPO_PUBLIC_AI_API_URL=http://127.0.0.1:8088/ai npx expo export -p web --output-dir dist)

bash scripts/gen-secrets.sh >/dev/null
if ! grep -q '^PUBLIC_ORIGIN=' .env; then
  gcp_file=$(mktemp "${TMPDIR:-/tmp}/travelai-e2e-gcp-XXXX.json")
  echo '{}' > "$gcp_file"
  {
    echo "PUBLIC_ORIGIN=http://127.0.0.1:8088"
    echo "HOST_GCP_KEY=$gcp_file"
    echo "CLOUDFLARE_TUNNEL_TOKEN=local-not-used"
    echo "HOST_UID=$(id -u)"
    echo "HOST_GID=$(id -g)"
  } >> .env
fi
set -a; . ./.env; set +a
docker compose -f docker-compose.yml -f docker-compose.edge.yml -f docker-compose.ci.yml \
  up -d --build --wait postgres-v2 ai-v2 backend-v2 caddy
bash scripts/seed.sh
echo "E2E stack up: http://127.0.0.1:8088 (project $COMPOSE_PROJECT_NAME)"
