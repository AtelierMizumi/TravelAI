#!/usr/bin/env bash
# Report a failed workflow run: open (or comment on) one GitHub issue labelled `ci-failure`, and post to
# NOTIFY_WEBHOOK_URL when that secret is set. Never fails the calling job: reporting must not hide the real failure.
# Usage: ci-notify.sh <workflow name> <run url> <sha>
#        ci-notify.sh --resolve <workflow name> <run url>     close the open issue after a recovery
# Env:   GH_TOKEN, REPO (default $GITHUB_REPOSITORY), GH (default gh), NOTIFY_WEBHOOK_URL, CI_NOTIFY_DRY_RUN=1,
#        CI_NOTIFY_ONCE=1 (say nothing while an issue is already open)
set -uo pipefail
resolve=""; [ "${1:-}" = "--resolve" ] && { resolve=1; shift; }
workflow="${1:-unknown}"; run_url="${2:-}"; sha="${3:-}"
REPO="${REPO:-${GITHUB_REPOSITORY:-AtelierMizumi/TravelAI}}"
GH="${GH:-gh}"
title="CI failure: $workflow"
body="Workflow **$workflow** failed on commit \`${sha:0:7}\`: $run_url"
dry="${CI_NOTIFY_DRY_RUN:-}"

existing=$("$GH" issue list -R "$REPO" --label ci-failure --state open --search "\"$title\" in:title" \
  --json number,title -q "map(select(.title == \"$title\")) | .[0].number // empty" 2>/dev/null || true)

if [ -n "$resolve" ]; then
  [ -n "$existing" ] || exit 0
  if [ -n "$dry" ]; then echo "would close #$existing"
  else "$GH" issue close "$existing" -R "$REPO" --comment "Recovered: $run_url" >/dev/null 2>&1 || echo "warning: could not close #$existing"; fi
  exit 0
fi
if [ -n "$existing" ] && [ -n "${CI_NOTIFY_ONCE:-}" ]; then echo "#$existing is already open"; exit 0; fi

if [ -n "$existing" ]; then
  if [ -n "$dry" ]; then echo "would comment on #$existing"
  else "$GH" issue comment "$existing" -R "$REPO" --body "$body" >/dev/null 2>&1 || echo "warning: could not comment on #$existing"; fi
else
  if [ -n "$dry" ]; then echo "would open issue \"$title\""
  else
    "$GH" label create ci-failure -R "$REPO" --color B60205 --description "Automated: a workflow run failed" >/dev/null 2>&1 || true
    "$GH" issue create -R "$REPO" --title "$title" --label ci-failure --body "$body" >/dev/null 2>&1 \
      || echo "warning: could not open issue"
  fi
fi

if [ -n "${NOTIFY_WEBHOOK_URL:-}" ]; then
  if [ -n "$dry" ]; then echo "would post webhook"
  else
    jq -n --arg t "$title ($run_url)" '{text:$t,content:$t}' \
      | curl -fsS -m 10 -X POST -H 'Content-Type: application/json' -d @- "$NOTIFY_WEBHOOK_URL" >/dev/null 2>&1 \
      || echo "warning: webhook post failed"
  fi
fi
exit 0
