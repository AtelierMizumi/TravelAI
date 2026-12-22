#!/usr/bin/env bash
# Install a release APK on the connected emulator, open its main screens and fail if any of them is broken.
#   scripts/android-smoke.sh <apk> [expected signer sha256]
# Runs without network on purpose: the APK talks to the live site, and a release must not depend on it.
set -euo pipefail

apk="${1:?usage: android-smoke.sh <apk> [expected signer sha256]}"
signer="${2:-}"
pkg=com.anonymous.travelai
adb="${ADB:-adb}"
out="${SMOKE_OUT:-android-smoke}"
tries="${SMOKE_TRIES:-40}"
wait="${SMOKE_WAIT:-2}"
die() { echo "FAIL  $*" >&2; exit 1; }
mkdir -p "$out"

if [[ -n "$signer" ]]; then
  apksigner="${APKSIGNER:-$(ls "$ANDROID_HOME"/build-tools/*/apksigner | sort -V | tail -n 1)}"
  actual="$("$apksigner" verify --print-certs "$apk" | awk '/certificate SHA-256 digest:/ {print $NF; exit}')"
  [[ "$actual" == "$signer" ]] || die "$apk is signed with $actual, expected $signer: users could not update"
fi

"$adb" shell cmd connectivity airplane-mode enable
"$adb" shell settings put global hide_error_dialogs 1   # a slow emulator must not cover the app with its own dialogs
installed="$("$adb" install -r "$apk" 2>&1)" || true
grep -q '^Success' <<<"$installed" || die "install: $installed"
"$adb" logcat -b all -c || true

pid=""
check_screen() { # screenshot name, text that proves the screen rendered
  local ui="" now crash i
  for ((i = 0; i < tries; i++)); do
    "$adb" shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true
    ui="$("$adb" exec-out cat /sdcard/ui.xml 2>/dev/null || true)"
    grep -qF "$2" <<<"$ui" && break
    sleep "$wait"
  done
  "$adb" exec-out screencap -p > "$out/$1.png" || true
  crash="$("$adb" logcat -b crash -d 2>/dev/null || true)"
  if grep -qE "Process: $pkg|>>> $pkg" <<<"$crash"; then echo "$crash" >&2; die "$1: the app crashed"; fi
  now="$("$adb" shell pidof "$pkg" | tr -d '\r' || true)"
  [[ -n "$now" ]] || die "$1: the app is not running"
  [[ -z "$pid" || "$now" == "$pid" ]] || die "$1: the app restarted"
  pid="$now"
  ! grep -qF "Trang này gặp sự cố" <<<"$ui" || die "$1: the app shows its error page"
  grep -qF "$2" <<<"$ui" || die "$1: \"$2\" never appeared"
  echo "PASS  $1"
}

"$adb" shell am start -W -n "$pkg/.MainActivity"
check_screen home "Trang chủ"
# The headings are pinned to the app source by scripts/test-release-workflow.py.
while IFS='|' read -r route heading; do
  "$adb" shell am start -W -a android.intent.action.VIEW -d "travelai://$route" "$pkg" </dev/null
  check_screen "$route" "$heading" </dev/null
done <<'EOF'
explore|Khám phá Việt Nam
detection|Khám phá qua hình ảnh
profile|Hồ sơ của bạn
EOF
