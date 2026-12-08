#!/usr/bin/env bash
# Behaviour tests for scripts/deploy-agent.sh with stubbed docker/curl/git/smoke (no containers started).
set -uo pipefail
agent="$(cd "$(dirname "$0")" && pwd)/deploy-agent.sh"
[ -f "$agent" ] || { echo "FAIL  scripts/deploy-agent.sh is missing"; exit 1; }
fail=0
ok()  { printf 'PASS  %s\n' "$1"; }
bad() { printf 'FAIL  %s\n' "$1"; fail=1; }

new_env() {  # creates an isolated deploy dir with stubs; echoes its path
  local d; d=$(mktemp -d)
  mkdir -p "$d/bin" "$d/travelai"
  printf 'PUBLIC_ORIGIN=https://demo.example\n' > "$d/travelai/.env"
  cat > "$d/bin/curl" <<'STUB'
#!/usr/bin/env bash
case "$*" in *hooks.example*) echo "WEBHOOK $*" >> "$DEPLOY_DIR/webhook.log"; [ -e "$DEPLOY_DIR/fake.webhookfail" ] && exit 22; exit 0 ;; esac
printf '{"workflow_runs":[{"head_sha":"%s"}]}' "$(cat "$DEPLOY_DIR/fake.latest")"
STUB
  cat > "$d/bin/git" <<'STUB'
#!/usr/bin/env bash
echo "git $*" >> "$DEPLOY_DIR/calls.log"
STUB
  cat > "$d/bin/docker" <<'STUB'
#!/usr/bin/env bash
case "$*" in
  *" pull"*)        echo "PULL tag=$TRAVELAI_TAG" >> "$DEPLOY_DIR/calls.log"; [ -e "$DEPLOY_DIR/fake.pullfail" ] && exit 1; exit 0 ;;
  *" ps -q"*)       echo fakecontainer ;;
  *"config --images"*) printf 'ghcr.io/ateliermizumi/travelai-backend:x\nghcr.io/ateliermizumi/travelai-ai:x\nghcr.io/ateliermizumi/travelai-web:x\npostgres:16-alpine\n' ;;
  "images "*)         cat "$DEPLOY_DIR/fake.images" 2>/dev/null || true ;;
  "rmi "*)            echo "RMI $*" >> "$DEPLOY_DIR/calls.log" ;;
  inspect*)         cat "$DEPLOY_DIR/fake.revision" 2>/dev/null || cat "$DEPLOY_DIR/fake.latest" ;;
  exec*)            echo "-- dump" ;;
  *" up "*)         echo "UP tag=$TRAVELAI_TAG" >> "$DEPLOY_DIR/calls.log"; echo "$TRAVELAI_TAG" > "$DEPLOY_DIR/running.tag" ;;
esac
STUB
  cat > "$d/bin/smoke" <<'STUB'
