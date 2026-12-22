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

out=$(run "$(stub_gh 42)" CI_NOTIFY_ONCE=1)
! grep -qF 'would comment' <<<"$out" && grep -qF 'already open' <<<"$out" && ok "once mode stays quiet while an issue is open" || bad "once mode: $out"

resolve() { env CI_NOTIFY_DRY_RUN=1 GH="$1" REPO=o/r bash "$notify" --resolve "CI" "https://example/run/2" 2>&1; }
out=$(resolve "$(stub_gh 42)"); rc=$?
[ $rc -eq 0 ] && grep -qF 'would close #42' <<<"$out" && ok "resolve closes the open issue" || bad "resolve: $out"
out=$(resolve "$(stub_gh "")"); rc=$?
[ $rc -eq 0 ] && ! grep -qF 'would' <<<"$out" && ok "resolve does nothing without an open issue" || bad "resolve without issue: $out"

# GitHub search is fuzzy: "CI failure: Release" also returns "CI failure: Release Desktop".
d=$(mktemp -d)
cat > "$d/gh" <<'STUB'
#!/usr/bin/env bash
[ "$1 $2" = "issue list" ] || exit 0
while [ $# -gt 0 ]; do [ "$1" = "-q" ] && q=$2; shift; done
printf '[{"number":7,"title":"CI failure: CI Desktop"},{"number":42,"title":"CI failure: CI"}]' | jq -r "$q"
STUB
chmod +x "$d/gh"
out=$(resolve "$d/gh")
grep -qF 'would close #42' <<<"$out" && ok "matches the issue title exactly" || bad "exact title: $out"

exit $fail
