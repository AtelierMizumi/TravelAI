#!/usr/bin/env bash
# Stops only the local e2e project (default travelai-e2e) and removes its volumes.
set -euo pipefail
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$root"
export COMPOSE_PROJECT_NAME=${E2E_PROJECT:-travelai-e2e}
set -a; [ -f .env ] && . ./.env; set +a
docker compose -f docker-compose.yml -f docker-compose.edge.yml -f docker-compose.ci.yml down -v --remove-orphans
