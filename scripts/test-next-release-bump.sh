#!/usr/bin/env bash
# Unit tests for scripts/next-release-bump.sh (Conventional Commits -> none|patch|minor|major).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPT="$ROOT/scripts/next-release-bump.sh"

FAIL=0
assert_eq() {
  local label="$1" expected="$2" actual="$3"
  if [[ "$expected" == "$actual" ]]; then
    echo "PASS  $label"
  else
    echo "FAIL  $label (expected '$expected', got '$actual')" >&2
    FAIL=1
  fi
}

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cd "$TMP"
git init -q -b main .
git config user.email t@example.test
git config user.name tester
git config commit.gpgsign false

commit() { git commit -q --allow-empty -m "$1" ${2:+-m "$2"}; }
bump() { bash "$SCRIPT" "$@"; }

commit "chore: initial"
git tag v1.0.0

assert_eq "no commits since tag" "none" "$(bump v1.0.0 HEAD)"

commit "docs(readme): explain setup (#1)"
commit "ci: tweak cache (#2)"
commit "chore(deps): bump x (#3)"
commit "test: add case (#4)"
commit "refactor(app): rename (#5)"
assert_eq "docs/ci/chore/test/refactor are not releasable" "none" "$(bump v1.0.0 HEAD)"

commit "fix(api): handle empty body (#6)"
assert_eq "fix gives patch" "patch" "$(bump v1.0.0 HEAD)"

commit "perf(db): add index (#7)"
assert_eq "perf stays patch" "patch" "$(bump v1.0.0 HEAD)"

commit "feat(app): add desktop shell (#8)"
assert_eq "feat gives minor" "minor" "$(bump v1.0.0 HEAD)"

commit "fix(api)!: drop legacy route (#9)"
assert_eq "bang gives major" "major" "$(bump v1.0.0 HEAD)"

# A later tag resets the range.
git tag v2.0.0
commit "docs: note (#10)"
assert_eq "range starts at the given tag" "none" "$(bump v2.0.0 HEAD)"

commit "feat(app): another (#11)" "BREAKING CHANGE: token format changed"
assert_eq "BREAKING CHANGE footer gives major" "major" "$(bump v2.0.0 HEAD)"

# Merge commits are ignored; the squash subject decides.
git checkout -q -b side v2.0.0
commit "feat(side): thing (#12)"
git checkout -q main
git merge -q --no-ff side -m "Merge pull request #12 from x/side"
assert_eq "merge commit itself is ignored" "major" "$(bump v2.0.0 HEAD)"

# Non-conventional subjects are ignored, never crash.
git checkout -q -b plain v2.0.0
commit "Update stuff"
assert_eq "non conventional subject is none" "none" "$(bump v2.0.0 plain)"

# Uppercase type and no scope.
commit "Feat: shouting"
assert_eq "type is case insensitive" "minor" "$(bump v2.0.0 plain)"

# Empty base tag means the whole history.
assert_eq "empty base uses whole history" "major" "$(bump '' main)"

if bump v9.9.9 HEAD >/dev/null 2>&1; then
  echo "FAIL  unknown base tag should fail" >&2
  FAIL=1
else
  echo "PASS  unknown base tag fails"
fi

exit "$FAIL"
