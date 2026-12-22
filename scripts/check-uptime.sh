#!/usr/bin/env bash
# Uptime probe for the public site: home page answers 200 and /api/places returns a non-empty JSON array.
# Usage: check-uptime.sh <base_url>      Exit 0 = up, 1 = down or degraded, 2 = inconclusive.
#
# Cloudflare Bot Fight Mode challenges cloud runners (403 with "cf-mitigated: challenge") before the request
# reaches the site, so that answer proves nothing. The probe then reads the tunnel status from the Cloudflare API.
# Env: CF_TUNNEL_READ_TOKEN ("Cloudflare Tunnel: Read" only), CF_ACCOUNT_ID, CF_TUNNEL_ID, CF_API_BASE (tests).
set -uo pipefail
base="${1:?usage: check-uptime.sh <base_url>}"; base="${base%/}"
api="${CF_API_BASE:-https://api.cloudflare.com/client/v4}"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT

check_tunnel() {
  if [ -z "${CF_TUNNEL_READ_TOKEN:-}" ] || [ -z "${CF_ACCOUNT_ID:-}" ] || [ -z "${CF_TUNNEL_ID:-}" ]; then
    echo "INCONCLUSIVE: Cloudflare challenged the probe and CF_TUNNEL_READ_TOKEN, CF_ACCOUNT_ID or CF_TUNNEL_ID is not set"
    exit 2
  fi
  local status
  # The token goes through a file descriptor, not the command line.
  status=$(curl -fsS -m 15 -H @<(printf 'Authorization: Bearer %s\n' "$CF_TUNNEL_READ_TOKEN") \
    "$api/accounts/$CF_ACCOUNT_ID/cfd_tunnel/$CF_TUNNEL_ID" 2>/dev/null | jq -r '.result.status // empty' 2>/dev/null)
  case "$status" in
    # Does not cover the app: a broken backend behind a live tunnel is invisible from here.
    healthy|degraded) echo "UP: tunnel $status, app not verified (Cloudflare challenged the probe)"; exit 0 ;;
    down|inactive)    echo "DOWN: tunnel is $status"; exit 1 ;;
    *)                echo "INCONCLUSIVE: Cloudflare challenged the probe and the tunnel status is unavailable"; exit 2 ;;
  esac
}

fetch() { # $1 = path; body in $tmp/body
  local code
  code=$(curl -sS -m 15 -D "$tmp/headers" -o "$tmp/body" -w '%{http_code}' "$base$1") || code="${code:-000}"
  [ "$code" = 200 ] && return 0
  grep -qi '^cf-mitigated: *challenge' "$tmp/headers" 2>/dev/null && check_tunnel
  echo "DOWN: $base$1 answered $code"; exit 1
}

fetch /
fetch /api/places
jq -e 'type == "array" and length > 0' "$tmp/body" >/dev/null 2>&1 || { echo "DEGRADED: /api/places is empty or not a JSON array"; exit 1; }
echo "OK: $base"
