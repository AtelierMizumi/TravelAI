#!/usr/bin/env bash
# Interactive wizard to configure Android release signing secrets in GitHub Actions.
set -euo pipefail

for cmd in gh keytool base64; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "Missing required tool: $cmd" >&2; exit 1; }
done

gh auth status >/dev/null 2>&1 || { echo "Please authenticate first: gh auth login" >&2; exit 1; }

REPO="${1:-AtelierMizumi/TravelAI}"
read -r -p "Use existing keystore file (e) or generate a new one (g)? [e/g]: " mode

if [[ "$mode" == "g" || "$mode" == "G" ]]; then
  read -r -p "Output keystore path [travelai-release.keystore]: " ks_path
  ks_path="${ks_path:-travelai-release.keystore}"
  read -r -p "Key alias [travelai]: " ks_alias
  ks_alias="${ks_alias:-travelai}"
  read -r -s -p "Keystore password (>= 6 chars): " ks_pass; echo
  read -r -s -p "Key password (Enter to reuse keystore password): " key_pass; echo
  key_pass="${key_pass:-$ks_pass}"
  keytool -genkeypair -v -storetype PKCS12 -keystore "$ks_path" \
    -alias "$ks_alias" -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$ks_pass" -keypass "$key_pass" \
    -dname "CN=TravelAI, OU=Engineering, O=TravelAI, L=Da Nang, C=VN"
else
  read -r -p "Path to existing .keystore/.jks file: " ks_path
  [[ -f "$ks_path" ]] || { echo "File not found: $ks_path" >&2; exit 1; }
  read -r -p "Key alias: " ks_alias
  read -r -s -p "Keystore password: " ks_pass; echo
  read -r -s -p "Key password: " key_pass; echo
fi

ks_b64="$(base64 -w 0 "$ks_path")"
printf '%s' "$ks_b64" | gh secret set ANDROID_KEYSTORE_BASE64 --repo "$REPO"
printf '%s' "$ks_pass" | gh secret set ANDROID_KEYSTORE_PASSWORD --repo "$REPO"
printf '%s' "$ks_alias" | gh secret set ANDROID_KEY_ALIAS --repo "$REPO"
printf '%s' "$key_pass" | gh secret set ANDROID_KEY_PASSWORD --repo "$REPO"

echo "Uploaded ANDROID_KEYSTORE_* secrets to $REPO."
echo "Keep '$ks_path' backed up safely outside the repository (never commit it)."
