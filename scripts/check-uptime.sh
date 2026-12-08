#!/usr/bin/env bash
# Uptime probe for the public site: home page answers 200 and /api/places returns a non-empty JSON array.
# Usage: check-uptime.sh <base_url>      Exit 0 = healthy, 1 = down or degraded.
set -uo pipefail
base="${1:?usage: check-uptime.sh <base_url>}"; base="${base%/}"
curl -fsS -m 15 -o /dev/null "$base/" || { echo "DOWN: $base/ did not return 200"; exit 1; }
body=$(curl -fsS -m 15 "$base/api/places") || { echo "DOWN: $base/api/places did not return 200"; exit 1; }
jq -e 'type == "array" and length > 0' >/dev/null 2>&1 <<<"$body" || { echo "DEGRADED: /api/places is empty or not a JSON array"; exit 1; }
echo "OK: $base"
