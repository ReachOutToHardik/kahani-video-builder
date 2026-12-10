#!/usr/bin/env bash
# Start a reel from inbox/<name>: a fresh reel folder from the skill template, the voice take as audio/vo.wav
# (leading/trailing silence trimmed), the brand (if the brief asks for one) and any images.
#   usage: tools/start_reel.sh <name>
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NAME="$1"; BRAND="${2:-none}"
[[ "$NAME" =~ ^[a-z0-9][a-z0-9-]*$ ]] || { echo "reel name must be lowercase letters, digits and dashes"; exit 1; }
IN="$ROOT/inbox/$NAME"; OUT="$ROOT/reels/$NAME"
TAKE=$(ls "$IN"/*.mp3 "$IN"/*.wav "$IN"/*.m4a 2>/dev/null | head -1 || true)
[ -n "$TAKE" ] || { echo "no voice take (.mp3/.wav/.m4a) in inbox/$NAME"; exit 1; }
[ -e "$OUT" ] && { echo "reels/$NAME already exists (use it, or delete it to start over)"; exit 1; }

REELS_DIR="$ROOT/reels" bash "$ROOT/.claude/skills/desi-stick-reels/scripts/reel.sh" new "$NAME"
mkdir -p "$OUT/audio"
cp "$TAKE" "$OUT/audio/vo_take.${TAKE##*.}"
# the same trim retime.py does: silence off both ends, mono 44.1 kHz
ffmpeg -v error -y -i "$TAKE" -ac 1 -ar 44100 \
  -af 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse' \
  "$OUT/audio/vo.wav"
cp "$OUT/audio/vo.wav" "$OUT/audio/raw.wav"

if [ -d "$IN/images" ]; then mkdir -p "$OUT/web/app" && cp "$IN/images/"* "$OUT/web/app/"; fi
[ -f "$IN/script.json" ] && cp "$IN/script.json" "$OUT/script.json"

DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/audio/vo.wav")
echo "reel ready: reels/$NAME  (take ${DUR}s after trimming; the reel may run to 70 s, a few seconds over is fine)"
ls "$OUT/web/app" 2>/dev/null | sed 's/^/  image: web\/app\//' || true
