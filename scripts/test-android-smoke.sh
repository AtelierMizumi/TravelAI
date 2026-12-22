#!/usr/bin/env bash
# Behaviour tests for scripts/android-smoke.sh with a fake adb and apksigner: no emulator needed.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; smoke="$here/android-smoke.sh"
[ -f "$smoke" ] || { echo "FAIL  scripts/android-smoke.sh is missing"; exit 1; }
fail=0
d=$(mktemp -d); trap 'rm -rf "$d"' EXIT
touch "$d/app.apk"

cat > "$d/adb" <<'SH'
#!/usr/bin/env bash
echo "$*" >> "$FAKE/calls"
case "$*" in
  install*) [ "$CASE" = install ] && { echo "Failure [INSTALL_FAILED_UPDATE_INCOMPATIBLE]"; exit 0; }; echo Success ;;
  *"am start"*"travelai://"*) all="$*"; all="${all##*travelai://}"; echo "${all%% *}" > "$FAKE/screen"; echo "Status: ok" ;;
  *"am start"*) echo home > "$FAKE/screen"; echo "Status: ok" ;;
  *pidof*) [ "$CASE" = dead ] && exit 1; [ "$CASE" = restarted ] && { echo $RANDOM$RANDOM; exit 0; }; echo 4242 ;;
  *"-b crash"*) [ "$CASE" = crash ] && printf 'E AndroidRuntime: FATAL EXCEPTION: main\nE AndroidRuntime: Process: com.anonymous.travelai, PID: 1\n'
    [ "$CASE" = othercrash ] && printf 'E AndroidRuntime: FATAL EXCEPTION: main\nE AndroidRuntime: Process: com.android.systemui, PID: 1\n'; exit 0 ;;
  *uiautomator*) [ "$CASE" = nodump ] && { echo "ERROR: could not get idle state."; exit 0; }; echo "UI hierchary dumped to: /sdcard/ui.xml" ;;
  *"cat /sdcard/ui.xml"*)
    [ "$CASE" = nodump ] && exit 1
    [ "$CASE" = errorpage ] && { echo '<node text="Trang này gặp sự cố"/><node text="Trang chủ"/>'; exit 0; }
    case "$(cat "$FAKE/screen")" in
      home) echo '<node text="Trang chủ"/>' ;;
      explore) echo '<node text="Khám phá Việt Nam"/>' ;;
      detection) [ "$CASE" = blank ] && echo '<node text=""/>' || echo '<node text="Khám phá qua hình ảnh"/>' ;;
      profile) echo '<node text="Hồ sơ của bạn"/>' ;;
    esac ;;
  *screencap*) echo png ;;
esac
SH
cat > "$d/apksigner" <<'SH'
#!/usr/bin/env bash
echo "Signer #1 certificate SHA-256 digest: aaaa"
SH
chmod +x "$d/adb" "$d/apksigner"

check() { # name, case, signer, expected (pass|fail), text the output must hold
  local out rc
  : > "$d/calls"
  out="$(FAKE="$d" CASE="$2" ADB="$d/adb" APKSIGNER="$d/apksigner" SMOKE_OUT="$d/out" SMOKE_TRIES=2 SMOKE_WAIT=0 bash "$smoke" "$d/app.apk" "$3" 2>&1)"; rc=$?
  if { [ "$4" = pass ] && [ $rc -eq 0 ]; } || { [ "$4" = fail ] && [ $rc -ne 0 ]; }; then
    if grep -qF -- "$5" <<<"$out"; then printf 'PASS  %s\n' "$1"; return; fi
  fi
  printf 'FAIL  %s (exit %s)\n%s\n' "$1" "$rc" "$out"; fail=1
}

check "a clean launch passes" ok aaaa pass "PASS"
grep -q "airplane-mode enable" "$d/calls" && echo "PASS  the check runs without network" || { echo "FAIL  the check must run without network"; fail=1; }
[ "$(ls "$d/out" | wc -l)" -eq 4 ] && echo "PASS  one screenshot per screen" || { echo "FAIL  one screenshot per screen"; fail=1; }
check "a debug build without a pinned signer passes" ok "" pass "PASS"
check "another signing key fails" ok bbbb fail "signed with aaaa"
check "a failed install fails" install aaaa fail "INSTALL_FAILED"
check "a native crash fails" crash aaaa fail "FATAL EXCEPTION"
check "a crash of another app is ignored" othercrash aaaa pass "PASS"
check "a dead process fails" dead aaaa fail "not running"
check "a process that restarted fails" restarted aaaa fail "restarted"
check "the in-app error page fails" errorpage aaaa fail "error page"
check "a screen that stays blank fails" blank aaaa fail "Khám phá qua hình ảnh"
check "an unreadable screen fails" nodump aaaa fail "Trang chủ"
exit $fail
