#!/usr/bin/env bash
# Install everything a reel needs on a fresh Ubuntu runner (GitHub Actions). Safe to run twice.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
sudo apt-get update -qq
# ffmpeg for audio/video; Noto for the Devanagari text the pages draw (signs, labels)
sudo apt-get install -y -qq ffmpeg fonts-noto-core fonts-noto-color-emoji >/dev/null
python -m pip install -q numpy scipy soundfile requests faster-whisper
# Playwright + Chromium for the frame renderer
(cd "$ROOT/.claude/skills/desi-stick-reels/engine" && { [ -f package.json ] || npm init -y >/dev/null; } && npm install -q playwright@1.49.1 && npx playwright install --with-deps chromium)
# the skills' docs use ~/.claude/skills/... paths
mkdir -p "$HOME/.claude" && ln -sfn "$ROOT/.claude/skills" "$HOME/.claude/skills"
# Claude Code from the official installer (npm can lag behind the version newer models need)
curl -fsSL https://claude.ai/install.sh | bash
[ -n "${GITHUB_PATH:-}" ] && echo "$HOME/.local/bin" >> "$GITHUB_PATH"
export PATH="$HOME/.local/bin:$PATH"; claude --version
echo "setup done"
