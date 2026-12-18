#!/usr/bin/env bash
# Decide the SemVer bump implied by Conventional Commits between a tag and a ref.
#
# Usage: scripts/next-release-bump.sh <base_tag|""> [head_ref]
# Prints one of: none | patch | minor | major
#
# Rules (merge commits are ignored; squash-merge subjects carry the type):
#   type!: ... or a "BREAKING CHANGE:" footer -> major
#   feat                                       -> minor
#   fix, perf, revert                          -> patch
#   anything else (docs, ci, chore, test, ...) -> none
# An empty base tag means "the whole history of head_ref".
set -euo pipefail

BASE="${1-}"
HEAD_REF="${2:-HEAD}"

if [[ -n "$BASE" ]]; then
  git rev-parse --verify --quiet "refs/tags/${BASE}^{commit}" >/dev/null \
    || { echo "Unknown base tag: '$BASE'" >&2; exit 1; }
  RANGE="${BASE}..${HEAD_REF}"
else
  RANGE="$HEAD_REF"
fi

level=0 # 0 none, 1 patch, 2 minor, 3 major
SEP=$'\x1e'
while IFS= read -r -d "$SEP" entry; do
  entry="${entry#$'\n'}"
  [[ -z "$entry" ]] && continue
  subject="${entry%%$'\n'*}"
  body=""
  [[ "$entry" == *$'\n'* ]] && body="${entry#*$'\n'}"
  shopt -s nocasematch
  if [[ "$subject" =~ ^([a-z]+)(\([^\)]*\))?(!)?:[[:space:]] ]]; then
    type="${BASH_REMATCH[1]}"
    bang="${BASH_REMATCH[3]}"
    shopt -u nocasematch
    type="$(printf '%s' "$type" | tr '[:upper:]' '[:lower:]')"
    if [[ -n "$bang" ]] || grep -qE '^BREAKING[ -]CHANGE:' <<<"$body"; then
      level=3
    else
      case "$type" in
        feat) (( level < 2 )) && level=2 ;;
        fix | perf | revert) (( level < 1 )) && level=1 ;;
      esac
    fi
  fi
  shopt -u nocasematch
done < <(git log --no-merges --format="%s%n%b${SEP}" "$RANGE")

case "$level" in
  0) echo none ;;
  1) echo patch ;;
  2) echo minor ;;
  3) echo major ;;
esac
