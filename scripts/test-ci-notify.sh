#!/usr/bin/env bash
# Behaviour tests for scripts/ci-notify.sh with a stubbed `gh` (no network, no issues created).
set -uo pipefail
notify="$(cd "$(dirname "$0")" && pwd)/ci-notify.sh"
[ -f "$notify" ] || { echo "FAIL  scripts/ci-notify.sh is missing"; exit 1; }
fail=0
ok()  { printf 'PASS  %s\n' "$1"; }
bad() { printf 'FAIL  %s\n' "$1"; fail=1; }

stub_gh() {  # $1 = number printed by `gh issue list` ("" = no open issue)
  local d; d=$(mktemp -d)
  printf '#!/usr/bin/env bash\n[ "$1 $2" = "issue list" ] && echo "%s"\nexit 0\n' "$1" > "$d/gh"
  chmod +x "$d/gh"; echo "$d/gh"
}
run() {  # $1 = gh stub, rest = extra env; prints combined output
  local gh="$1"; shift
  env CI_NOTIFY_DRY_RUN=1 GH="$gh" REPO=o/r "$@" bash "$notify" "CI" "https://example/run/1" "abc1234" 2>&1
}

out=$(run "$(stub_gh "")"); rc=$?
[ $rc -eq 0 ] && grep -qF 'would open issue "CI failure: CI"' <<<"$out" && ok "opens an issue when none is open" || bad "opens an issue when none is open: $out"

out=$(run "$(stub_gh 42)"); rc=$?
[ $rc -eq 0 ] && grep -qF 'would comment on #42' <<<"$out" && ! grep -qF 'would open issue' <<<"$out" && ok "comments on the open issue instead of duplicating" || bad "dedupe: $out"

out=$(run "$(stub_gh "")")
! grep -qi 'webhook' <<<"$out" && ok "no webhook line without NOTIFY_WEBHOOK_URL" || bad "unexpected webhook: $out"

out=$(run "$(stub_gh "")" NOTIFY_WEBHOOK_URL=https://hooks.example/x); rc=$?
[ $rc -eq 0 ] && grep -qF 'would post webhook' <<<"$out" && ok "posts the webhook when configured" || bad "webhook: $out"

out=$(env GH=/nonexistent REPO=o/r bash "$notify" "CI" "u" "s" 2>&1); rc=$?
[ $rc -eq 0 ] && ok "never fails the workflow when gh is unavailable" || bad "gh missing exit=$rc: $out"

exit $fail
