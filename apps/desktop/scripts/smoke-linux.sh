#!/usr/bin/env bash
# Install the built .deb, then launch it and the AppImage. For a throwaway CI machine: it installs system packages.
set -euo pipefail
cd "$(dirname "$0")/.."
sudo apt-get update -qq
sudo apt-get install -y -qq xvfb ./out/*.deb
# No --no-sandbox here: users start the installed app without it.
xvfb-run -a node scripts/smoke-packaged.mjs /opt/TravelAI/travelai-desktop
# An AppImage has no install step that could allow the sandbox on Ubuntu 24.04.
APPIMAGE_EXTRACT_AND_RUN=1 xvfb-run -a node scripts/smoke-packaged.mjs "$(ls "$PWD"/out/*.AppImage)" --no-sandbox