#!/usr/bin/env bash
echo "SMOKE running=$(cat "$DEPLOY_DIR/running.tag")" >> "$DEPLOY_DIR/calls.log"
grep -qxF "$(cat "$DEPLOY_DIR/running.tag")" "$DEPLOY_DIR/fake.badtags" 2>/dev/null && exit 1
exit 0
STUB
  chmod +x "$d"/bin/*
  : > "$d/fake.badtags"
  echo "$d"
}
run_agent() {  # $1=dir
  DEPLOY_DIR="$1" APP_DIR="$1/travelai" CURL="$1/bin/curl" GIT="$1/bin/git" DOCKER="$1/bin/docker" \
  SMOKE="$1/bin/smoke" NOTIFY=true SMOKE_RETRIES=2 SMOKE_WAIT=0 bash "$agent" >/dev/null 2>&1
}
SHA_A=aaaaaaaaaaaa1111111111111111111111111111; SHA_B=bbbbbbbbbbbb2222222222222222222222222222

# 1. nothing new -> no-op
d=$(new_env); echo "$SHA_A" > "$d/fake.latest"; mkdir -p "$d/state"; echo "$SHA_A" > "$d/state/current.sha"
run_agent "$d"
[ ! -s "$d/calls.log" ] && ok "same commit as deployed does nothing" || bad "same commit as deployed does nothing"

# 2. new commit, smoke passes -> deployed and recorded
d=$(new_env); echo "$SHA_B" > "$d/fake.latest"
run_agent "$d"
grep -q "UP tag=sha-bbbbbbbbbbbb" "$d/calls.log" && [ "$(cat "$d/state/current.sha")" = "$SHA_B" ] \
  && ok "healthy new commit is deployed and recorded" || bad "healthy new commit is deployed and recorded"
ls "$d"/backups/*.sql >/dev/null 2>&1 && ok "database backup taken before deploy" || bad "database backup taken before deploy"

# 3. new commit fails smoke -> rollback to previous tag, bad sha remembered, not retried
d=$(new_env); echo "$SHA_A" > "$d/state-seed" ; mkdir -p "$d/state"; echo "$SHA_A" > "$d/state/current.sha"; echo "sha-aaaaaaaaaaaa" > "$d/state/current.tag"
echo "$SHA_B" > "$d/fake.latest"; echo "sha-bbbbbbbbbbbb" > "$d/fake.badtags"
run_agent "$d"
ups=$(grep -c '^UP ' "$d/calls.log")
[ "$ups" = 2 ] && tail -n 3 "$d/calls.log" | grep -q "UP tag=sha-aaaaaaaaaaaa" && ok "failed smoke rolls back to the previous tag" || bad "failed smoke rolls back to the previous tag"
[ "$(cat "$d/state/current.sha")" = "$SHA_A" ] && [ "$(cat "$d/state/bad.sha")" = "$SHA_B" ] && ok "rollback keeps current and remembers the bad commit" || bad "rollback keeps current and remembers the bad commit"
: > "$d/calls.log"; run_agent "$d"
[ ! -s "$d/calls.log" ] && ok "a known-bad commit is not retried" || bad "a known-bad commit is not retried"

# 4. images not ready -> nothing changes, retried later
d=$(new_env); echo "$SHA_B" > "$d/fake.latest"; touch "$d/fake.pullfail"
run_agent "$d"
! grep -q '^UP ' "$d/calls.log" && [ ! -e "$d/state/current.sha" ] && [ ! -e "$d/state/bad.sha" ] && ok "missing images change nothing and are retried" || bad "missing images change nothing and are retried"

# 5. first deploy ever fails -> no rollback target, still marked bad
d=$(new_env); echo "$SHA_B" > "$d/fake.latest"; echo "sha-bbbbbbbbbbbb" > "$d/fake.badtags"
run_agent "$d"
[ "$(grep -c '^UP ' "$d/calls.log")" = 1 ] && [ "$(cat "$d/state/bad.sha")" = "$SHA_B" ] && ok "first deploy failure has no rollback and is marked bad" || bad "first deploy failure has no rollback and is marked bad"

# 7. image revision label does not match the commit -> never started, marked bad
d=$(new_env); echo "$SHA_B" > "$d/fake.latest"; echo "$SHA_A" > "$d/fake.revision"
run_agent "$d"
! grep -q '^UP ' "$d/calls.log" && [ "$(cat "$d/state/bad.sha")" = "$SHA_B" ] && [ ! -e "$d/state/current.sha" ] \
  && ok "image built from another commit is refused" || bad "image built from another commit is refused"

# 8. backups are private
d=$(new_env); echo "$SHA_B" > "$d/fake.latest"
run_agent "$d"
[ "$(stat -c %a "$d/backups")" = 700 ] && [ "$(stat -c %a "$d"/backups/before-*.sql)" = 600 ] && ok "backup directory 700 and dump 600" || bad "backup directory 700 and dump 600"

# 6. history log records outcomes
d=$(new_env); echo "$SHA_B" > "$d/fake.latest"; echo "sha-bbbbbbbbbbbb" > "$d/fake.badtags"
run_agent "$d"
grep -q "FAILED" "$d/history.log" && ok "history log records the failure" || bad "history log records the failure"
# 9. failed deploy is pushed to the webhook when one is configured
d=$(new_env); echo "$SHA_B" > "$d/fake.latest"; echo "sha-bbbbbbbbbbbb" > "$d/fake.badtags"
DEPLOY_WEBHOOK_URL=https://hooks.example/x run_agent "$d"
grep -q "failed" "$d/webhook.log" 2>/dev/null && ok "failed deploy is posted to the webhook" || bad "failed deploy is posted to the webhook"

# 10. an unreachable webhook is logged, never swallowed, and never blocks the rollback
d=$(new_env); mkdir -p "$d/state"; echo "$SHA_A" > "$d/state/current.sha"; echo "sha-aaaaaaaaaaaa" > "$d/state/current.tag"
echo "$SHA_B" > "$d/fake.latest"; echo "sha-bbbbbbbbbbbb" > "$d/fake.badtags"; touch "$d/fake.webhookfail"
DEPLOY_WEBHOOK_URL=https://hooks.example/x run_agent "$d"
grep -q "webhook failed" "$d/history.log" && [ "$(grep -c '^UP ' "$d/calls.log")" = 2 ] \
  && ok "webhook failure is logged and the rollback still happens" || bad "webhook failure is logged and the rollback still happens"

# 11. no webhook configured -> nothing is posted
d=$(new_env); echo "$SHA_B" > "$d/fake.latest"; echo "sha-bbbbbbbbbbbb" > "$d/fake.badtags"
run_agent "$d"
[ ! -e "$d/webhook.log" ] && ok "no webhook call without DEPLOY_WEBHOOK_URL" || bad "no webhook call without DEPLOY_WEBHOOK_URL"
# --- scripts/prod-apply.sh: recreate services after a .env change, with the agent's compose files and tag ---
apply="$(cd "$(dirname "$0")" && pwd)/prod-apply.sh"
run_apply() {  # $1=dir, rest=services
  local d=$1; shift
  DEPLOY_DIR="$d" APP_DIR="$d/travelai" DOCKER="$d/bin/docker" SMOKE="$d/bin/smoke" SMOKE_RETRIES=2 SMOKE_WAIT=0 bash "$apply" "$@" >"$d/apply.out" 2>&1
}
cat_docker() { cat > "$1/bin/docker" <<'STUB'
#!/usr/bin/env bash
echo "DOCKER $* tag=$TRAVELAI_TAG project=$COMPOSE_PROJECT_NAME" >> "$DEPLOY_DIR/calls.log"
case "$*" in *" up "*) echo "$TRAVELAI_TAG" > "$DEPLOY_DIR/running.tag" ;; esac
STUB
chmod +x "$1/bin/docker"; }

d=$(new_env); cat_docker "$d"; mkdir -p "$d/state"; echo sha-aaaaaaaaaaaa > "$d/state/current.tag"
run_apply "$d"; rc=$?
[ $rc -eq 0 ] && ok "apply succeeds when smoke passes" || bad "apply succeeds when smoke passes"
for want in "-f docker-compose.yml -f docker-compose.edge.yml -f docker-compose.release.yml" "--force-recreate" "--no-build" "backend-v2" "tag=sha-aaaaaaaaaaaa" "project=travelai-prod"; do
  grep -qF -- "$want" "$d/calls.log" 2>/dev/null && ok "apply uses: $want" || bad "apply uses: $want"
done
grep -q "postgres-v2" "$d/calls.log" 2>/dev/null && bad "apply does not touch the database by default" || ok "apply does not touch the database by default"

d=$(new_env); cat_docker "$d"
run_apply "$d"; rc=$?
[ $rc -ne 0 ] && [ ! -s "$d/calls.log" ] && ok "apply refuses without a deployed release tag" || bad "apply refuses without a deployed release tag"

d=$(new_env); cat_docker "$d"; mkdir -p "$d/state"; echo sha-aaaaaaaaaaaa > "$d/state/current.tag"
printf '#!/usr/bin/env bash\nexit 1\n' > "$d/bin/smoke"
run_apply "$d"; rc=$?
[ $rc -ne 0 ] && ok "apply fails loudly when smoke fails" || bad "apply fails loudly when smoke fails"

# 9. stale sha-* images are pruned on healthy deploy, preserving current and previous tags
d=$(new_env); mkdir -p "$d/state"; echo "$SHA_A" > "$d/state/current.sha"; echo "sha-aaaaaaaaaaaa" > "$d/state/current.tag"
echo "$SHA_B" > "$d/fake.latest"
printf 'ghcr.io/ateliermizumi/travelai-backend:sha-000000000000\nghcr.io/ateliermizumi/travelai-backend:sha-aaaaaaaaaaaa\nghcr.io/ateliermizumi/travelai-backend:sha-bbbbbbbbbbbb\n' > "$d/fake.images"
run_agent "$d"
grep -q "RMI rmi ghcr.io/ateliermizumi/travelai-backend:sha-000000000000" "$d/calls.log" \
  && ! grep -q "sha-aaaaaaaaaaaa" "$d/calls.log" \
  && ! grep -q "RMI .*sha-bbbbbbbbbbbb" "$d/calls.log" \
  && ok "deploy prunes stale images while keeping current and previous tags" || bad "deploy prunes stale images while keeping current and previous tags"

exit $fail
