#!/usr/bin/env bash
# Re-score a reel with real instruments, then remaster it.  usage: score.sh <reel name or path> [score.py options]
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
r="$1"; shift || true
[ -d "$r" ] || r="$HOME/reels/$r"
[ -f "$r/web/timing.js" ] || { echo "no web/timing.js in $r: align the voice first"; exit 1; }
PYTHONUTF8=1 python "$HERE/score.py" "$r" "$@"
cd "$r" && bash master.sh
ffmpeg -hide_banner -i audio/mix.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
