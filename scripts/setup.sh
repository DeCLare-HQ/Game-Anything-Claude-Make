#!/usr/bin/env bash
# Install Game-Anything into this repository (run from the repository root).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"
SRC="${GA_SRC:-$HOME/.cache/game-anything-src}"
if [ ! -d "$SRC/.git" ]; then
  git clone --depth 1 https://github.com/HKUDS/Game-Anything.git "$SRC"
fi
(cd "$SRC" && npm install --no-audit --no-fund)
GA_SKIP_BROWSER=1 bash "$SRC/scripts/install.sh" "$ROOT"
# Cloud sessions: reuse the preinstalled Chromium when Playwright's own download is blocked.
if [ -d /opt/pw-browsers ]; then
  B="$HOME/.cache/ga-pw-browsers"; mkdir -p "$B"
  ln -sfn /opt/pw-browsers/chromium-1243 "$B/chromium-1255"
  ln -sfn /opt/pw-browsers/chromium_headless_shell-1243 "$B/chromium_headless_shell-1255"
fi
# pixelfx: pixel art effects library and its skill expect a checkout next to the project.
PFX="$(dirname "$ROOT")/pixelfx"
if [ ! -f "$PFX/tools/render.mjs" ]; then
  git clone --depth 1 https://github.com/patch-gg/pixelfx.git "$PFX"
fi
echo "Game-Anything ready. Try: npx --no-install ga serve first-game"
