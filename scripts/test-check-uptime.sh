#!/usr/bin/env bash
# Behaviour tests for scripts/check-uptime.sh against a throwaway local server.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; check="$here/check-uptime.sh"
[ -f "$check" ] || { echo "FAIL  scripts/check-uptime.sh is missing"; exit 1; }
fail=0
ok()  { printf 'PASS  %s\n' "$1"; }
bad() { printf 'FAIL  %s\n' "$1"; fail=1; }

d=$(mktemp -d); mkdir -p "$d/api"
echo '<html>ok</html>' > "$d/index.html"
echo '[{"id":1}]' > "$d/api/places"
port=$((20000 + RANDOM % 20000))
(cd "$d" && exec python3 -m http.server "$port" --bind 127.0.0.1 >/dev/null 2>&1) & srv=$!
trap 'kill $srv 2>/dev/null' EXIT
for _ in $(seq 1 30); do curl -s -o /dev/null "http://127.0.0.1:$port/" && break; sleep 0.2; done

bash "$check" "http://127.0.0.1:$port" >/dev/null 2>&1 && ok "healthy site passes" || bad "healthy site passes"

echo '[]' > "$d/api/places"
bash "$check" "http://127.0.0.1:$port" >/dev/null 2>&1 && bad "empty places list must fail" || ok "empty places list fails"

rm "$d/api/places"   # python's server lists the directory for a missing index, so the 404 case is the API
bash "$check" "http://127.0.0.1:$port" >/dev/null 2>&1 && bad "missing places endpoint must fail" || ok "missing places endpoint fails"

bash "$check" "http://127.0.0.1:1" >/dev/null 2>&1 && bad "closed port must fail" || ok "closed port fails"

# Cloudflare Bot Fight Mode challenges GitHub runners: the answer says nothing about the site itself.
cat > "$d/stub.py" <<'PY'
import http.server, sys
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        part = self.path.split("/")[1]
        if part == "challenge":
            self.send_response(403); self.send_header("cf-mitigated", "challenge"); body = b"<html>Just a moment</html>"
        elif part == "forbidden":
            self.send_response(403); body = b"no"
        elif part.startswith("api-"):
            allowed = self.headers.get("Authorization") == "Bearer t0ken" and self.path.endswith("/accounts/acc/cfd_tunnel/tun")
            self.send_response(200 if allowed else 401)
            body = b'{"success":true,"result":{"status":"%s"}}' % part[4:].encode() if allowed else b'{"success":false}'
        else:
            self.send_response(404); body = b""
        self.end_headers(); self.wfile.write(body)
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); print(srv.server_port, flush=True); srv.serve_forever()
PY
python3 -I "$d/stub.py" > "$d/port" & stub=$!
trap 'kill $srv $stub 2>/dev/null' EXIT
for _ in $(seq 1 30); do [ -s "$d/port" ] && break; sleep 0.2; done
b="http://127.0.0.1:$(cat "$d/port")"
expect() { # description, exit code, text, site path, tunnel status ("" = no token), token
  local out rc; local -a vars=(CF_API_BASE="$b/api-${5:-healthy}")
  [ -z "$5" ] || vars+=(CF_TUNNEL_READ_TOKEN="${6:-t0ken}" CF_ACCOUNT_ID=acc CF_TUNNEL_ID=tun)
  out=$(env -u CF_TUNNEL_READ_TOKEN "${vars[@]}" bash "$check" "$b/$4" 2>&1); rc=$?
  [ $rc -eq "$2" ] && grep -qF "$3" <<<"$out" && ok "$1" || bad "$1 (exit $rc: $out)"
}
expect "challenged, tunnel healthy is up"        0 "app not verified" challenge healthy
expect "challenged, tunnel degraded is up"       0 "app not verified" challenge degraded
expect "challenged, tunnel down is down"         1 "DOWN"             challenge down
expect "challenged, tunnel inactive is down"     1 "DOWN"             challenge inactive
expect "challenged without a token is unknown"   2 "INCONCLUSIVE"     challenge ""
expect "challenged with a bad token is unknown"  2 "INCONCLUSIVE"     challenge healthy wrong
expect "a plain 403 is still down"               1 "DOWN"             forbidden healthy
exit $fail
